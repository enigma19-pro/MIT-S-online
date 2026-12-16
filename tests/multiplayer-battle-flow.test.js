'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Sync = require('../multiplayer-combat-sync.js');
const Bridge = require('../mits-reference-bridge.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('only the host receives the online battle start button', () => {
    const lobbyStart = html.indexOf('viewLobby() {');
    const lobbyEnd = html.indexOf('viewCombatSelect() {', lobbyStart);
    const lobby = html.slice(lobbyStart, lobbyEnd);
    assert.match(lobby, /const isRoomHost = room\.isBotOpponent === true/);
    assert.match(lobby, /\$\{isRoomHost\s*\?/);
    assert.match(lobby, /ESPERANDO AL ANFITRIÓN/);
    assert.match(lobby, /El combate comenzará automáticamente/);
});

test('a real room start is host-only and waits for Firebase confirmation', () => {
    const start = html.slice(html.indexOf('async startMultiplayerBattle(fromRemote = false) {'),
        html.indexOf('      render() {', html.indexOf('async startMultiplayerBattle(fromRemote = false) {')));
    assert.match(start, /if \(!isHost && !isLocalPractice\)/);
    assert.match(start, /await MultiplayerManager\.markRoomInBattle\(\)/);
    assert.match(start, /getBattleSetup/);
    assert.match(html, /Solo el anfitrión puede iniciar el combate/);
});

test('both clients use host as P1 and guest as P2', () => {
    const room = {
        hostUid: 'host', guestUid: 'guest',
        hostName: 'Host', guestName: 'Guest',
        hostMit: 'tecnico', guestMit: 'muralla'
    };
    const host = Sync.getBattleSetup(room, 'host');
    const guest = Sync.getBattleSetup(room, 'guest');
    assert.deepEqual(host.p1TeamIds, guest.p1TeamIds);
    assert.deepEqual(host.p2TeamIds, guest.p2TeamIds);
    assert.equal(host.localPlayerNumber, 1);
    assert.equal(guest.localPlayerNumber, 2);
});

test('only the final battle status triggers automatic start', () => {
    assert.equal(Bridge.toLegacyStatus('building'), 'building');
    assert.equal(Bridge.toLegacyStatus('battle'), 'in_battle');
});

test('remote sync carries full combat teams and turn state, not only active HP values', () => {
    assert.match(html, /payload\.battleState = window\.MITSCombatSync\.createBattleSnapshot/);
    assert.match(html, /MITSCombatSync\.normalizeBattleSnapshot\(room\.battleState\)/);
    assert.match(html, /activePlayer === this\.localPlayerNumber/);
});

test('the player who completed a turn is authorized to publish the next player turn', () => {
    assert.match(html, /const actingPlayer = s\.activePlayer/);
    assert.match(html, /syncBattleState\(s, actingPlayer\)/);
    assert.match(html, /const actor = actorPlayerNumber === null \? combatState\.activePlayer/);
});

test('online result and profile use the local player side, not always P1', () => {
    const finish = html.slice(html.indexOf('finishMatch(winnerPlayerNum, fromRemote = false)'),
        html.indexOf('    };', html.indexOf('finishMatch(winnerPlayerNum, fromRemote = false)')));
    assert.match(finish, /s\.mode === 'online' \? this\.localPlayerNumber : 1/);
    assert.match(finish, /const ownTeam = localPlayer === 1 \? s\.p1Team : s\.p2Team/);
    assert.match(finish, /const ownDamage = localPlayer === 1 \? s\.stats\.p1DamageDealt : s\.stats\.p2DamageDealt/);
});

test('online surrender always awards the opponent of the local player and is published by the surrendering player', () => {
    assert.match(html, /const surrenderWinner = s\.mode === 'online'/);
    assert.match(html, /CombatEngine\.localPlayerNumber === 1 \? 2 : 1/);
    assert.match(html, /finishMatch\(\\$\{surrenderWinner\}\)/);
    assert.match(html, /syncBattleState\(s, this\.localPlayerNumber\)/);
});
