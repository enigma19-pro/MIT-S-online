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

test('private room join can claim a seat when the initial read is denied and stores the selected MIT', () => {
  const join = section('async joinRoomByCode(codeInput) {', '      // Neutraliza contenido remoto');
  assert.match(join, /const denied = e => \/permission\/i/);
  assert.match(join, /room = this\.scrub\(snap\.val\(\)\)/);
  assert.match(join, /guestMit: profile\.favoriteMit \|\| 'evasivo'/);
  assert.match(join, /if \(!room\)\s*\{\s*const claimed = this\.scrub\(\(await roomRef\.get\(\)\)\.val\(\)\)/);
});

test('room snapshots are sanitized and player_left ends or exits the active session', () => {
  const listener = section('listenToRoom(code) {', '      async markRoomInBattle() {');
  assert.match(listener, /const nextRoom = this\.scrub\(snap\.val\(\)\)/);
  assert.match(listener, /this\.currentRoom\.status === 'player_left'/);
  assert.match(listener, /CombatEngine\.finishMatch\(ended\.winner, true\)/);
});

test('combat animation timeout cannot mutate a replaced or already-ended match', () => {
  const combat = section('async executeAttack(specialBonus = null) {', '      reviveBerserker(unit, playerNum) {');
  assert.match(combat, /const live = this\.state/);
  assert.match(combat, /if \(this\.state !== live \|\| live\.phase === 'ended'\) return/);
});

test('Muralla only reinforces after actually receiving damage and Berserker revival covers counterattacks', () => {
  const combat = section('async executeAttack(specialBonus = null) {', '      reviveBerserker(unit, playerNum) {');
  assert.match(combat, /defender\.id === 'muralla' && defender\.hp > 0 && finalDamage > 0/);
  assert.match(combat, /this\.reviveBerserker\(defender, defPlayer\)/);
  assert.match(combat, /this\.reviveBerserker\(attacker, atkPlayer\)/);
});
