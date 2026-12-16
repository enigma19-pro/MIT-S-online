'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Sync = require('../multiplayer-combat-sync.js');

const room = {
    hostUid: 'host-uid',
    guestUid: 'guest-uid',
    hostName: 'Host',
    guestName: 'Guest',
    hostMit: 'tecnico',
    guestMit: 'muralla',
    teamSize: 1
};

test('host is always player 1 and guest is always player 2', () => {
    const hostSetup = Sync.getBattleSetup(room, 'host-uid');
    const guestSetup = Sync.getBattleSetup(room, 'guest-uid');

    assert.equal(hostSetup.localPlayerNumber, 1);
    assert.equal(guestSetup.localPlayerNumber, 2);
    assert.deepEqual(guestSetup.p1TeamIds, hostSetup.p1TeamIds);
    assert.deepEqual(guestSetup.p2TeamIds, hostSetup.p2TeamIds);
    assert.equal(guestSetup.p1Name, 'Host');
    assert.equal(guestSetup.p2Name, 'Guest');
});

test('only authenticated room members receive an online battle setup', () => {
    assert.equal(Sync.getBattleSetup(room, 'stranger'), null);
    assert.equal(Sync.getBattleSetup(null, 'host-uid'), null);
});

test('practice room keeps the local human on player 1 and the bot on player 2', () => {
    const setup = Sync.getBattleSetup({
        hostId: 'remote-host',
        guestId: 'local-uid',
        hostName: 'Centinela',
        guestName: 'Jugador',
        hostMit: 'berserker',
        guestMit: 'evasivo',
        isBotOpponent: true
    }, 'local-uid');

    assert.equal(setup.mode, 'ai');
    assert.equal(setup.localPlayerNumber, 1);
    assert.deepEqual(setup.p1TeamIds, ['evasivo']);
    assert.deepEqual(setup.p2TeamIds, ['berserker']);
});

test('full combat snapshots preserve both teams, active MITs, passives, turn and logs', () => {
    const state = {
        turnNumber: 7,
        activePlayer: 2,
        phase: 'ready',
        p1Name: 'Host',
        p2Name: 'Guest',
        p1Team: [{ id: 'tecnico', maxHp: 15, hp: 9, atk: 2, def: 2, techAtkStacks: 2 }],
        p2Team: [{ id: 'muralla', maxHp: 30, hp: 20, atk: 1, def: 2, murallaArmor: 3 }],
        p1ActiveIdx: 0,
        p2ActiveIdx: 0,
        lastRoll: { atkDie: 4, defDie: 3 },
        logs: [{ id: 10, text: 'Impacto', type: 'normal', turn: 7 }],
        stats: { p1DamageDealt: 5, p2DamageDealt: 3, p1Dodges: 1, p2Dodges: 2 },
        winner: null
    };

    const snapshot = Sync.createBattleSnapshot(state, 12);
    const restored = Sync.normalizeBattleSnapshot(snapshot);

    assert.equal(restored.revision, 12);
    assert.equal(restored.activePlayer, 2);
    assert.equal(restored.p1Team[0].techAtkStacks, 2);
    assert.equal(restored.p2Team[0].murallaArmor, 3);
    assert.equal(restored.p2Team[0].hp, 20);
    assert.equal(restored.logs[0].text, 'Impacto');
    assert.deepEqual(restored.stats, state.stats);
});

test('invalid or stale snapshots cannot replace a newer local battle state', () => {
    const state = {
        turnNumber: 1, activePlayer: 1, phase: 'ready',
        p1Team: [{ id: 'tecnico', maxHp: 15, hp: 15 }],
        p2Team: [{ id: 'muralla', maxHp: 30, hp: 30 }],
        p1ActiveIdx: 0, p2ActiveIdx: 0
    };
    const snapshot = Sync.createBattleSnapshot(state, 3);
    assert.equal(Sync.isNewerSnapshot(snapshot, 2), true);
    assert.equal(Sync.isNewerSnapshot(snapshot, 3), false);
    assert.equal(Sync.normalizeBattleSnapshot({ ...snapshot, activePlayer: 9 }), null);
    assert.equal(Sync.normalizeBattleSnapshot({ ...snapshot, phase: 'invalid' }), null);
});

