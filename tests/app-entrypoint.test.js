'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('the reference game entrypoint contains valid executable JavaScript', () => {
    const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
        .filter(match => !/\bsrc\s*=/.test(match[1]) && match[2].trim());
    assert.equal(inlineScripts.length, 1, 'the tactical game must keep one main inline script');
    assert.doesNotThrow(() => new vm.Script(inlineScripts[0][2], { filename: 'index.html#game' }));
});

test('Firebase and all compatibility modules load before the game script', () => {
    const firebaseIndex = html.indexOf('firebase-database-compat.js');
    const rulesIndex = html.indexOf('./game-rules.js');
    const lifecycleIndex = html.indexOf('./online-room-lifecycle.js');
    const rendererIndex = html.indexOf('./mit-procedural-renderer.js');
    const bridgeIndex = html.indexOf('./mits-reference-bridge.js');
    const combatSyncIndex = html.indexOf('./multiplayer-combat-sync.js');
    const inlineIndex = html.indexOf('<script>', bridgeIndex);

    for (const [label, value] of Object.entries({
        Firebase: firebaseIndex,
        'game rules': rulesIndex,
        'room lifecycle': lifecycleIndex,
        'procedural renderer': rendererIndex,
        'reference bridge': bridgeIndex,
        'combat sync module': combatSyncIndex,
        'main script': inlineIndex
    })) assert.notEqual(value, -1, label + ' must be present');

    assert.ok(firebaseIndex < rulesIndex && rulesIndex < lifecycleIndex);
    assert.ok(lifecycleIndex < rendererIndex && rendererIndex < bridgeIndex && bridgeIndex < combatSyncIndex && combatSyncIndex < inlineIndex);
    assert.doesNotMatch(html.slice(rulesIndex, inlineIndex), /<script[^>]+\bdefer\b/i,
        'compatibility scripts must run synchronously before the game initializes');
});

test('the index does not instruct users to install permissive mits_rooms rules', () => {
    assert.doesNotMatch(html, /"\.read"\s*:\s*true/);
    assert.match(html, /reglas protegidas del repositorio/i);
    assert.match(html, /window\.MitRepoAdapter/);
});

test('the index preserves the full tactical visual and screen structure', () => {
    for (const required of [
        'ambient-bg-canvas', 'battle-arena-canvas', 'firebase-modal',
        'MIT_ROSTER', 'CombatEngine', 'MultiplayerManager',
        'ProfileManager', 'viewPublicRooms', 'viewBattlefield'
    ]) assert.ok(html.includes(required), 'missing reference feature: ' + required);
});


test('the public room radar uses authenticated live listings instead of presenting demo bots as real players', () => {
    assert.match(html, /this\.db\.ref\('publicRooms'\)/);
    assert.match(html, /isPublicRoomAvailable/);
    assert.match(html, /JUGADOR REAL/);
    assert.match(html, /IA LOCAL/);
    assert.match(html, /startPublicRoomsRadar/);
    assert.match(html, /stopPublicRoomsRadar/);
});
