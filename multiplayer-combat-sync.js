(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.MITSCombatSync = api;
}(typeof window !== 'undefined' ? window : null, function () {
    'use strict';

    const VERSION = 1;
    const MAX_TEAM_SIZE = 3;
    const UNIT_FIELDS = Object.freeze([
        'id', 'name', 'role', 'maxHp', 'hp', 'atk', 'def',
        'primaryColor', 'secondaryColor', 'ultraCharges', 'shadowInvuln',
        'shadowBuffAttacks', 'shadowCooldown', 'techAtkStacks', 'techDefStacks',
        'versatileSwapped', 'berserkPhase2', 'murallaArmor', 'murallaNoHitTurns',
        'destructorBonus', 'duelistCounterCount', 'duelistCooldown',
        'skipNextAttack', 'specialUnlocked', 'specialUsedCount', 'animState'
    ]);

    function isObject(value) {
        return !!value && typeof value === 'object' && !Array.isArray(value);
    }

    function safeNumber(value, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER) {
        const number = Number(value);
        return Number.isSafeInteger(number) ? Math.max(min, Math.min(max, number)) : fallback;
    }

    function getBattleSetup(room, uid) {
        if (!isObject(room) || typeof uid !== 'string' || !uid) return null;
        const hostUid = room.hostUid || room.hostId || null;
        const guestUid = room.guestUid || room.guestId || null;
        const isHost = hostUid === uid;
        const isGuest = guestUid === uid;
        if (!isHost && !isGuest) return null;

        const teamSize = room.teamSize === 3 ? 3 : 1;
        const reserves = isHost
            ? { own: ['tecnico', 'muralla'], rival: ['duelista', 'destructor'] }
            : { own: ['duelista', 'destructor'], rival: ['tecnico', 'muralla'] };

        // Practice rooms put the local human on side 1 regardless of the synthetic room seat.
        if (room.isBotOpponent === true) {
            const humanMit = isHost ? room.hostMit : room.guestMit;
            const botMit = isHost ? room.guestMit : room.hostMit;
            const humanName = isHost ? room.hostName : room.guestName;
            const botName = isHost ? room.guestName : room.hostName;
            return {
                mode: 'ai',
                localPlayerNumber: 1,
                p1TeamIds: [humanMit || 'evasivo', ...(teamSize === 3 ? ['tecnico', 'muralla'] : [])],
                p2TeamIds: [botMit || 'berserker', ...(teamSize === 3 ? ['duelista', 'destructor'] : [])],
                p1Name: humanName || 'Jugador',
                p2Name: botName || 'Centinela_IA',
                teamSize
            };
        }

        return {
            mode: 'online',
            localPlayerNumber: isHost ? 1 : 2,
            p1TeamIds: [room.hostMit || 'evasivo', ...(teamSize === 3 ? ['tecnico', 'muralla'] : [])],
            p2TeamIds: [room.guestMit || 'berserker', ...(teamSize === 3 ? ['duelista', 'destructor'] : [])],
            p1Name: room.hostName || 'Anfitrión',
            p2Name: room.guestName || 'Retador',
            teamSize
        };
    }

    function sanitizeUnit(unit) {
        if (!isObject(unit) || typeof unit.id !== 'string' || !unit.id) return null;
        const result = {};
        UNIT_FIELDS.forEach(field => {
            const value = unit[field];
            if (value === undefined) return;
            if (typeof value === 'string' || typeof value === 'boolean') {
                result[field] = value;
            } else if (typeof value === 'number' && Number.isFinite(value)) {
                result[field] = value;
            }
        });
        const maxHp = safeNumber(result.maxHp, 1, 1, 1000);
        result.maxHp = maxHp;
        result.hp = safeNumber(result.hp, 0, 0, maxHp);
        result.atk = safeNumber(result.atk, 0, 0, 1000);
        result.def = safeNumber(result.def, 0, 0, 1000);
        return result;
    }

    function sanitizeStats(stats) {
        const source = isObject(stats) ? stats : {};
        return {
            p1DamageDealt: safeNumber(source.p1DamageDealt),
            p2DamageDealt: safeNumber(source.p2DamageDealt),
            p1Dodges: safeNumber(source.p1Dodges),
            p2Dodges: safeNumber(source.p2Dodges)
        };
    }

    function createBattleSnapshot(state, revision) {
        if (!isObject(state) || !Array.isArray(state.p1Team) || !Array.isArray(state.p2Team)) {
            throw new TypeError('El estado de combate no tiene dos equipos válidos.');
        }
        const p1Team = state.p1Team.map(sanitizeUnit);
        const p2Team = state.p2Team.map(sanitizeUnit);
        if (!p1Team.length || !p2Team.length || p1Team.some(unit => !unit) || p2Team.some(unit => !unit)) {
            throw new TypeError('El combate contiene un MIT inválido.');
        }

        return {
            version: VERSION,
            revision: safeNumber(revision, 1, 1),
            mode: 'online',
            turnNumber: safeNumber(state.turnNumber, 1, 1),
            activePlayer: state.activePlayer === 2 ? 2 : 1,
            phase: ['ready', 'minigame', 'rolling', 'ended'].includes(state.phase) ? state.phase : 'ready',
            p1Name: typeof state.p1Name === 'string' ? state.p1Name : 'Anfitrión',
            p2Name: typeof state.p2Name === 'string' ? state.p2Name : 'Retador',
            p1Team,
            p2Team,
            p1ActiveIdx: safeNumber(state.p1ActiveIdx, 0, 0, p1Team.length - 1),
            p2ActiveIdx: safeNumber(state.p2ActiveIdx, 0, 0, p2Team.length - 1),
            lastRoll: isObject(state.lastRoll) ? state.lastRoll : null,
            logs: Array.isArray(state.logs)
                ? state.logs.slice(0, 35).filter(isObject).map(entry => ({
                    id: safeNumber(entry.id, 0),
                    text: typeof entry.text === 'string' ? entry.text.slice(0, 500) : '',
                    type: typeof entry.type === 'string' ? entry.type : 'normal',
                    turn: safeNumber(entry.turn, 1, 1)
                }))
                : [],
            stats: sanitizeStats(state.stats),
            winner: state.winner === 1 || state.winner === 2 ? state.winner : null
        };
    }

    function normalizeBattleSnapshot(snapshot) {
        if (!isObject(snapshot) || snapshot.version !== VERSION ||
            !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 1 ||
            !Array.isArray(snapshot.p1Team) || !Array.isArray(snapshot.p2Team) ||
            !snapshot.p1Team.length || !snapshot.p2Team.length ||
            snapshot.p1Team.length > MAX_TEAM_SIZE || snapshot.p2Team.length > MAX_TEAM_SIZE) {
            return null;
        }

        const p1Team = snapshot.p1Team.map(sanitizeUnit);
        const p2Team = snapshot.p2Team.map(sanitizeUnit);
        if (p1Team.some(unit => !unit) || p2Team.some(unit => !unit)) return null;
        if ((snapshot.activePlayer !== 1 && snapshot.activePlayer !== 2) ||
            !['ready', 'minigame', 'rolling', 'ended'].includes(snapshot.phase)) return null;
        const p1ActiveIdx = safeNumber(snapshot.p1ActiveIdx, -1);
        const p2ActiveIdx = safeNumber(snapshot.p2ActiveIdx, -1);
        if (p1ActiveIdx < 0 || p2ActiveIdx < 0 ||
            p1ActiveIdx >= p1Team.length || p2ActiveIdx >= p2Team.length) return null;

        return {
            version: VERSION,
            revision: snapshot.revision,
            mode: 'online',
            turnNumber: safeNumber(snapshot.turnNumber, 1, 1),
            activePlayer: snapshot.activePlayer === 1 || snapshot.activePlayer === 2 ? snapshot.activePlayer : null,
            phase: ['ready', 'minigame', 'rolling', 'ended'].includes(snapshot.phase) ? snapshot.phase : null,
            p1Name: typeof snapshot.p1Name === 'string' ? snapshot.p1Name : 'Anfitrión',
            p2Name: typeof snapshot.p2Name === 'string' ? snapshot.p2Name : 'Retador',
            p1Team,
            p2Team,
            p1ActiveIdx,
            p2ActiveIdx,
            lastRoll: isObject(snapshot.lastRoll) ? snapshot.lastRoll : null,
            logs: Array.isArray(snapshot.logs)
                ? snapshot.logs.slice(0, 35).filter(isObject).map(entry => ({
                    id: safeNumber(entry.id),
                    text: typeof entry.text === 'string' ? entry.text.slice(0, 500) : '',
                    type: typeof entry.type === 'string' ? entry.type : 'normal',
                    turn: safeNumber(entry.turn, 1, 1)
                }))
                : [],
            stats: sanitizeStats(snapshot.stats),
            winner: snapshot.winner === 1 || snapshot.winner === 2 ? snapshot.winner : null
        };
    }

    function isNewerSnapshot(snapshot, currentRevision) {
        const normalized = normalizeBattleSnapshot(snapshot);
        return !!normalized && normalized.revision > safeNumber(currentRevision);
    }

    return Object.freeze({
        VERSION,
        getBattleSetup,
        createBattleSnapshot,
        normalizeBattleSnapshot,
        isNewerSnapshot
    });
}));
