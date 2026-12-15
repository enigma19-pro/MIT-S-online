'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Babel = require('@babel/standalone');

test('the complete browser entrypoint JSX parses before deployment', () => {
    const htmlPath = path.join(__dirname, '..', 'index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');
    const scripts = [...html.matchAll(/<script\s+type=["']text\/babel["'][^>]*>([\s\S]*?)<\/script>/gi)];

    assert.equal(scripts.length, 1, 'index.html must contain exactly one Babel JSX entrypoint');

    let compiled;
    assert.doesNotThrow(() => {
        compiled = Babel.transform(scripts[0][1], {
            presets: ['react'],
            filename: 'index.html#babel-entrypoint'
        });
    }, 'the complete JSX entrypoint must compile with Babel Standalone');

    assert.ok(compiled?.code?.length > 0, 'Babel must produce executable JavaScript');
    assert.doesNotMatch(compiled.code, /<\/?[A-Za-z][^>]*>/, 'compiled JavaScript must not retain JSX tags');
});


test('the procedural renderer parses and publishes its browser globals', () => {
    const vm = require('node:vm');
    const rendererPath = path.join(__dirname, '..', 'mit-procedural-renderer.js');
    const renderer = fs.readFileSync(rendererPath, 'utf8');

    assert.doesNotThrow(() => {
        new vm.Script(renderer, { filename: 'mit-procedural-renderer.js' });
    }, 'the procedural renderer must be valid browser JavaScript');

    assert.match(renderer, /window\.MITSProcedural\s*=/);
    assert.match(renderer, /window\.MITBattleArena\s*=/);
    assert.doesNotMatch(renderer, /\broot\.MITSProcedural\b/);
});

test('the browser entrypoint keeps its runtime dependencies in executable order', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const reactIndex = html.indexOf('react@18.3.1/umd/react.production.min.js');
    const domIndex = html.indexOf('react-dom@18.3.1/umd/react-dom.production.min.js');
    const babelIndex = html.indexOf('@babel/standalone@');
    const entryIndex = html.indexOf('<script type="text/babel">');
    const lifecycleIndex = html.indexOf('online-room-lifecycle.js');
    const rulesIndex = html.indexOf('game-rules.js');
    const rendererIndex = html.indexOf('mit-procedural-renderer.js');
    const adapterIndex = html.indexOf('mit-repo-adapter.js');

    for (const [name, index] of Object.entries({
        React: reactIndex,
        ReactDOM: domIndex,
        Babel: babelIndex,
        'online lifecycle': lifecycleIndex,
        'game rules': rulesIndex,
        'procedural renderer': rendererIndex,
        'repository adapter': adapterIndex,
        'JSX entrypoint': entryIndex
    })) {
        assert.notEqual(index, -1, name + ' script must be present');
    }

    assert.ok(reactIndex < domIndex, 'React must load before ReactDOM');
    assert.ok(domIndex < babelIndex, 'ReactDOM must load before Babel');
    assert.ok(babelIndex < entryIndex, 'Babel must load before the JSX entrypoint');
    assert.ok(lifecycleIndex < entryIndex, 'room lifecycle helpers must load before the app');
    assert.ok(rulesIndex < entryIndex, 'game rules must load before the app');
    assert.ok(rulesIndex < rendererIndex && rendererIndex < adapterIndex && adapterIndex < entryIndex, 'the adapter must load after its modules and before the JSX app');
});

test('startup watchdog reports failed scripts instead of leaving an infinite loader', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.match(html, /MITSMarkAppReady/);
    assert.match(html, /addEventListener\('error'/);
    assert.match(html, /No se pudo cargar MIT’S/);
    assert.match(html, /}, 12000\)/);
});

test('Firebase auth initialization waits for the deferred module to become ready', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.match(html, /dispatchEvent\(new Event\('mits-firebase-ready'\)\)/);
    assert.match(html, /addEventListener\('mits-firebase-ready', initializeAuth\)/);
    assert.match(html, /removeEventListener\('mits-firebase-ready', initializeAuth\)/);
});


test('the app calls game rules and room lifecycle through MitRepoAdapter', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.match(html, /window\.MitRepoAdapter\.rules\.normalizePassiveState/);
    assert.match(html, /window\.MitRepoAdapter\.lifecycle\.presenceTimeoutPatch/);
    assert.doesNotMatch(html, /window\.MITSGameRules\./);
    assert.doesNotMatch(html, /window\.MITSOnlineRoomLifecycle\./);
});
