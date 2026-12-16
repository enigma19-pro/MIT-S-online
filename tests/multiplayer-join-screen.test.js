'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function section(startMarker, endMarker) {
    const start = html.indexOf(startMarker);
    const end = html.indexOf(endMarker, start + startMarker.length);
    assert.notEqual(start, -1, 'missing section start: ' + startMarker);
    assert.notEqual(end, -1, 'missing section end: ' + endMarker);
    return html.slice(start, end);
}

test('joining a room prepares local lobby state before attaching the realtime listener', () => {
    const join = section('async joinRoomByCode(codeInput) {', '      listenToRoom(code) {');
    const optimisticState = join.indexOf('// Prepara el estado local ANTES de suscribirse y renderizar.');
    const roomAssignment = join.indexOf('this.currentRoom = {', optimisticState);
    const listener = join.indexOf('this.listenToRoom(code)');
    const updateAck = join.indexOf('await roomRef.update({');

    assert.notEqual(optimisticState, -1);
    assert.ok(roomAssignment > optimisticState);
    assert.ok(updateAck > roomAssignment);
    assert.ok(listener > updateAck);
    assert.match(join, /Game\.currentScreen = 'lobby';\s*Game\.render\(\);/);
});

test('failed online joins return to a usable screen instead of silently creating a fake online room', () => {
    const join = section('async joinRoomByCode(codeInput) {', '      listenToRoom(code) {');
    assert.match(join, /catch \(error\)/);
    assert.match(join, /Game\.currentScreen = previousScreen === 'public_rooms' \? 'public_rooms' : 'join_code'/);
    assert.match(join, /Game\.toast\(this\.joinError, 'error'\)/);
    assert.doesNotMatch(join, /Arena Enlazada #/);
    assert.match(join, /No se pudo conectar con Firebase/);
});

test('the lobby has a visible synchronization and recovery state when room data is missing', () => {
    const lobby = section('viewLobby() {', '      viewCombatSelect() {');
    assert.match(lobby, /SINCRONIZANDO SALA/);
    assert.match(lobby, /NO HAY UNA SALA ACTIVA/);
    assert.doesNotMatch(lobby, /this\.navigate\('multiplayer'\)/);
});

test('room listener handles Firebase cancellation and catches malformed room snapshots', () => {
    const listener = section('listenToRoom(code) {', '      async markRoomInBattle() {');
    assert.match(listener, /ref\.on\('value', onRoomValue, onRoomError\)/);
    assert.match(listener, /catch \(error\)/);
    assert.match(listener, /Firebase rechazó la lectura de la sala/);
    assert.match(listener, /No se pudo actualizar la sala/);
});

test('screen rendering has an error boundary and a recovery action', () => {
    const render = section('render() {', '      viewMainMenu() {');
    assert.match(render, /catch \(error\)/);
    assert.match(render, /NO SE PUDO CARGAR ESTA PANTALLA/);
    assert.match(render, /recoverFromRenderError/);
});
