'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const configSource = fs.readFileSync(path.join(root, 'firebase-auto-config.js'), 'utf8');

test('Firebase project configuration is loaded automatically before Firebase SDK and game code', () => {
    const configIndex = html.indexOf('./firebase-auto-config.js');
    const appSdkIndex = html.indexOf('firebase-app-compat.js');
    const authSdkIndex = html.indexOf('firebase-auth-compat.js');
    const databaseSdkIndex = html.indexOf('firebase-database-compat.js');
    const gameIndex = html.indexOf('const MultiplayerManager');

    for (const value of [configIndex, appSdkIndex, authSdkIndex, databaseSdkIndex, gameIndex]) {
        assert.notEqual(value, -1);
    }
    assert.ok(configIndex < appSdkIndex && appSdkIndex < authSdkIndex);
    assert.ok(authSdkIndex < databaseSdkIndex && databaseSdkIndex < gameIndex);
});

test('the bundled configuration points to the existing MIT-S Online Firebase project', () => {
    const sandbox = { window: {} };
    vm.runInNewContext(configSource, sandbox);
    const config = sandbox.window.FIREBASE_CONFIG;
    assert.equal(config.projectId, 'mit-s-online');
    assert.equal(config.authDomain, 'mit-s-online.firebaseapp.com');
    assert.equal(config.databaseURL, 'https://mit-s-online-default-rtdb.firebaseio.com/');
    assert.ok(config.apiKey);
    assert.ok(config.appId);
    assert.equal(Object.isFrozen(config), true);
});

test('the Firebase panel no longer asks the player to paste JSON or configure credentials', () => {
    assert.doesNotMatch(html, /firebase-config-input/);
    assert.doesNotMatch(html, /Pega tu objeto firebaseConfig/);
    assert.doesNotMatch(html, /saveFirebaseConfig|clearFirebaseConfig/);
    assert.match(html, /CONEXIÓN AUTOMÁTICA FIREBASE/);
    assert.match(html, /No necesitas pegar claves, copiar JSON/);
});

test('the game waits for anonymous authentication before treating a room as online', () => {
    assert.match(html, /signInAnonymously\(\)/);
    assert.match(html, /this\.connectionPromise/);
    assert.match(html, /async ensureConnection\(\)/);
    assert.match(html, /await this\.ensureConnection\(\)/);
    assert.match(html, /connectionState = this\.isConnected \? 'connected' : 'offline'/);
    assert.match(html, /connectionState = 'offline'/);
});

test('the original protected database rules are still the only deployed schema', () => {
    const rules = JSON.parse(fs.readFileSync(path.join(root, 'database.rules.json'), 'utf8'));
    assert.ok(rules.rules.rooms);
    assert.ok(rules.rules.publicRooms);
    assert.equal(rules.rules.mits_rooms, undefined);
});
