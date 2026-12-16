'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const bridge = fs.readFileSync(path.join(root, 'mits-reference-bridge.js'), 'utf8');
const rules = fs.readFileSync(path.join(root, 'database.rules.json'), 'utf8');

test('Firebase presence is registered with onDisconnect and checked after a grace period', () => {
    assert.match(bridge, /PRESENCE_GRACE_MS\s*=\s*2500/);
    assert.match(bridge, /onDisconnect\(\)\.remove\(\)/);
    assert.match(bridge, /presenceTimeoutPatch/);
    assert.match(bridge, /monitorOpponentPresence/);
    assert.match(bridge, /roomRef\.transaction\(current =>/);
    assert.match(bridge, /releasePresenceSubscription/);
});

test('the bridge maps the reference room path to the existing protected rooms path', () => {
    assert.match(bridge, /if \(clean === 'mits_rooms'\) return 'rooms'/);
    assert.match(bridge, /clean\.startsWith\('mits_rooms\/'\)/);
    assert.match(bridge, /hostUid/);
    assert.match(bridge, /guestUid/);
});

test('the deployed Firebase rules remain on the protected rooms schema', () => {
    const parsed = JSON.parse(rules);
    assert.ok(parsed.rules.rooms, 'existing rooms rules must remain present');
    assert.equal(parsed.rules.mits_rooms, undefined, 'do not add a second permissive database root');
    assert.doesNotMatch(rules, /"\.read"\s*:\s*true/);
});

test('a reference-index room exit is translated to a lifecycle patch, not an unrestricted delete', () => {
    assert.match(bridge, /explicitExitPatch\(latestRoom, uid\)/);
    assert.match(bridge, /explicitExitPatch\(latestRoom, uid\)/);
    assert.match(bridge, /nativeRef\.update\(patch\)/);
    assert.doesNotMatch(bridge, /if \(!info \|\| !info\.isRoot\) return nativeRef\.remove\(\);[\s\S]{0,300}return nativeRef\.remove\(\);/);
});


test('the bridge creates public metadata only from the protected room identity and expiry', () => {
    assert.match(bridge, /function createPublicListing\(room\)/);
    assert.match(bridge, /nativeDb\.ref\('publicRooms\/' \+ info\.code\)/);
    assert.match(bridge, /createPublicListing\(normalized\)/);
    assert.match(bridge, /createPublicListing\(latestRoom\)/);
});
