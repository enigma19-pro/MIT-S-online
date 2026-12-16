'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const bridge = require('../mits-reference-bridge.js');

test('the reference bridge converts paths and lifecycle statuses without changing the UI vocabulary', () => {
    assert.equal(bridge.mapPath('mits_rooms/ABCD'), 'rooms/ABCD');
    assert.equal(bridge.mapPath('/mits_rooms/ABCD/status/'), 'rooms/ABCD/status');
    assert.equal(bridge.toDatabaseStatus('in_battle'), 'battle');
    assert.equal(bridge.toLegacyStatus('building'), 'in_battle');
    assert.deepEqual(bridge.roomInfo('mits_rooms/ABCD/chat'), {
        code: 'ABCD', isRoot: false, relativePath: 'chat'
    });
});

test('new reference rooms are shaped for the existing authenticated RTDB rules', () => {
    const now = 1700000000000;
    const room = bridge.normalizeRoomForWrite({
        code: 'ABCD', hostId: 'host-uid', guestId: null,
        status: 'waiting', createdAt: now, isPublic: true,
        state: { hp1: 10, hp2: 20 }
    }, 'host-uid', now);

    assert.equal(room.hostUid, 'host-uid');
    assert.equal(room.guestUid, null);
    assert.equal(room.status, 'waiting');
    assert.equal(room.expiresAt, now + bridge.ROOM_TTL_MS);
    assert.ok(room.presence.player1);
    assert.equal(room.presence.player2, undefined);
});

test('guest joins and leaves are mirrored to the secure uid and presence fields', () => {
    const joined = bridge.normalizeRoomPatchForWrite({
        guestId: 'guest-uid', guestName: 'Guest', guestReady: true
    }, 'guest-uid', 100);
    assert.equal(joined.guestUid, 'guest-uid');
    assert.equal(joined['presence/player2'].connected, true);

    const left = bridge.normalizeRoomPatchForWrite({ guestId: null }, 'guest-uid', 200);
    assert.equal(left.guestUid, null);
    assert.equal(left.guestId, null);
    assert.equal(left.guestReady, false);
    assert.equal(left['presence/player2'], null);
});

test('the bridge exposes the legacy hook names expected by the reference index', () => {
    const calls = [];
    const root = {
        MITSGameRules: { isSuccessfulAttack: () => true },
        MITSOnlineRoomLifecycle: {
            ACTIVE_ROOM_STATUSES: ['building', 'battle', 'berserker_build', 'gameover'],
            getPlayerNumber: () => 1,
            presenceTimeoutPatch: () => ({ status: 'player_left' }),
            explicitExitPatch: () => ({ status: 'player_left' })
        },
        MITSProcedural: {
            MIT_ROSTER: [{ id: 'evasivo' }],
            MitRenderer: { drawMit: (...args) => calls.push(args) }
        },
        firebase: null
    };
    bridge.install(root);
    assert.equal(typeof root.MITGameRules.validateState, 'function');
    assert.equal(typeof root.OnlineRoomLifecycle.onRoomCreated, 'function');
    assert.equal(typeof root.MitProceduralRenderer.drawMit, 'function');
    assert.equal(root.MitProceduralRenderer.drawMit({
        ctx: {}, mitId: 'Agil1', x: 1, y: 2, radius: 3,
        time: 4, animState: 'idle', facing: 1
    }), true);
    assert.equal(calls[0][1], 'evasivo');
});

test('the room state normalizer keeps the legacy UI field names on reads', () => {
    const room = bridge.normalizeRoomForUI({
        hostUid: 'h', guestUid: 'g', status: 'battle'
    });
    assert.equal(room.hostId, 'h');
    assert.equal(room.guestId, 'g');
    assert.equal(room.status, 'in_battle');
});
