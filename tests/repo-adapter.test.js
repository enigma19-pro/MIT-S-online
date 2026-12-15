'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const rules = require('../game-rules.js');
const lifecycle = require('../online-room-lifecycle.js');

function loadRenderer() {
    const window = {};
    const React = {
        useRef: () => ({ current: null }),
        useEffect: () => {},
        createElement: () => ({})
    };
    const source = fs.readFileSync(path.join(root, 'mit-procedural-renderer.js'), 'utf8');
    vm.runInNewContext(source, { window, React }, { filename: 'mit-procedural-renderer.js' });
    return window;
}

function loadAdapter() {
    const rendererWindow = loadRenderer();
    const firebaseCalls = [];
    const firebase = {
        db: { id: 'test-db' },
        ready: Promise.resolve({ uid: 'adapter-test' }),
        ref: (db, refPath) => { firebaseCalls.push(['ref', db, refPath]); return { path: refPath }; },
        set: (...args) => { firebaseCalls.push(['set', ...args]); return Promise.resolve(); },
        update: (...args) => { firebaseCalls.push(['update', ...args]); return Promise.resolve(); },
        get: (...args) => { firebaseCalls.push(['get', ...args]); return Promise.resolve(); },
        onValue: (...args) => { firebaseCalls.push(['onValue', ...args]); return () => {}; },
        off: (...args) => { firebaseCalls.push(['off', ...args]); },
        runTransaction: (...args) => { firebaseCalls.push(['runTransaction', ...args]); return Promise.resolve(); },
        onDisconnect: (...args) => { firebaseCalls.push(['onDisconnect', ...args]); return { remove: () => Promise.resolve() }; }
    };
    const window = {
        MITSGameRules: rules,
        MITSOnlineRoomLifecycle: lifecycle,
        MITSProcedural: rendererWindow.MITSProcedural,
        MITBattleArena: rendererWindow.MITBattleArena,
        MITSFirebase: firebase,
        addEventListener: () => {},
        removeEventListener: () => {}
    };
    const source = fs.readFileSync(path.join(root, 'mit-repo-adapter.js'), 'utf8');
    vm.runInNewContext(source, { window }, { filename: 'mit-repo-adapter.js' });
    return { adapter: window.MitRepoAdapter, window, firebaseCalls };
}

test('adapter exposes and delegates every current game-rules API', () => {
    const { adapter } = loadAdapter();
    const methods = [
        'isSuccessfulAttack', 'resolveDefense', 'resolveHpAfterDamage',
        'findAvailableMitIndex', 'resolveMitDefeat', 'createPassiveState',
        'normalizePassiveState', 'beginPassiveAttackTurn', 'resolvePassiveAttack',
        'resolvePassiveDefense', 'applyPassiveDamageConsequences', 'advancePassiveTurn',
        'clearTemporaryPassiveEffects', 'activateBerserkerSecondPhase'
    ];

    for (const method of methods) {
        assert.equal(typeof adapter.rules[method], 'function', \`rules.\${method} must be exposed\`);
        assert.equal(typeof rules[method], 'function', \`game-rules.js must export \${method}\`);
    }
    assert.equal(adapter.rules.isSuccessfulAttack([4], 4), true);
    assert.equal(adapter.rules.PASSIVE_CLASS_IDS, rules.PASSIVE_CLASS_IDS);

    const berserker = {
        id: 'test-berserker',
        classData: { id: 'Resistente1' },
        passiveState: { ...rules.createPassiveState('Resistente1'), berserkerPhase: 1 }
    };
    const phaseTwo = adapter.rules.activateBerserkerSecondPhase(berserker, [1], [2, 3, 4, 5, 6]);
    assert.equal(phaseTwo.passiveState.berserkerPhase, 2, 'both dice arrays must be forwarded');
    assert.deepEqual(phaseTwo.attackNums, [1]);
    assert.deepEqual(phaseTwo.evadeNums, [2, 3, 4, 5, 6]);
});

test('adapter exposes and delegates every current room-lifecycle API', () => {
    const { adapter } = loadAdapter();
    const methods = [
        'explicitExitPatch', 'getPlayerNumber', 'hasPlayerPresence',
        'isPublicRoomAvailable', 'isWaitingRoomExpired',
        'presenceTimeoutPatch', 'waitingRoomExpiryPatch'
    ];

    for (const method of methods) {
        assert.equal(typeof adapter.lifecycle[method], 'function', \`lifecycle.\${method} must be exposed\`);
        assert.equal(typeof lifecycle[method], 'function', \`online-room-lifecycle.js must export \${method}\`);
    }
    assert.equal(adapter.lifecycle.getPlayerNumber({ hostUid: 'host' }, 'host'), 1);
    assert.equal(adapter.lifecycle.ACTIVE_ROOM_STATUSES, lifecycle.ACTIVE_ROOM_STATUSES);
});

test('adapter uses the real procedural renderer exports and translates legacy class IDs', () => {
    const { adapter, window } = loadAdapter();
    assert.ok(window.MITSProcedural.MIT_ROSTER.length > 0);
    assert.equal(typeof window.MITSProcedural.MitRenderer.drawMit, 'function');
    assert.equal(adapter.renderer.getBattleArenaComponent(), window.MITBattleArena);
    assert.equal(adapter.renderer.toRosterId('Agil1'), 'evasivo');
    assert.equal(adapter.renderer.toRosterId('Normal1'), 'tecnico');
    assert.equal(adapter.renderer.toClassId('duelista'), 'Dano2');
});

test('Firebase adapter delegates to the existing client without creating another client', async () => {
    const { adapter, firebaseCalls } = loadAdapter();
    const roomRef = adapter.firebase.ref('rooms/ABCD');
    await adapter.firebase.set(roomRef, { status: 'waiting' });
    await adapter.firebase.update(roomRef, { player1Name: 'Test' });
    await adapter.firebase.get(roomRef);
    adapter.firebase.onValue(roomRef, () => {});
    adapter.firebase.off(roomRef, 'value', () => {});
    await adapter.firebase.runTransaction(roomRef, current => current);
    adapter.firebase.onDisconnect(roomRef);

    assert.equal(adapter.firebase.getClient().db.id, 'test-db');
    assert.equal(await adapter.firebase.getReadyPromise().then(user => user.uid), 'adapter-test');
    assert.equal(adapter.firebase.playerPresenceRef('ABCD', 2, 'guest').path, 'rooms/ABCD/presence/player2/guest');
    assert.deepEqual(firebaseCalls.map(call => call[0]), [
        'ref', 'set', 'update', 'get', 'onValue', 'off', 'runTransaction', 'onDisconnect', 'ref'
    ]);
});
