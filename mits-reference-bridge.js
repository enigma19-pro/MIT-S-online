(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) {
        root.MITSReferenceBridge = api;
        api.install(root);
    }
}(typeof window !== 'undefined' ? window : null, function () {
    'use strict';

    const ROOM_TTL_MS = 30 * 60 * 1000;
    const PRESENCE_GRACE_MS = 2500;
    const presenceSubscriptions = new Map();
    const presenceTimers = new Map();

    function clone(value) {
        if (value === null || typeof value !== 'object') return value;
        if (Array.isArray(value)) return value.map(clone);
        const result = {};
        Object.keys(value).forEach(key => { result[key] = clone(value[key]); });
        return result;
    }

    function toDatabaseStatus(status) {
        if (status === 'in_battle') return 'battle';
        return status;
    }

    function toLegacyStatus(status) {
        // Only the final database status "battle" may start the combat UI.
        if (status === 'battle') return 'in_battle';
        return status;
    }

    function mapPath(path) {
        const clean = String(path || '').replace(/^\/+|\/+$/g, '');
        if (clean === 'mits_rooms') return 'rooms';
        if (clean.startsWith('mits_rooms/')) return 'rooms/' + clean.slice('mits_rooms/'.length);
        return clean;
    }

    function roomInfo(path) {
        const parts = String(path || '').replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
        if (parts[0] !== 'mits_rooms' || !parts[1]) return null;
        return { code: parts[1], isRoot: parts.length === 2, relativePath: parts.slice(2).join('/') };
    }

    function normalizeRoomForWrite(room, uid, now) {
        const result = clone(room || {});
        const createdAt = Number.isSafeInteger(result.createdAt) && result.createdAt > 0 ? result.createdAt : now;
        const hostUid = result.hostUid || result.hostId || uid || null;
        const guestUid = result.guestUid || result.guestId || null;
        result.hostUid = hostUid;
        result.hostId = result.hostId || hostUid;
        result.guestUid = guestUid;
        result.guestId = result.guestId || guestUid;
        result.status = toDatabaseStatus(result.status || 'waiting');
        result.createdAt = createdAt;
        result.expiresAt = Number.isSafeInteger(result.expiresAt) ? result.expiresAt : createdAt + ROOM_TTL_MS;
        result.presence = result.presence && typeof result.presence === 'object' ? result.presence : {};
        if (hostUid) result.presence.player1 = result.presence.player1 || { connected: true, updatedAt: now };
        if (guestUid) result.presence.player2 = result.presence.player2 || { connected: true, updatedAt: now };
        if (typeof result.activePlayer === 'number') result.currentTurnPlayer = result.activePlayer;
        if (result.winner === 1 || result.winner === 2) result.status = 'gameover';
        return result;
    }


    function createPublicListing(room) {
        return {
            hostUid: room.hostUid,
            status: room.status || 'waiting',
            createdAt: room.createdAt,
            expiresAt: room.expiresAt,
            name: room.name || 'Arena pública',
            hostName: room.hostName || 'Operador',
            teamSize: Number.isInteger(room.teamSize) ? room.teamSize : 1,
            hostMit: room.hostMit || 'evasivo'
        };
    }

    function normalizeRoomPatchForWrite(patch, uid, now) {
        const result = clone(patch || {});
        if (Object.prototype.hasOwnProperty.call(result, 'hostId')) {
            result.hostUid = result.hostId;
        }
        if (Object.prototype.hasOwnProperty.call(result, 'guestId')) {
            result.guestUid = result.guestId;
            if (result.guestId) {
                result['presence/player2'] = { connected: true, updatedAt: now };
            } else {
                result['presence/player2'] = null;
            }
        }
        if (Object.prototype.hasOwnProperty.call(result, 'status')) {
            result.status = toDatabaseStatus(result.status);
        }
        if (typeof result.activePlayer === 'number') {
            result.currentTurnPlayer = result.activePlayer;
        }
        if (result.winner === 1 || result.winner === 2) {
            result.status = 'gameover';
        }
        if (result.guestUid === null) {
            result.guestId = null;
            result.guestName = null;
            result.guestReady = false;
            result['presence/player2'] = null;
        }
        return result;
    }

    function normalizeRoomForUI(room) {
        if (!room || typeof room !== 'object' || Array.isArray(room)) return room;
        const result = clone(room);
        if (result.hostUid) result.hostId = result.hostUid;
        result.guestId = result.guestUid || null;
        result.status = toLegacyStatus(result.status);
        return result;
    }

    function isPresenceAlive(value) {
        return !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0;
    }

    function makeSnapshot(snapshot, path) {
        const info = roomInfo(path);
        let rawValue = snapshot && typeof snapshot.val === 'function' ? snapshot.val() : null;
        let cancelled = false;
        if (info && info.isRoot && rawValue && rawValue.status === 'cancelled') {
            cancelled = true;
            rawValue = null;
        } else if (info && info.isRoot) {
            rawValue = normalizeRoomForUI(rawValue);
        } else if (info && info.relativePath === 'status') {
            rawValue = toLegacyStatus(rawValue);
        }
        return {
            key: snapshot && snapshot.key,
            ref: snapshot && snapshot.ref,
            exists: () => !cancelled && !!(snapshot && typeof snapshot.exists === 'function' ? snapshot.exists() : rawValue !== null),
            val: () => clone(rawValue),
            child: key => snapshot && typeof snapshot.child === 'function'
                ? makeSnapshot(snapshot.child(key), path + '/' + key)
                : makeSnapshot({ val: () => rawValue && rawValue[key], exists: () => !!(rawValue && rawValue[key]) }, path + '/' + key)
        };
    }

    function clearPresenceTimer(key, root) {
        const timer = presenceTimers.get(key);
        if (timer) (root.clearTimeout || clearTimeout)(timer);
        presenceTimers.delete(key);
    }

    function monitorOpponentPresence(db, code, room, uid, root) {
        if (!room || typeof uid !== 'string' || !uid) return;
        const lifecycle = root.MITSOnlineRoomLifecycle;
        if (!lifecycle || typeof lifecycle.getPlayerNumber !== 'function') return;
        const playerNum = lifecycle.getPlayerNumber(room, uid);
        if (!playerNum) return;
        const opponentNum = playerNum === 1 ? 2 : 1;
        const opponentUid = opponentNum === 1 ? room.hostUid : room.guestUid;
        const key = code + ':' + playerNum;
        const ownPresence = room.presence && room.presence['player' + playerNum];
        const opponentPresence = room.presence && room.presence['player' + opponentNum];

        if (!opponentUid || isPresenceAlive(opponentPresence) || !isPresenceAlive(ownPresence)) {
            clearPresenceTimer(key, root);
            return;
        }
        if (room.status === 'waiting' && !room.guestUid && playerNum === 1) {
            clearPresenceTimer(key, root);
            return;
        }
        if (room.status !== 'waiting' && !(lifecycle.ACTIVE_ROOM_STATUSES || []).includes(room.status)) return;
        if (presenceTimers.has(key)) return;

        const schedule = root.setTimeout || setTimeout;
        const timer = schedule(async () => {
            presenceTimers.delete(key);
            try {
                const roomRef = db.ref('rooms/' + code);
                // La comprobación y el cambio de estado ocurren en una transacción:
                // una reconexión simultánea aborta el cierre en lugar de perder la carrera.
                const transaction = await roomRef.transaction(current => {
                    if (!current || isPresenceAlive(current.presence && current.presence['player' + opponentNum])) {
                        return;
                    }
                    const patch = lifecycle.presenceTimeoutPatch(current, playerNum, opponentNum);
                    if (!patch) return;

                    const nextRoom = Object.assign({}, current, patch);
                    if (patch.guestUid === null) {
                        nextRoom.guestUid = null;
                        nextRoom.guestId = null;
                        nextRoom.guestName = null;
                        nextRoom.guestReady = false;
                        nextRoom.player2Name = '';
                        nextRoom.presence = Object.assign({}, current.presence || {});
                        delete nextRoom.presence.player2;
                    }
                    delete nextRoom['presence/player2'];
                    return nextRoom;
                });

                if (!transaction || !transaction.committed) return;
                const updatedRoom = transaction.snapshot && transaction.snapshot.val();
                if (!updatedRoom) return;
                const listingRef = db.ref('publicRooms/' + code);
                if (updatedRoom.status === 'waiting' && updatedRoom.isPublic === true
                    && !updatedRoom.guestUid && updatedRoom.hostUid === uid) {
                    await listingRef.set(createPublicListing(updatedRoom));
                } else {
                    await listingRef.remove().catch(() => {});
                }
            } catch (error) {
                if (root.console && typeof root.console.warn === 'function') {
                    root.console.warn('[MIT’S] No se pudo confirmar la desconexión de sala:', error);
                }
            }
        }, PRESENCE_GRACE_MS);
        presenceTimers.set(key, timer);
    }

    function releasePresenceSubscription(code, playerNum, root) {
        const key = code + ':' + playerNum;
        const subscription = presenceSubscriptions.get(key);
        if (subscription) {
            subscription.connectedRef.off('value', subscription.onConnection);
            presenceSubscriptions.delete(key);
        }
        clearPresenceTimer(key, root);
    }

    function registerPresence(db, code, playerNum, root) {
        const auth = root.firebase && typeof root.firebase.auth === 'function' ? root.firebase.auth() : null;
        const uid = auth && auth.currentUser && auth.currentUser.uid;
        if (!uid || (playerNum !== 1 && playerNum !== 2)) return;
        const key = code + ':' + playerNum;
        if (presenceSubscriptions.has(key)) return;

        const presenceRef = db.ref('rooms/' + code + '/presence/player' + playerNum);
        const connectedRef = db.ref('.info/connected');
        const onConnection = snapshot => {
            if (!snapshot || snapshot.val() !== true) return;
            Promise.resolve(presenceRef.onDisconnect().remove())
                .then(() => presenceRef.set({ connected: true, updatedAt: Date.now() }))
                .catch(error => {
                    if (root.console && typeof root.console.warn === 'function') {
                        root.console.warn('[MIT’S] No se pudo registrar presencia:', error);
                    }
                });
        };
        connectedRef.on('value', onConnection);
        presenceSubscriptions.set(key, { connectedRef, onConnection });
        onConnection({ val: () => true });
    }

    function wrapDatabase(nativeDb, root) {
        const refListeners = new WeakMap();

        function wrapRef(path) {
            const originalPath = String(path || '');
            const actualPath = mapPath(originalPath);
            const nativeRef = nativeDb.ref(actualPath);
            const info = roomInfo(originalPath);
            const listeners = new Map();

            const wrapped = {
                get key() { return nativeRef.key; },
                get parent() { return nativeRef.parent; },
                get root() { return nativeRef.root; },
                child: childPath => wrapRef(originalPath + '/' + childPath),
                toString: () => nativeRef.toString(),
                set(value) {
                    if (info && info.isRoot) {
                        const auth = root.firebase && typeof root.firebase.auth === 'function' ? root.firebase.auth() : null;
                        const uid = auth && auth.currentUser && auth.currentUser.uid;
                        const normalized = normalizeRoomForWrite(value, uid, Date.now());
                        return nativeRef.set(normalized).then(async result => {
                            registerPresence(nativeDb, info.code, 1, root);
                            if (normalized.guestUid) registerPresence(nativeDb, info.code, 2, root);
                            const listingRef = nativeDb.ref('publicRooms/' + info.code);
                            if (normalized.isPublic === true && normalized.status === 'waiting') {
                                await listingRef.set(createPublicListing(normalized));
                            } else {
                                await listingRef.remove().catch(() => {});
                            }
                            return result;
                        });
                    }
                    if (info && info.relativePath === 'status' && value === 'in_battle') {
                        return nativeRef.set('building').then(() => nativeRef.set('battle')).then(async result => {
                            await nativeDb.ref('publicRooms/' + info.code).remove().catch(() => {});
                            return result;
                        });
                    }
                    if (info && info.relativePath === 'status') return nativeRef.set(toDatabaseStatus(value));
                    return nativeRef.set(value);
                },
                update(patch) {
                    if (!info || !info.isRoot) return nativeRef.update(patch);
                    const auth = root.firebase && typeof root.firebase.auth === 'function' ? root.firebase.auth() : null;
                    const uid = auth && auth.currentUser && auth.currentUser.uid;
                    const normalized = normalizeRoomPatchForWrite(patch, uid, Date.now());
                    return nativeRef.update(normalized).then(async result => {
                        if (patch && patch.guestId) {
                            registerPresence(nativeDb, info.code, 2, root);
                            await nativeDb.ref('publicRooms/' + info.code).remove().catch(() => {});
                        } else if (patch && patch.guestId === null) {
                            const latestSnapshot = await nativeRef.get();
                            const latestRoom = latestSnapshot.val();
                            if (latestRoom && latestRoom.isPublic === true && latestRoom.status === 'waiting') {
                                await nativeDb.ref('publicRooms/' + info.code).set(createPublicListing(latestRoom)).catch(() => {});
                            }
                        }
                        return result;
                    });
                },
                get() {
                    return nativeRef.get().then(snapshot => makeSnapshot(snapshot, originalPath));
                },
                once(eventName, success, failure) {
                    return nativeRef.once(eventName).then(snapshot => {
                        const bridged = makeSnapshot(snapshot, originalPath);
                        if (typeof success === 'function') success(bridged);
                        return bridged;
                    }).catch(error => {
                        if (typeof failure === 'function') failure(error);
                        throw error;
                    });
                },
                on(eventName, callback, cancelCallback, context) {
                    const wrappedCallback = snapshot => {
                        const bridged = makeSnapshot(snapshot, originalPath);
                        if (info && info.isRoot && bridged.exists()) {
                            const auth = root.firebase && typeof root.firebase.auth === 'function' ? root.firebase.auth() : null;
                            const uid = auth && auth.currentUser && auth.currentUser.uid;
                            monitorOpponentPresence(nativeDb, info.code, snapshot.val(), uid, root);
                        }
                        callback.call(context || null, bridged);
                    };
                    listeners.set(callback, { eventName, wrappedCallback });
                    nativeRef.on(eventName, wrappedCallback, cancelCallback, context);
                    return callback;
                },
                off(eventName, callback) {
                    if (callback) {
                        const listener = listeners.get(callback);
                        if (listener) {
                            nativeRef.off(eventName || listener.eventName, listener.wrappedCallback);
                            listeners.delete(callback);
                        } else {
                            nativeRef.off(eventName, callback);
                        }
                        return;
                    }
                    for (const [originalCallback, listener] of listeners.entries()) {
                        if (!eventName || eventName === listener.eventName) {
                            nativeRef.off(listener.eventName, listener.wrappedCallback);
                            listeners.delete(originalCallback);
                        }
                    }
                    if (!eventName && listeners.size === 0) nativeRef.off();
                },
                remove() {
                    if (!info || !info.isRoot) return nativeRef.remove();
                    const auth = root.firebase && typeof root.firebase.auth === 'function' ? root.firebase.auth() : null;
                    const uid = auth && auth.currentUser && auth.currentUser.uid;
                    if (!uid) return Promise.reject(new Error('Se requiere una sesión autenticada para salir de la sala.'));
                    return nativeRef.get().then(async snapshot => {
                        const room = snapshot.val();
                        if (!room) return;
                        const playerNum = room.hostUid === uid ? 1 : (room.guestUid === uid ? 2 : null);
                        if (!playerNum) throw new Error('El usuario no pertenece a esta sala.');

                        // Una salida deliberada primero elimina la propia presencia;
                        // después el módulo de ciclo de salas determina el estado terminal permitido.
                        await nativeRef.update({ ['presence/player' + playerNum]: null });
                        const latestSnapshot = await nativeRef.get();
                        const latestRoom = latestSnapshot.val();
                        const lifecycle = root.MITSOnlineRoomLifecycle;
                        const patch = lifecycle && typeof lifecycle.explicitExitPatch === 'function'
                            ? lifecycle.explicitExitPatch(latestRoom, uid)
                            : null;

                        if (patch) {
                            await nativeRef.update(patch);
                            if (patch.guestUid === null && latestRoom.isPublic === true && latestRoom.status === 'waiting') {
                                await nativeDb.ref('publicRooms/' + info.code).set(createPublicListing({
                                    ...latestRoom, guestUid: null, guestId: null
                                })).catch(() => {});
                            } else {
                                await nativeDb.ref('publicRooms/' + info.code).remove().catch(() => {});
                            }
                            releasePresenceSubscription(info.code, playerNum, root);
                            return;
                        }
                        if (latestRoom && latestRoom.status === 'waiting' && playerNum === 2) {
                            await nativeRef.update({
                                guestUid: null,
                                guestId: null,
                                guestName: null,
                                guestReady: false,
                                'presence/player2': null
                            });
                            if (latestRoom.isPublic === true) {
                                await nativeDb.ref('publicRooms/' + info.code).set(createPublicListing({
                                    ...latestRoom, guestUid: null, guestId: null
                                })).catch(() => {});
                            }
                            releasePresenceSubscription(info.code, playerNum, root);
                        }
                    });
                }
            };
            return wrapped;
        }

        return {
            ref: path => wrapRef(path),
            goOffline: (...args) => nativeDb.goOffline(...args),
            goOnline: (...args) => nativeDb.goOnline(...args),
            app: nativeDb.app,
            type: nativeDb.type
        };
    }

    function install(root) {
        if (!root || root.__MITS_REFERENCE_BRIDGE_INSTALLED) return;
        root.__MITS_REFERENCE_BRIDGE_INSTALLED = true;

        const rules = root.MITSGameRules;
        if (rules) {
            root.MITGameRules = Object.assign({}, rules, {
                validateState(state) {
                    if (!state || typeof state !== 'object') return state;
                    const safeState = clone(state);
                    ['p1Team', 'p2Team'].forEach(teamKey => {
                        (safeState[teamKey] || []).forEach(unit => {
                            if (!unit || typeof unit !== 'object') return;
                            const maxHp = Number.isFinite(Number(unit.maxHp)) ? Math.max(0, Math.min(40, Number(unit.maxHp))) : 40;
                            const hp = Number.isFinite(Number(unit.hp)) ? Number(unit.hp) : 0;
                            unit.maxHp = maxHp;
                            unit.hp = Math.max(0, Math.min(maxHp, hp));
                        });
                    });
                    return safeState;
                }
            });
            root.GameRules = root.MITGameRules;
        }

        const lifecycle = root.MITSOnlineRoomLifecycle;
        if (lifecycle) {
            root.OnlineRoomLifecycle = Object.assign({}, lifecycle, {
                onRoomCreated(room) {
                    const normalized = normalizeRoomForUI(room);
                    return normalized && normalized.status === 'waiting';
                },
                onPlayerJoined(room) {
                    const normalized = normalizeRoomForUI(room);
                    return !!(normalized && normalized.guestId);
                },
                onBattleStart(room) {
                    const normalized = normalizeRoomForUI(room);
                    return !!(normalized && normalized.status === 'in_battle');
                },
                onRoomLeave(room) {
                    const normalized = clone(room || {});
                    normalized.hostUid = normalized.hostUid || normalized.hostId;
                    normalized.guestUid = normalized.guestUid || normalized.guestId;
                    normalized.status = toDatabaseStatus(normalized.status);
                    const auth = root.firebase && typeof root.firebase.auth === 'function' ? root.firebase.auth() : null;
                    const uid = auth && auth.currentUser && auth.currentUser.uid;
                    return uid ? lifecycle.explicitExitPatch(normalized, uid) : null;
                }
            });
        }

        const procedural = root.MITSProcedural;
        if (procedural && procedural.MitRenderer) {
            root.MitProceduralRenderer = {
                drawMit(payload) {
                    if (!payload || !payload.ctx) return false;
                    const aliases = {
                        Agil1: 'evasivo', Agil2: 'movil', Normal1: 'tecnico', Normal2: 'versatil',
                        Resistente1: 'berserker', Resistente2: 'muralla', Dano1: 'destructor', Dano2: 'duelista'
                    };
                    const mitId = aliases[payload.mitId] || payload.mitId;
                    procedural.MitRenderer.drawMit(
                        payload.ctx, mitId, payload.x, payload.y, payload.radius,
                        payload.time, payload.animState, payload.facing, payload.extra || {}
                    );
                    return true;
                }
            };
        }

        if (root.firebase && typeof root.firebase.database === 'function' && !root.firebase.database.__mitsBridge) {
            const originalDatabase = root.firebase.database;
            const wrappedDatabase = function () {
                return wrapDatabase(originalDatabase.apply(this, arguments), root);
            };
            Object.keys(originalDatabase).forEach(key => { wrappedDatabase[key] = originalDatabase[key]; });
            wrappedDatabase.__mitsBridge = true;
            root.firebase.database = wrappedDatabase;
        }
    }

    return Object.freeze({
        ROOM_TTL_MS,
        PRESENCE_GRACE_MS,
        install,
        mapPath,
        roomInfo,
        toDatabaseStatus,
        toLegacyStatus,
        normalizeRoomForWrite,
        normalizeRoomPatchForWrite,
        normalizeRoomForUI,
        createPublicListing
    });
}));
