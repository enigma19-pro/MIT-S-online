'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const bridge = require('../mits-reference-bridge.js');

test('the reference bridge keeps preparation separate and maps only final battle to the legacy start signal', () => {
    assert.equal(bridge.mapPath('mits_rooms/ABCD'), 'rooms/ABCD');
    assert.equal(bridge.mapPath('/mits_rooms/ABCD/status/'), 'rooms/ABCD/status');
    assert.equal(bridge.toDatabaseStatus('in_battle'), 'battle');
    assert.equal(bridge.toLegacyStatus('building'), 'building');
    assert.equal(bridge.toLegacyStatus('battle'), 'in_battle');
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


test('the Firebase Compat facade redirects writes into rooms and supplies required security metadata', async () => {
    const calls = [];
    const stored = new Map();
    const nativeDb = {
        ref(path) {
            return {
                path,
                set(value) {
                    calls.push(['set', path, value]);
                    stored.set(path, value);
                    return Promise.resolve();
                },
                update(patch) {
                    calls.push(['update', path, patch]);
                    const current = stored.get(path) || {};
                    stored.set(path, { ...current, ...patch });
                    return Promise.resolve();
                },
                get() {
                    const value = stored.get(path) || null;
                    return Promise.resolve({
                        val: () => value,
                        exists: () => value !== null
                    });
                },
                onDisconnect: () => ({ remove: () => Promise.resolve() }),
                on(eventName, callback) {
                    if (path === '.info/connected') callback({ val: () => true });
                    return callback;
                },
                off() {},
                remove() {
                    calls.push(['remove', path]);
                    stored.delete(path);
                    return Promise.resolve();
                }
            };
        }
    };
    const root = {
        MITSGameRules: {},
        MITSOnlineRoomLifecycle: {
            ACTIVE_ROOM_STATUSES: ['building', 'battle', 'berserker_build', 'gameover'],
            getPlayerNumber: () => 1,
            presenceTimeoutPatch: () => null,
            explicitExitPatch: () => null
        },
        MITSProcedural: null,
        firebase: {
            auth: () => ({ currentUser: { uid: 'host-uid' } }),
            database: () => nativeDb
        }
    };

    bridge.install(root);
    const db = root.firebase.database();
    await db.ref('mits_rooms/ROOM1').set({
        code: 'ROOM1', hostId: 'host-uid', guestId: null,
        status: 'waiting', isPublic: true, name: 'Test Room',
        hostName: 'Host', teamSize: 1, createdAt: 1700000000000
    });

    const createCall = calls.find(call => call[0] === 'set' && call[1] === 'rooms/ROOM1');
    assert.ok(createCall, 'the write must target the protected rooms path');
    assert.equal(createCall[2].hostUid, 'host-uid');
    assert.ok(createCall[2].expiresAt > createCall[2].createdAt);
    assert.ok(createCall[2].presence.player1);
    const publicListing = calls.find(call => call[0] === 'set' && call[1] === 'publicRooms/ROOM1');
    assert.ok(publicListing, 'public room metadata must be indexed separately');
    assert.equal(publicListing[2].hostUid, 'host-uid');
    assert.equal(publicListing[2].status, 'waiting');

    await db.ref('mits_rooms/ROOM1').update({ guestId: 'guest-uid', guestName: 'Guest' });
    const joinCall = calls.find(call => call[0] === 'update' && call[1] === 'rooms/ROOM1');
    assert.equal(joinCall[2].guestUid, 'guest-uid');
    assert.ok(joinCall[2]['presence/player2']);
    assert.ok(calls.some(call => call[0] === 'remove' && call[1] === 'publicRooms/ROOM1'),
        'a full room must be removed from the public radar');

    await db.ref('mits_rooms/ROOM1/status').set('in_battle');
    const statusCalls = calls.filter(call => call[0] === 'set' && call[1] === 'rooms/ROOM1/status');
    assert.deepEqual(statusCalls.map(call => call[2]), ['building', 'battle']);
    assert.ok(calls.filter(call => call[0] === 'remove' && call[1] === 'publicRooms/ROOM1').length >= 2,
        'a room leaving the waiting state must be removed from the public radar');
});
