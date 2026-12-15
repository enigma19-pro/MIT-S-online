        (function (window) {
            'use strict';

            const CLASS_TO_ROSTER_ID = Object.freeze({
                Agil1: 'evasivo',
                Agil2: 'movil',
                Normal1: 'tecnico',
                Normal2: 'versatil',
                Resistente1: 'berserker',
                Resistente2: 'muralla',
                Dano1: 'destructor',
                Dano2: 'duelista'
            });

            const ROSTER_TO_CLASS_ID = Object.freeze(
                Object.fromEntries(
                    Object.entries(CLASS_TO_ROSTER_ID).map(([classId, rosterId]) => [rosterId, classId])
                )
            );

            function requireGlobal(globalName, errorLabel) {
                const mod = window[globalName];
                if (!mod) {
                    throw new Error(\`MitRepoAdapter: módulo requerido no disponible (\${errorLabel || globalName}).\`);
                }
                return mod;
            }

            function getRules() {
                return requireGlobal('MITSGameRules', 'window.MITSGameRules / game-rules.js');
            }

            function getLifecycle() {
                return requireGlobal('MITSOnlineRoomLifecycle', 'window.MITSOnlineRoomLifecycle / online-room-lifecycle.js');
            }

            function getProcedural() {
                return requireGlobal('MITSProcedural', 'window.MITSProcedural / mit-procedural-renderer.js');
            }

            function getFirebase() {
                return requireGlobal('MITSFirebase', 'window.MITSFirebase');
            }

            const MitRepoAdapter = {
                version: '1.0.0',

                /* 1. game-rules.js -> window.MITSGameRules */
                rules: {
                    get PASSIVE_CLASS_IDS() {
                        return getRules().PASSIVE_CLASS_IDS;
                    },
                    isSuccessfulAttack(attackNums, roll) {
                        return getRules().isSuccessfulAttack(attackNums, roll);
                    },
                    resolveDefense(params) {
                        return getRules().resolveDefense(params);
                    },
                    resolveHpAfterDamage(params) {
                        return getRules().resolveHpAfterDamage(params);
                    },
                    findAvailableMitIndex(mits, activeIndex) {
                        return getRules().findAvailableMitIndex(mits, activeIndex);
                    },
                    resolveMitDefeat(params) {
                        return getRules().resolveMitDefeat(params);
                    },
                    createPassiveState(classId) {
                        return getRules().createPassiveState(classId);
                    },
                    normalizePassiveState(mit) {
                        return getRules().normalizePassiveState(mit);
                    },
                    beginPassiveAttackTurn(mit, random) {
                        return getRules().beginPassiveAttackTurn(mit, random);
                    },
                    resolvePassiveAttack(params) {
                        return getRules().resolvePassiveAttack(params);
                    },
                    resolvePassiveDefense(params) {
                        return getRules().resolvePassiveDefense(params);
                    },
                    applyPassiveDamageConsequences(params) {
                        return getRules().applyPassiveDamageConsequences(params);
                    },
                    advancePassiveTurn(mit, options) {
                        return getRules().advancePassiveTurn(mit, options);
                    },
                    clearTemporaryPassiveEffects(mit) {
                        return getRules().clearTemporaryPassiveEffects(mit);
                    },
                    activateBerserkerSecondPhase(mit, attackNums, evadeNums) {
                        return getRules().activateBerserkerSecondPhase(mit, attackNums, evadeNums);
                    }
                },

                /* 2. online-room-lifecycle.js -> window.MITSOnlineRoomLifecycle */
                lifecycle: {
                    get ACTIVE_ROOM_STATUSES() {
                        return getLifecycle().ACTIVE_ROOM_STATUSES;
                    },
                    explicitExitPatch(room, uid) {
                        return getLifecycle().explicitExitPatch(room, uid);
                    },
                    getPlayerNumber(room, uid) {
                        return getLifecycle().getPlayerNumber(room, uid);
                    },
                    hasPlayerPresence(room, playerNum) {
                        return getLifecycle().hasPlayerPresence(room, playerNum);
                    },
                    isPublicRoomAvailable(listing, room, now, ttlMs) {
                        return getLifecycle().isPublicRoomAvailable(listing, room, now, ttlMs);
                    },
                    isWaitingRoomExpired(room, now) {
                        return getLifecycle().isWaitingRoomExpired(room, now);
                    },
                    presenceTimeoutPatch(room, localPlayerNum, opponentPlayerNum) {
                        return getLifecycle().presenceTimeoutPatch(room, localPlayerNum, opponentPlayerNum);
                    },
                    waitingRoomExpiryPatch(room, uid, now) {
                        return getLifecycle().waitingRoomExpiryPatch(room, uid, now);
                    }
                },

                /* 3. mit-procedural-renderer.js -> window.MITSProcedural & window.MITBattleArena */
                renderer: {
                    getRoster() {
                        return getProcedural().MIT_ROSTER || [];
                    },
                    getMitRenderer() {
                        const proc = getProcedural();
                        if (!proc.MitRenderer || typeof proc.MitRenderer.drawMit !== 'function') {
                            throw new Error('MitRepoAdapter: MitRenderer.drawMit no está disponible en window.MITSProcedural.');
                        }
                        return proc.MitRenderer;
                    },
                    getBattleArenaComponent() {
                        if (!window.MITBattleArena) {
                            throw new Error('MitRepoAdapter: window.MITBattleArena no está disponible.');
                        }
                        return window.MITBattleArena;
                    },
                    toRosterId(mitOrId) {
                        const raw = typeof mitOrId === 'string'
                            ? mitOrId
                            : (mitOrId?.classData?.id || mitOrId?.classId || mitOrId?.id || 'evasivo');
                        return CLASS_TO_ROSTER_ID[raw] || raw;
                    },
                    toClassId(rosterId) {
                        return ROSTER_TO_CLASS_ID[rosterId] || rosterId;
                    },
                    drawMit(ctx, mitOrId, x, y, radius, time, animState = 'idle', facing = 1, extra = {}) {
                        const mitRenderer = this.getMitRenderer();
                        const rosterId = this.toRosterId(mitOrId);
                        return mitRenderer.drawMit(ctx, rosterId, x, y, radius, time, animState, facing, extra);
                    }
                },

                /* 4. Firebase Realtime Database -> window.MITSFirebase + evento mits-firebase-ready */
                firebase: {
                    getClient() {
                        return getFirebase();
                    },
                    whenReady(callback) {
                        if (typeof callback !== 'function') return () => {};
                        if (window.MITSFirebase) {
                            callback(window.MITSFirebase);
                            return () => {};
                        }
                        const handler = () => {
                            if (window.MITSFirebase) callback(window.MITSFirebase);
                        };
                        window.addEventListener('mits-firebase-ready', handler);
                        return () => window.removeEventListener('mits-firebase-ready', handler);
                    },
                    ref(path) {
                        const fb = getFirebase();
                        return fb.ref(fb.db, path);
                    },
                    set(targetRef, value) {
                        return getFirebase().set(targetRef, value);
                    },
                    update(targetRef, value) {
                        return getFirebase().update(targetRef, value);
                    },
                    get(targetRef) {
                        return getFirebase().get(targetRef);
                    },
                    onValue(targetRef, callback, cancelCallback) {
                        return getFirebase().onValue(targetRef, callback, cancelCallback);
                    },
                    off(targetRef, eventType, callback) {
                        return getFirebase().off(targetRef, eventType, callback);
                    },
                    runTransaction(targetRef, transactionUpdate, onComplete, applyLocally) {
                        return getFirebase().runTransaction(targetRef, transactionUpdate, onComplete, applyLocally);
                    },
                    onDisconnect(targetRef) {
                        return getFirebase().onDisconnect(targetRef);
                    },
                    getReadyPromise() {
                        return getFirebase().ready;
                    },
                    playerPresenceRef(roomCode, playerNum, uid) {
                        return this.ref(\`rooms/\${roomCode}/presence/player\${playerNum}/\${uid}\`);
                    }
                }
            };

            window.MitRepoAdapter = MitRepoAdapter;
        })(window);
