/**
 * Centralized Five-Level Management System for "Obelisk: Sands of Time"
 *
 * Strictly manages EXACTLY FIVE levels:
 *   1. The Forgotten Courtyard (Easy)
 *   2. The Spinning Chambers   (Medium)
 *   3. The Shattered Path      (Medium-Hard)
 *   4. The Eroding Winds       (Hard)
 *   5. The Last Obelisk        (Very Hard)
 *
 * Implements initialization, loading, resetting, unlocking, completion evaluation,
 * smooth transitions, and checkpoint persistence across one shared engine.
 */
class LevelManager {
    static TOTAL_LEVELS = 5;
    static STORAGE_KEY = "obelisk_sands_of_time_progress_v1";

    constructor() {
        this.levels = LevelManager.createBlueprints();
        if (this.levels.length !== LevelManager.TOTAL_LEVELS) {
            throw new Error(`Expected exactly ${LevelManager.TOTAL_LEVELS} levels, found ${this.levels.length}`);
        }

        this.currentIndex = 0;
        this.unlockedCount = 1;
        this.completedIndices = new Set();
        this.bestScores = new Array(LevelManager.TOTAL_LEVELS).fill(0);
        this.lastCompletionStats = null;
        this.activeCheckpoint = null;

        this.transition = {
            active: false,
            phase: "idle",
            progress: 0,
            duration: 0.45,
            targetIndex: 0,
            onComplete: null
        };

        this.init();
    }

    init() {
        this.currentIndex = 0;
        this.unlockedCount = 1;
        this.completedIndices.clear();
        this.bestScores = new Array(LevelManager.TOTAL_LEVELS).fill(0);
        this.lastCompletionStats = null;
        this.activeCheckpoint = null;
        this._restoreProgress();
    }

    getTotalScore() {
        return this.bestScores.reduce((sum, val) => sum + (val || 0), 0);
    }

    addScore(level, points, x = null, y = null, label = null) {
        if (!level || !points) return 0;
        level.score = (level.score || 0) + points;
        if (x !== null && y !== null && Array.isArray(level.floatingScores)) {
            level.floatingScores.push({
                x,
                y,
                text: label || `+${points}`,
                life: 0.95,
                maxLife: 0.95
            });
        }
        return level.score;
    }

    get count() {
        return LevelManager.TOTAL_LEVELS;
    }

    get currentBlueprint() {
        return this.levels[this.currentIndex];
    }

    isUnlocked(index) {
        return index >= 0 && index < this.count && index < this.unlockedCount;
    }

    isCompleted(index) {
        return this.completedIndices.has(index);
    }

    unlockLevel(index) {
        if (index < 0 || index >= this.count) return;
        if (index + 1 > this.unlockedCount) {
            this.unlockedCount = index + 1;
            this._saveProgress();
        }
    }

    getLevelSummaries() {
        return this.levels.map((bp, index) => ({
            index,
            roman: bp.roman,
            name: bp.name,
            difficulty: bp.difficulty,
            unlocked: this.isUnlocked(index),
            completed: this.isCompleted(index),
            current: index === this.currentIndex
        }));
    }

    activateCheckpoint(checkpoint, level) {
        if (!checkpoint) return;
        const obelisks = level.obelisks && level.obelisks.length ? level.obelisks : [level.obelisk];
        this.activeCheckpoint = {
            levelIndex: level.index,
            id: checkpoint.id,
            x: checkpoint.x,
            y: checkpoint.y - 2,
            score: level.score || 0,
            elapsedTime: level.elapsedTime || 0,
            deaths: level.deaths || 0,
            collectedShardIndices: level.shards
                .map((s, idx) => (s.collected ? idx : -1))
                .filter((idx) => idx >= 0),
            collectedRelicIndices: (level.relics || [])
                .map((r, idx) => (r.collected ? idx : -1))
                .filter((idx) => idx >= 0),
            activatedLevers: level.levers.map((l) => Boolean(l.active)),
            latchedPlates: level.pressurePlates.map((p) => Boolean(p.latch && p.active)),
            awakenedObeliskIndices: obelisks
                .map((o, idx) => (o.awakened ? idx : -1))
                .filter((idx) => idx >= 0),
            awardedEvents: Array.from(level.awardedEvents || [])
        };
    }

    clearCheckpoint() {
        this.activeCheckpoint = null;
    }

    hasActiveCheckpoint() {
        return Boolean(this.activeCheckpoint && this.activeCheckpoint.levelIndex === this.currentIndex);
    }

    loadLevel(index, options = {}) {
        const safeIndex = Math.max(0, Math.min(this.count - 1, index));
        if (options.unlockIfNeeded) {
            this.unlockLevel(safeIndex);
        }
        if (!options.preserveCheckpoint) {
            this.clearCheckpoint();
        }
        this.currentIndex = safeIndex;

        const bp = this.levels[safeIndex];
        const E = window.GameEntities;
        const P = window.PlatformSystem;

        const spawnPos = this.hasActiveCheckpoint()
            ? { x: this.activeCheckpoint.x, y: this.activeCheckpoint.y }
            : { x: bp.spawn.x, y: bp.spawn.y };

        const level = {
            index: safeIndex,
            roman: bp.roman,
            name: bp.name,
            difficulty: bp.difficulty,
            hint: bp.hint,
            palette: bp.palette,
            movement: bp.movement || { preset: "standard" },
            completionCondition: {
                type: "awaken_obelisk_and_exit",
                description: `Gather all ${bp.shards.length} Time Shards to awaken the Obelisk, then enter the Exit Archway.`,
                requiredShards: bp.shards.length
            },
            player: new E.Player(spawnPos.x, spawnPos.y, bp.movement || { preset: "standard" }),
            platforms: bp.platforms.map((p) => new P.Platform(p)),
            unstablePlatforms: (bp.unstablePlatforms || []).map((u) => new P.UnstablePlatform(u)),
            movingPlatforms: (bp.movingPlatforms || []).map((m) => new P.MovingPlatform(m)),
            chronosBridges: (bp.chronosBridges || []).map((c) => new E.ChronosBridge(c)),
            sandGates: (bp.sandGates || []).map((g) => new E.SandGate(g)),
            pressurePlates: (bp.pressurePlates || []).map((p) => new E.PressurePlate(p)),
            levers: (bp.levers || []).map((l) => new E.Lever(l)),
            gearLocks: (bp.gearLocks || []).map((gl) => new E.GearLockPedestal(gl)),
            stoneBlocks: (bp.stoneBlocks || []).map((b) => new E.StoneBlock(b)),
            shards: bp.shards.map((s) => new E.TimeShard(s)),
            relics: (bp.relics || []).map((r) => (E.SunRelic ? new E.SunRelic(r) : null)).filter(Boolean),
            objectives: bp.objectives ? bp.objectives.map((o) => ({ ...o })) : null,
            hazards: (bp.hazards || []).map((h) => new E.Hazard(h)),
            windVents: (bp.windVents || []).map((v) => (E.WindVent ? new E.WindVent(v) : null)).filter(Boolean),
            enemies: (bp.enemies || []).map((e) => (E.SandSentinel ? new E.SandSentinel(e) : null)).filter(Boolean),
            gears: (bp.gears || []).map((g) => new window.RotatingGear(g)),
            checkpoints: (bp.checkpoints || []).map((cp) => new E.Checkpoint(cp)),
            wind: window.DynamicWindSystem ? new window.DynamicWindSystem(bp.wind || {}) : null,
            tutorials: bp.tutorials || null,
            pillars: bp.pillars || [],
            environment: bp.environment || {},
            obelisks: (Array.isArray(bp.obelisks) && bp.obelisks.length > 0 ? bp.obelisks : [bp.obelisk]).map((o) => new E.Obelisk(o)),
            exitPortal: new E.ExitPortal(bp.exit),
            score: 0,
            elapsedTime: 0,
            deaths: 0,
            floatingScores: [],
            awardedEvents: new Set()
        };
        level.obelisk = level.obelisks[0];

        // Restore checkpoint progress if respawning at a checkpoint
        if (this.hasActiveCheckpoint()) {
            const cp = this.activeCheckpoint;
            cp.deaths = (cp.deaths || 0) + 1;
            level.score = cp.score || 0;
            level.elapsedTime = cp.elapsedTime || 0;
            level.deaths = cp.deaths;
            level.awardedEvents = new Set(cp.awardedEvents || []);
            for (const shardIdx of cp.collectedShardIndices) {
                if (level.shards[shardIdx]) {
                    level.shards[shardIdx].collected = true;
                }
            }
            for (const relicIdx of cp.collectedRelicIndices || []) {
                if (level.relics[relicIdx]) {
                    level.relics[relicIdx].collected = true;
                }
            }
            cp.activatedLevers.forEach((isActive, idx) => {
                if (level.levers[idx]) level.levers[idx].active = isActive;
            });
            cp.latchedPlates.forEach((isLatched, idx) => {
                if (level.pressurePlates[idx] && isLatched) level.pressurePlates[idx].active = true;
            });
            for (const obIdx of cp.awakenedObeliskIndices || []) {
                const ob = level.obelisks[obIdx];
                if (ob) {
                    ob.awakened = true;
                    ob.discovered = true;
                    ob.revealAnim = 1;
                    ob.charge = 1;
                }
            }
            for (const c of level.checkpoints) {
                if (c.id === cp.id) c.activated = true;
            }
        }

        return level;
    }

    resetLevel({ useCheckpoint = false } = {}) {
        if (!useCheckpoint) {
            this.clearCheckpoint();
        }
        return this.loadLevel(this.currentIndex, { preserveCheckpoint: useCheckpoint });
    }

    evaluateCompletion(level, collectedCount) {
        const allShardsCollected = collectedCount >= level.completionCondition.requiredShards;
        const obelisks = level.obelisks && level.obelisks.length ? level.obelisks : [level.obelisk];
        const obeliskAwakened = obelisks.every((o) => o.awakened);
        const exited = level.exitPortal.checkEntered(level.player);
        return { allShardsCollected, obeliskAwakened, exited };
    }

    completeCurrentLevel(level = null) {
        this.completedIndices.add(this.currentIndex);
        let levelScore = 0;
        let timeBonus = 0;
        let cleanBonus = 0;
        if (level) {
            const clearBase = 500;
            timeBonus = Math.max(0, Math.round((120 - (level.elapsedTime || 0)) * 4));
            cleanBonus = (level.deaths || 0) === 0 ? 200 : 0;
            level.score = (level.score || 0) + clearBase + timeBonus + cleanBonus;
            levelScore = level.score;
        } else {
            levelScore = 500;
        }
        const prevBest = this.bestScores[this.currentIndex] || 0;
        const bestScore = Math.max(prevBest, levelScore);
        this.bestScores[this.currentIndex] = bestScore;
        this.lastCompletionStats = {
            levelIndex: this.currentIndex,
            levelScore,
            bestScore,
            timeBonus,
            cleanBonus,
            totalScore: this.getTotalScore()
        };

        this.clearCheckpoint();
        const nextIndex = this.currentIndex + 1;
        const hasNext = nextIndex < this.count;
        if (hasNext) {
            this.unlockLevel(nextIndex);
        }
        this._saveProgress();
        return { hasNext, nextIndex, stats: this.lastCompletionStats };
    }

    beginTransition(targetIndex, onSwap, onComplete = null) {
        this.transition.active = true;
        this.transition.phase = "out";
        this.transition.progress = 0;
        this.transition.duration = 0.45;
        this.transition.targetIndex = Math.max(0, Math.min(this.count - 1, targetIndex));
        this.transition.onSwap = onSwap;
        this.transition.onComplete = onComplete;
    }

    updateTransition(dt) {
        if (!this.transition.active) return;
        const t = this.transition;
        t.progress += dt / t.duration;

        if (t.phase === "out" && t.progress >= 1) {
            t.phase = "in";
            t.progress = 0;
            if (typeof t.onSwap === "function") {
                t.onSwap(t.targetIndex);
            }
        } else if (t.phase === "in" && t.progress >= 1) {
            t.active = false;
            t.phase = "idle";
            t.progress = 0;
            const done = t.onComplete;
            t.onSwap = null;
            t.onComplete = null;
            if (typeof done === "function") {
                done();
            }
        }
    }

    beginFadeIn(duration = 0.28) {
        this.transition.active = true;
        this.transition.phase = "in";
        this.transition.progress = 0;
        this.transition.duration = duration;
        this.transition.onSwap = null;
        this.transition.onComplete = null;
    }

    getTransitionAlpha() {
        if (!this.transition.active) return 0;
        const p = Math.max(0, Math.min(1, this.transition.progress));
        const eased = p * p * (3 - 2 * p);
        return this.transition.phase === "out" ? eased : 1 - eased;
    }

    _saveProgress() {
        try {
            window.localStorage.setItem(
                LevelManager.STORAGE_KEY,
                JSON.stringify({
                    unlockedCount: this.unlockedCount,
                    completed: Array.from(this.completedIndices),
                    bestScores: this.bestScores
                })
            );
        } catch (_) {
            // Ignore storage restrictions
        }
    }

    _restoreProgress() {
        try {
            const raw = window.localStorage.getItem(LevelManager.STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (Number.isInteger(parsed.unlockedCount)) {
                this.unlockedCount = Math.max(1, Math.min(this.count, parsed.unlockedCount));
            }
            if (Array.isArray(parsed.completed)) {
                for (const idx of parsed.completed) {
                    if (Number.isInteger(idx) && idx >= 0 && idx < this.count) {
                        this.completedIndices.add(idx);
                    }
                }
            }
            if (Array.isArray(parsed.bestScores)) {
                for (let i = 0; i < this.count; i++) {
                    const val = parsed.bestScores[i];
                    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
                        this.bestScores[i] = Math.round(val);
                    }
                }
            }
        } catch (_) {
            // Ignore storage restrictions
        }
    }

    static createBlueprints() {
        return [
            // LEVEL 1: THE FORGOTTEN COURTYARD – EASY
            {
                roman: "I",
                name: "The Forgotten Courtyard",
                difficulty: "Easy",
                hint: "Use A/D to move, Space/W to jump, and press E at the pedestal to freeze the gear.",
                movement: { preset: "standard" },
                palette: { skyTop: "#3a2216", skyMid: "#8c4e28", skyLow: "#dfb06c", beamColor: "rgba(255, 224, 155, 0.14)" },
                spawn: { x: 48, y: 446 },
                obelisk: { x: 760, y: 270 },
                exit: { x: 874, y: 300 },
                checkpoints: [
                    { id: "l1_cp1", x: 320, y: 322 }
                ],
                platforms: [
                    { x: 0, y: 492, w: 430, h: 48, style: "floor", kind: "permanent" },
                    { x: 170, y: 430, w: 110, h: 20, oneWay: true, kind: "elevated" },
                    { x: 295, y: 366, w: 150, h: 20, oneWay: false, kind: "elevated" },
                    { x: 660, y: 374, w: 300, h: 166, style: "floor", kind: "permanent" }
                ],
                movingPlatforms: [
                    {
                        x: 484,
                        y: 282,
                        w: 126,
                        h: 18,
                        endX: 484,
                        endY: 454,
                        speed: 148,
                        chronosFreeze: true,
                        freezeToChannel: "freezeGear1",
                        frozenX: 484,
                        frozenY: 368,
                        kind: "gear_controlled"
                    }
                ],
                gearLocks: [
                    { x: 404, y: 328, channel: "freezeGear1", duration: 5.5 }
                ],
                shards: [
                    { x: 214, y: 386 },
                    { x: 546, y: 310 },
                    { x: 746, y: 326 }
                ],
                hazards: [
                    { x: 430, y: 514, w: 230, h: 26, kind: "sandpit" }
                ],
                gears: [
                    { x: 546, y: 396, radius: 58, direction: "cw", speed: 1.45, freezeChannel: "freezeGear1", chronosFreeze: true, freezeDuration: 5.5 }
                ],
                pillars: [
                    { x: 26, y: 175, h: 317 },
                    { x: 916, y: 120, h: 254 }
                ],
                tutorials: [
                    { when: "move", text: "Tutorial: Use  A / D  or  ← / →  to move across the courtyard" },
                    { when: "jump", text: "Tutorial: Press  W  or  SPACE  to jump onto the stone platforms" },
                    { when: "freeze", text: "Tutorial: Stand by the pedestal and press  E  to temporarily freeze the gear" },
                    { when: "cross", text: "Gear frozen! Cross the safe boarding gap before time resumes" },
                    { when: "obelisk", text: "Collect the final Time Shard to awaken the Ancient Obelisk" },
                    { when: "exit", text: "Obelisk activated! Enter the glowing Exit Archway to unlock Level 2" }
                ],
                environment: {
                    sun: { x: 680, y: 120, r: 46 },
                    beamOffsets: [140, 410, 680],
                    mountainRanges: [
                        {
                            minY: 215,
                            topColor: "#9a5f38",
                            midColor: "#754325",
                            baseColor: "#4f2a15",
                            ridgeHighlight: "rgba(255, 224, 165, 0.25)",
                            points: [[0, 310], [140, 255], [280, 290], [430, 228], [610, 280], [770, 236], [960, 285]]
                        },
                        {
                            minY: 285,
                            topColor: "#794524",
                            midColor: "#572f17",
                            baseColor: "#361b0c",
                            ridgeHighlight: "rgba(247, 198, 124, 0.22)",
                            points: [[0, 362], [180, 324], [340, 372], [520, 308], [710, 356], [860, 320], [960, 350]]
                        }
                    ],
                    templeWalls: [
                        { x: 668, y: 174, w: 266, h: 200, archCount: 2, topColor: "#8f5931", bottomColor: "#4c2a14" },
                        { x: 46, y: 245, w: 185, h: 247, archCount: 1, topColor: "#87522c", bottomColor: "#472713" }
                    ],
                    monoliths: [
                        { x: 256, y: 210, w: 62, h: 282, taper: 0.78, runeColor: "rgba(92, 232, 222, 0.35)" }
                    ],
                    staircases: [
                        { x: 95, y: 430, w: 78, h: 62, steps: 5, dir: "right" }
                    ],
                    brokenStructures: [
                        { x: 348, y: 470, w: 56, h: 22, angle: -0.04 },
                        { x: 682, y: 150, w: 56, h: 24, angle: 0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 546, y: 396, r: 74 },
                        { kind: "chain", x: 546, y: 210, h: 186 }
                    ],
                    inscriptions: [
                        { kind: "frieze", x: 702, y: 194, count: 6, glow: true },
                        { kind: "sundial", x: 138, y: 312, r: 34, glow: false }
                    ],
                    midPillars: [
                        { x: 230, y: 238, w: 28, h: 254, broken: true },
                        { x: 660, y: 170, w: 28, h: 204, broken: false }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 120, h: 20 },
                        { x: 295, y: 494, w: 118, h: 16 },
                        { x: 830, y: 376, w: 120, h: 14 }
                    ],
                    foregroundRocks: [
                        { x: 6, y: 470, w: 46, h: 24 },
                        { x: 382, y: 472, w: 38, h: 20 },
                        { x: 912, y: 352, w: 44, h: 24 }
                    ]
                }
            },

            // LEVEL 2: THE SPINNING CHAMBERS – MEDIUM
            {
                roman: "II",
                name: "The Spinning Chambers",
                difficulty: "Medium",
                hint: "Freeze each gear at the right timing, activate Mechanisms I & II in sequence, and open the final passage.",
                movement: { preset: "standard", airAcceleration: 1180 },
                palette: { skyTop: "#2f1b15", skyMid: "#784225", skyLow: "#d29a57", beamColor: "rgba(255, 206, 130, 0.13)" },
                spawn: { x: 42, y: 446 },
                obelisk: { x: 850, y: 292 },
                exit: { x: 910, y: 322 },
                checkpoints: [
                    { id: "l2_cp1", x: 506, y: 352 }
                ],
                platforms: [
                    { x: 0, y: 492, w: 220, h: 48, style: "floor", kind: "permanent" },
                    { x: 16, y: 434, w: 76, h: 18, oneWay: true, kind: "narrow" },
                    { x: 100, y: 396, w: 120, h: 20, oneWay: false, kind: "elevated" },
                    { x: 24, y: 306, w: 104, h: 18, oneWay: true, kind: "elevated" },
                    { x: 425, y: 396, w: 130, h: 144, style: "floor", kind: "permanent" },
                    { x: 730, y: 396, w: 230, h: 144, style: "floor", kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 292, y: 300, w: 66, h: 16, oneWay: true }
                ],
                movingPlatforms: [
                    {
                        x: 242,
                        y: 396,
                        w: 90,
                        h: 18,
                        endX: 318,
                        endY: 396,
                        speed: 165,
                        chronosFreeze: true,
                        freezeToChannel: "gear2A",
                        freezeInPlace: true,
                        kind: "gear_controlled"
                    },
                    {
                        x: 596,
                        y: 236,
                        w: 92,
                        h: 18,
                        endX: 596,
                        endY: 448,
                        speed: 205,
                        chronosFreeze: true,
                        freezeToChannel: "gear2B",
                        freezeInPlace: true,
                        kind: "gear_controlled"
                    }
                ],
                levers: [
                    { x: 446, y: 360, channel: "mech1", label: "I" },
                    { x: 752, y: 360, channel: "finalPassage2", requiresChannel: "mech1", label: "II" }
                ],
                sandGates: [
                    { x: 806, y: 186, w: 22, h: 210, channel: "finalPassage2", chronosLock: true }
                ],
                shards: [
                    { x: 152, y: 354 },
                    { x: 632, y: 336 },
                    { x: 830, y: 354 }
                ],
                hazards: [
                    { x: 220, y: 516, w: 205, h: 24, kind: "sandpit" },
                    { x: 555, y: 516, w: 175, h: 24, kind: "sandpit" }
                ],
                gears: [
                    { x: 322, y: 422, radius: 44, direction: "cw", speed: 1.55, chronosFreeze: true, interactive: true, interactRadius: 112, freezeChannel: "gear2A", freezeDuration: 4.5 },
                    { x: 642, y: 400, radius: 44, direction: "ccw", speed: 2.35, chronosFreeze: true, interactive: true, interactRadius: 74, freezeChannel: "gear2B", freezeDuration: 4.0 },
                    { x: 842, y: 212, radius: 42, direction: "cw", speed: 1.1, requiresChannel: "mech1", chronosFreeze: true },
                    { x: 898, y: 244, radius: 28, direction: "ccw", speed: 1.65, requiresChannel: "finalPassage2", chronosFreeze: true }
                ],
                pillars: [
                    { x: 10, y: 150, h: 342 },
                    { x: 932, y: 150, h: 246 }
                ],
                tutorials: [
                    { when: "gear1", text: "Gear Puzzle I: Press  E  near the first gear to freeze the stone bridge across the gap" },
                    { when: "cross1", text: "Bridge frozen! Cross to the central sanctuary" },
                    { when: "mech1", text: "Pull Mechanism I (E) first, then time  E  to freeze the faster second gear" },
                    { when: "gear2", text: "Freeze the faster second gear (E) when its stone bridge aligns with the ledges" },
                    { when: "mech2", text: "Pull Mechanism II (E) to unseal the Final Passage" },
                    { when: "obelisk", text: "Collect the final Time Shard to awaken the Obelisk" },
                    { when: "exit", text: "Obelisk awakened! Enter the Exit Archway to unlock Level 3" }
                ],
                environment: {
                    sun: { x: 480, y: 115, r: 42 },
                    beamOffsets: [185, 455, 745],
                    mountainRanges: [
                        {
                            minY: 205,
                            topColor: "#854c2c",
                            midColor: "#63361e",
                            baseColor: "#3e2011",
                            points: [[0, 285], [160, 232], [320, 278], [480, 210], [640, 265], [810, 224], [960, 272]]
                        },
                        {
                            minY: 285,
                            topColor: "#68391e",
                            midColor: "#482513",
                            baseColor: "#2a140a",
                            points: [[0, 345], [220, 310], [420, 358], [620, 305], [800, 348], [960, 322]]
                        }
                    ],
                    templeWalls: [
                        { x: 38, y: 195, w: 175, h: 297, archCount: 1, topColor: "#84502b", bottomColor: "#432412" },
                        { x: 734, y: 175, w: 204, h: 221, archCount: 2, topColor: "#7e4b28", bottomColor: "#3e2010" }
                    ],
                    monoliths: [
                        { x: 460, y: 185, w: 60, h: 211, taper: 0.8, runeColor: "rgba(247, 198, 114, 0.45)" }
                    ],
                    staircases: [
                        { x: 96, y: 432, w: 84, h: 60, steps: 5, dir: "right" }
                    ],
                    brokenStructures: [
                        { x: 162, y: 468, w: 50, h: 24, angle: 0.04 },
                        { x: 742, y: 150, w: 58, h: 25, angle: -0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 642, y: 400, r: 58 },
                        { kind: "chain", x: 642, y: 185, h: 215 },
                        { kind: "chain", x: 842, y: 175, h: 120 },
                        { kind: "conduit", x: 462, y: 382, w: 280, h: 14 }
                    ],
                    inscriptions: [
                        { kind: "frieze", x: 748, y: 192, count: 6, glow: true },
                        { kind: "sundial", x: 125, y: 242, r: 36, glow: true }
                    ],
                    midPillars: [
                        { x: 192, y: 225, w: 28, h: 267, broken: true },
                        { x: 730, y: 170, w: 28, h: 226, broken: false }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 96, h: 18 },
                        { x: 432, y: 398, w: 96, h: 12 },
                        { x: 840, y: 398, w: 115, h: 14 }
                    ],
                    foregroundRocks: [
                        { x: 4, y: 472, w: 42, h: 22 },
                        { x: 912, y: 374, w: 44, h: 24 }
                    ]
                }
            },

            // LEVEL 3: THE SHATTERED PATH – MODERATE
            {
                roman: "III",
                name: "The Shattered Path",
                difficulty: "Medium-Hard",
                hint: "Cross unstable slabs calmly, freeze both gears (E), evade the Sand Scarab, and awaken the Hidden Obelisk below.",
                tutorials: [
                    { when: "unstable", text: "Unstable sandstone slabs crack & collapse in 2.0s — step across cleanly onto the safe ledges!" },
                    { when: "checkpoint", text: "Checkpoint reached! Stand near Gear I and press E to lock the moving bridge ahead." },
                    { when: "gear1", text: "Press E near Gear I to freeze the bridge across the chasm." },
                    { when: "cross1", text: "Bridge locked! Grab Shard 2 and step onto the safe eastern ledge." },
                    { when: "hidden", text: "Drop to the sunken ruins, freeze (Shift/F) or hop over the Scarab, grab Shard 3, and unveil the Obelisk!" },
                    { when: "awaken", text: "Hidden Obelisk uncovered! Press E nearby to awaken it and open the Exit." },
                    { when: "gear2", text: "Climb the wide ledges and press E near Gear II to stabilize Lift II up to the Exit!" },
                    { when: "exit", text: "Obelisk awakened! Step onto the Exit Terrace and enter the glowing Archway." }
                ],
                movement: { preset: "agile" },
                palette: { skyTop: "#202330", skyMid: "#5b4232", skyLow: "#cb9c5e", beamColor: "rgba(130, 240, 232, 0.11)" },
                spawn: { x: 52, y: 408 },
                obelisk: { x: 882, y: 388, hidden: true, requireInteract: true, revealRadius: 170 },
                exit: { x: 900, y: 130 },
                checkpoints: [
                    { id: "l3_cp1", x: 492, y: 374 }
                ],
                platforms: [
                    { x: 0, y: 454, w: 165, h: 86, style: "floor", kind: "permanent" },
                    { x: 332, y: 418, w: 92, h: 18, oneWay: true, kind: "elevated" },
                    { x: 456, y: 418, w: 128, h: 122, style: "floor", kind: "permanent" },
                    { x: 766, y: 378, w: 98, h: 18, oneWay: true, kind: "elevated" },
                    { x: 680, y: 492, w: 280, h: 48, style: "floor", kind: "permanent" },
                    { x: 694, y: 432, w: 74, h: 16, oneWay: true, kind: "narrow" },
                    { x: 750, y: 262, w: 84, h: 18, oneWay: true, kind: "elevated" },
                    { x: 876, y: 204, w: 84, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 205, y: 438, w: 92, h: 16, oneWay: true },
                    { x: 678, y: 318, w: 86, h: 16, oneWay: true }
                ],
                movingPlatforms: [
                    { x: 618, y: 378, w: 94, h: 18, endX: 660, endY: 378, speed: 95, chronosFreeze: true, freezeToChannel: "gear3A", freezeInPlace: true, kind: "gear_controlled", oneWay: true },
                    { x: 794, y: 248, w: 72, h: 18, endX: 794, endY: 204, speed: 78, chronosFreeze: true, freezeToChannel: "gear3B", freezeInPlace: true, kind: "gear_controlled", oneWay: true }
                ],
                chronosBridges: [],
                pressurePlates: [],
                sandGates: [],
                shards: [
                    { x: 368, y: 374 },
                    { x: 684, y: 332 },
                    { x: 840, y: 454 }
                ],
                relics: [
                    { x: 828, y: 342, value: 100 },
                    { x: 768, y: 226, value: 100 }
                ],
                hazards: [
                    { x: 165, y: 516, w: 291, h: 24, kind: "sandpit" },
                    { x: 584, y: 516, w: 96, h: 24, kind: "sandpit" }
                ],
                enemies: [
                    { x: 775, y: 470, patrolMinX: 696, patrolMaxX: 836, speed: 38, direction: 1, aggroRange: 95, kind: "scarab" }
                ],
                gears: [
                    { x: 586, y: 384, radius: 36, direction: "ccw", speed: 1.15, chronosFreeze: true, interactive: true, freezeDuration: 6.5, freezeChannel: "gear3A", solidDeck: true, interactRadius: 105 },
                    { x: 716, y: 214, radius: 30, direction: "cw", speed: 1.35, chronosFreeze: true, interactive: true, freezeDuration: 6.5, freezeChannel: "gear3B", interactRadius: 105 },
                    { x: 658, y: 298, radius: 22, direction: "cw", speed: 1.8, chronosFreeze: true, freezeChannel: "gear3A" }
                ],
                pillars: [
                    { x: 14, y: 170, h: 284 },
                    { x: 472, y: 155, h: 263 }
                ],
                environment: {
                    sun: { x: 315, y: 118, r: 44 },
                    beamOffsets: [120, 385, 680],
                    mountainRanges: [
                        {
                            minY: 180,
                            topColor: "#634c49",
                            midColor: "#48332c",
                            baseColor: "#2d1d17",
                            ridgeHighlight: "rgba(155, 240, 232, 0.22)",
                            points: [[0, 265], [110, 198], [240, 252], [380, 185], [520, 248], [680, 195], [820, 245], [960, 205]]
                        },
                        {
                            minY: 265,
                            topColor: "#75482e",
                            midColor: "#502e1c",
                            baseColor: "#2b160d",
                            ridgeHighlight: "rgba(248, 204, 132, 0.24)",
                            points: [[0, 340], [180, 290], [360, 348], [550, 282], [740, 336], [960, 295]]
                        }
                    ],
                    templeWalls: [
                        { x: 760, y: 204, w: 196, h: 288, archCount: 1, topColor: "#855230", bottomColor: "#3f2211" }
                    ],
                    monoliths: [
                        { x: 422, y: 185, w: 72, h: 233, taper: 0.76, runeColor: "rgba(92, 232, 222, 0.58)" },
                        { x: 115, y: 245, w: 58, h: 209, taper: 0.8, runeColor: "rgba(92, 232, 222, 0.48)" }
                    ],
                    staircases: [
                        { x: 32, y: 394, w: 74, h: 60, steps: 5, dir: "right" }
                    ],
                    brokenStructures: [
                        { x: 112, y: 444, w: 38, h: 22, angle: 0.14 },
                        { x: 460, y: 408, w: 42, h: 22, angle: -0.1 },
                        { x: 700, y: 472, w: 46, h: 24, angle: 0.1 },
                        { x: 858, y: 218, w: 36, h: 20, angle: -0.08 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 586, y: 384, r: 54 },
                        { kind: "chain", x: 716, y: 110, h: 104 },
                        { kind: "chain", x: 830, y: 110, h: 94 }
                    ],
                    inscriptions: [
                        { kind: "frieze", x: 768, y: 344, count: 3, glow: true }
                    ],
                    midPillars: [
                        { x: 128, y: 332, w: 28, h: 192, broken: true },
                        { x: 680, y: 204, w: 28, h: 288, broken: true }
                    ],
                    sandDrifts: [
                        { x: 0, y: 456, w: 105, h: 16 },
                        { x: 460, y: 420, w: 84, h: 14 },
                        { x: 686, y: 494, w: 190, h: 18 }
                    ],
                    foregroundRocks: [
                        { x: 2, y: 434, w: 32, h: 20 },
                        { x: 936, y: 472, w: 24, h: 20 }
                    ]
                }
            },

            // LEVEL 4: THE ERODING WINDS – HARD
            {
                roman: "IV",
                name: "The Eroding Winds",
                difficulty: "Hard",
                hint: "Weight the west sundial plate (Cube), awaken Obelisk I & II (E), brave 2s slabs, and freeze gears in shifting wind.",
                tutorials: [
                    { when: "windClimb", text: "Leaning into shifting winds: climb West Sundial Terrace and slide the stone cube onto the plate!" },
                    { when: "obelisk1", text: "Climb to West Terrace and press E at Obelisk I, then cross the 2.0s unstable tiles above spikes!" },
                    { when: "unstableSpikes", text: "Time your jumps across the 2.0s crumbling slabs & changing wind toward the open Sand Gate!" },
                    { when: "checkpointLever", text: "Checkpoint lit before the Summit Gauntlet! Pull Lever I (E), then time Gear A (E) to board Lift A." },
                    { when: "gearLift", text: "Ride Lift A up against the wind, cross Central Narrow & 2.0s sky slabs to Shard 3!" },
                    { when: "skyGears", text: "Time E on Gear B to lock the horizontal Sky Bridge in wind, then leap across the final 2.0s slab!" },
                    { when: "obelisk2", text: "All Shards gathered! Press E at Obelisk II to awaken both Obelisks and unlock the Exit." },
                    { when: "exit", text: "Both Obelisks awakened! Step into the Exit Archway to unlock Level 5." }
                ],
                wind: {
                    enabled: true,
                    baseMaxForce: 225,
                    transitionDuration: 1.35,
                    phases: [
                        { tier: "gentle", direction: 1, duration: 5.5 },
                        { tier: "moderate", direction: -1, duration: 6.0 },
                        { tier: "strong", direction: 1, duration: 5.5 },
                        { tier: "gentle", direction: -1, duration: 4.5 },
                        { tier: "strong", direction: -1, duration: 5.0 },
                        { tier: "moderate", direction: 1, duration: 5.5 }
                    ]
                },
                movement: { preset: "vault" },
                palette: { skyTop: "#1c1121", skyMid: "#6e2f2c", skyLow: "#e49752", beamColor: "rgba(255, 206, 134, 0.14)" },
                spawn: { x: 46, y: 444 },
                obelisks: [
                    { x: 46, y: 110, requireInteract: true, requiredShards: 1, label: "I" },
                    { x: 804, y: 111, requireInteract: true, requiredShards: 3, label: "II" }
                ],
                exit: { x: 892, y: 141 },
                checkpoints: [
                    { id: "l4_cp1", x: 716, y: 448 }
                ],
                objectives: [
                    { id: "sunGate", label: "Unseal Wind Gate (Cube Plate)" },
                    { id: "shards", label: "Collect 3 Time Shards" },
                    { id: "obelisks", label: "Awaken Obelisks I & II" },
                    { id: "relics", label: "Bonus: 3 Sun Relics", optional: true }
                ],
                platforms: [
                    { x: 0, y: 492, w: 960, h: 48, style: "floor", kind: "permanent" },
                    { x: 276, y: 420, w: 78, h: 18, oneWay: true, kind: "narrow" },
                    { x: 20, y: 340, w: 236, h: 20, kind: "permanent" },
                    { x: 244, y: 322, w: 12, h: 18, kind: "permanent" }, // Stone bumper preventing block fall
                    { x: 155, y: 268, w: 96, h: 18, oneWay: true, kind: "narrow" },
                    { x: 24, y: 214, w: 108, h: 18, oneWay: true, kind: "elevated" },
                    { x: 472, y: 266, w: 54, h: 16, oneWay: true, kind: "narrow" },
                    { x: 294, y: 206, w: 76, h: 18, oneWay: true, kind: "narrow" },
                    { x: 726, y: 215, w: 228, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 400, y: 438, w: 62, h: 16, oneWay: true },
                    { x: 486, y: 426, w: 62, h: 16, oneWay: true },
                    { x: 386, y: 234, w: 60, h: 16, oneWay: true },
                    { x: 608, y: 202, w: 62, h: 16, oneWay: true }
                ],
                stoneBlocks: [
                    { x: 64, y: 298, size: 34 }
                ],
                pressurePlates: [
                    { x: 184, y: 330, channel: "sunGate", latch: false }
                ],
                sandGates: [
                    { x: 620, y: 382, w: 22, h: 110, channel: "sunGate", chronosLock: true }
                ],
                levers: [
                    { x: 778, y: 456, channel: "liftB", label: "I" }
                ],
                movingPlatforms: [
                    { x: 564, y: 424, w: 88, h: 18, endX: 564, endY: 274, speed: 112, requiresChannel: "liftB", chronosFreeze: true, freezeToChannel: "gear4A", freezeInPlace: true, kind: "gear_controlled", oneWay: true },
                    { x: 418, y: 192, w: 96, h: 18, endX: 526, endY: 192, speed: 148, chronosFreeze: true, freezeToChannel: "gear4B", freezeInPlace: true, kind: "gear_controlled", oneWay: true }
                ],
                chronosBridges: [
                    { x: 520, y: 212, w: 76, h: 14 }
                ],
                shards: [
                    { x: 194, y: 226 },
                    { x: 676, y: 448 },
                    { x: 322, y: 164 }
                ],
                relics: [
                    { x: 112, y: 294, value: 100 },
                    { x: 488, y: 224, value: 100 },
                    { x: 632, y: 162, value: 100 }
                ],
                hazards: [
                    { x: 365, y: 480, w: 185, h: 12, kind: "spikes" },
                    { x: 464, y: 356, w: 20, h: 20, endX: 464, endY: 416, speed: 60, spinSpeed: -7.2, kind: "blade", chronosFreeze: true },
                    { x: 554, y: 112, w: 22, h: 22, endX: 554, endY: 168, speed: 54, spinSpeed: 6.8, kind: "blade", chronosFreeze: true }
                ],
                windVents: [
                    { x: 678, y: 212, w: 42, h: 78, maxLiftVy: -245 }
                ],
                enemies: [
                    { x: 164, y: 470, patrolMinX: 108, patrolMaxX: 288, speed: 58, direction: 1, kind: "scarab" },
                    { x: 454, y: 142, patrolMinX: 410, patrolMaxX: 590, speed: 62, direction: 1, hover: true, kind: "wisp" }
                ],
                gears: [
                    { x: 654, y: 404, radius: 34, direction: "ccw", speed: 1.85, requiresChannel: "liftB", chronosFreeze: true, interactive: true, interactRadius: 56, freezeChannel: "gear4A", freezeDuration: 5.5 },
                    { x: 350, y: 158, radius: 30, direction: "cw", speed: 2.1, chronosFreeze: true, interactive: true, interactRadius: 96, freezeChannel: "gear4B", freezeDuration: 5.5 },
                    { x: 608, y: 268, radius: 40, direction: "cw", speed: 1.15, requiresChannel: "liftB", chronosFreeze: true, freezeChannel: "gear4A" },
                    { x: 631, y: 360, radius: 28, direction: "ccw", speed: 1.45, requiresChannel: "sunGate", chronosFreeze: true }
                ],
                pillars: [
                    { x: 10, y: 140, h: 352 },
                    { x: 928, y: 237, h: 255 }
                ],
                environment: {
                    sun: { x: 520, y: 110, r: 46 },
                    beamOffsets: [130, 395, 675],
                    mountainRanges: [
                        {
                            minY: 195,
                            topColor: "#7e4a42",
                            midColor: "#5c332b",
                            baseColor: "#381c16",
                            ridgeHighlight: "rgba(255, 208, 146, 0.22)",
                            points: [[0, 290], [150, 225], [310, 272], [490, 202], [650, 260], [820, 212], [960, 275]]
                        },
                        {
                            minY: 275,
                            topColor: "#6d3c24",
                            midColor: "#4b2716",
                            baseColor: "#2c150b",
                            points: [[0, 350], [210, 305], [400, 355], [610, 296], [810, 344], [960, 316]]
                        }
                    ],
                    templeWalls: [
                        { x: 26, y: 175, w: 235, h: 317, archCount: 2, topColor: "#8a5233", bottomColor: "#462514" },
                        { x: 726, y: 185, w: 226, h: 307, archCount: 2, topColor: "#854f31", bottomColor: "#432312" }
                    ],
                    monoliths: [
                        { x: 322, y: 208, w: 66, h: 284, taper: 0.78, runeColor: "rgba(248, 208, 128, 0.48)" },
                        { x: 522, y: 218, w: 64, h: 274, taper: 0.8, runeColor: "rgba(92, 232, 222, 0.45)" },
                        { x: 418, y: 280, w: 42, h: 212, taper: 0.74, runeColor: "rgba(242, 140, 88, 0.42)" }
                    ],
                    staircases: [
                        { x: 256, y: 420, w: 94, h: 72, steps: 6, dir: "left" },
                        { x: 805, y: 422, w: 98, h: 70, steps: 6, dir: "left" }
                    ],
                    brokenStructures: [
                        { x: 365, y: 468, w: 46, h: 22, angle: -0.06 },
                        { x: 742, y: 192, w: 50, h: 23, angle: 0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 608, y: 268, r: 58 },
                        { kind: "chain", x: 350, y: 74, h: 84 },
                        { kind: "chain", x: 608, y: 145, h: 240 },
                        { kind: "conduit", x: 642, y: 360, w: 24, h: 132 }
                    ],
                    inscriptions: [
                        { kind: "sundial", x: 145, y: 245, r: 44, glow: true },
                        { kind: "sundial", x: 810, y: 260, r: 44, glow: true },
                        { kind: "frieze", x: 742, y: 202, count: 5, glow: false }
                    ],
                    midPillars: [
                        { x: 270, y: 215, w: 28, h: 277, broken: true },
                        { x: 726, y: 237, w: 30, h: 255, broken: false }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 108, h: 18 },
                        { x: 842, y: 494, w: 118, h: 20 }
                    ],
                    foregroundRocks: [
                        { x: 4, y: 468, w: 44, h: 26 },
                        { x: 912, y: 466, w: 48, h: 28 }
                    ]
                }
            },

            // LEVEL 5: THE LAST OBELISK – MODERATELY CHALLENGING FINALE
            {
                roman: "V",
                name: "The Last Obelisk",
                difficulty: "Very Hard",
                hint: "Stage I: Pull Lever I (E) & cross Chronos Bridge. Stage II: Weight the Grand Seal. Stage III: Claim 4 Shards & awaken The Last Obelisk (E)!",
                tutorials: [
                    { when: "stage1", text: "Stage I: Ride the abyss ferry for Shard 1, climb West Spire for Shard 2 & pull Lever I (E)!" },
                    { when: "chronosBridge", text: "Stage I Complete! Trigger Chronos Pulse (Shift/F) to solidify the sky bridge into Stage II." },
                    { when: "stage2", text: "Stage II: Touch the Checkpoint, grab Shard 3, and push the stone cube onto the Grand Seal plate!" },
                    { when: "stage3Vault", text: "Stage III: Drop to East Floor through the open Sand Gate for Shard 4, then ride the East Lift up!" },
                    { when: "awakenLast", text: "Final Objective: Stand before The Last Obelisk on the Summit and press E to unlock the Final Exit!" },
                    { when: "exit", text: "The Last Obelisk awakens! Step through the Final Exit Archway to complete the expedition!" }
                ],
                objectives: [
                    { id: "lever", label: "Stage I: Power East Lift (Lever I)" },
                    { id: "plate", label: "Stage II: Unseal East Vault (Cube)" },
                    { id: "shards", label: "Collect 4 Time Shards" },
                    { id: "obelisk", label: "Stage III: Awaken The Last Obelisk" },
                    { id: "relics", label: "Bonus: 3 Sun Relics", optional: true }
                ],
                wind: {
                    enabled: true,
                    baseMaxForce: 165,
                    transitionDuration: 1.85,
                    phases: [
                        { tier: "gentle", direction: -1, duration: 6.5 },
                        { tier: "moderate", direction: 1, duration: 6.0 },
                        { tier: "gentle", direction: 1, duration: 6.0 },
                        { tier: "moderate", direction: -1, duration: 5.5 }
                    ]
                },
                movement: {
                    preset: "master",
                    maxSpeed: 256,
                    airAcceleration: 1300,
                    gravity: 1440,
                    fallGravityMultiplier: 1.1,
                    lowJumpGravityMultiplier: 1.4,
                    jumpVelocity: -576,
                    coyoteTime: 0.13,
                    jumpBufferTime: 0.14
                },
                palette: { skyTop: "#131426", skyMid: "#4d2738", skyLow: "#e29d52", beamColor: "rgba(110, 238, 228, 0.16)" },
                spawn: { x: 46, y: 444 },
                obelisk: { x: 832, y: 121, requireInteract: true, requiredShards: 4, label: "LAST" },
                exit: { x: 902, y: 151 },
                checkpoints: [
                    { id: "l5_cp1", x: 418, y: 186 }
                ],
                platforms: [
                    { x: 0, y: 492, w: 270, h: 48, style: "floor", kind: "permanent" },
                    { x: 620, y: 492, w: 340, h: 48, style: "floor", kind: "permanent" },
                    { x: 24, y: 410, w: 98, h: 18, oneWay: true, kind: "elevated" },
                    { x: 146, y: 336, w: 126, h: 18, oneWay: true, kind: "elevated" },
                    { x: 18, y: 252, w: 160, h: 20, kind: "permanent" },
                    { x: 342, y: 230, w: 252, h: 22, kind: "permanent" },
                    { x: 580, y: 198, w: 14, h: 32, kind: "permanent" }, // Stone bumper keeping block on plate
                    { x: 600, y: 418, w: 78, h: 18, oneWay: true, kind: "elevated" },
                    { x: 822, y: 225, w: 136, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 168, y: 438, w: 88, h: 16, oneWay: true },
                    { x: 604, y: 334, w: 88, h: 16, oneWay: true }
                ],
                movingPlatforms: [
                    { x: 278, y: 468, w: 118, h: 18, endX: 500, endY: 468, speed: 78, chronosFreeze: true, kind: "moving" },
                    { x: 698, y: 428, w: 98, h: 18, endX: 698, endY: 228, speed: 74, requiresChannel: "eastLift", chronosFreeze: true, freezeToChannel: "gear5B", freezeInPlace: true, kind: "gear_controlled", oneWay: true }
                ],
                chronosBridges: [
                    { x: 182, y: 242, w: 150, h: 16 },
                    { x: 604, y: 236, w: 86, h: 16 }
                ],
                levers: [
                    { x: 46, y: 216, channel: "eastLift", label: "I" }
                ],
                stoneBlocks: [
                    { x: 372, y: 188, size: 34 }
                ],
                pressurePlates: [
                    { x: 518, y: 220, channel: "grandSeal", latch: false }
                ],
                sandGates: [
                    { x: 804, y: 382, w: 22, h: 110, channel: "grandSeal", chronosLock: true }
                ],
                shards: [
                    { x: 468, y: 424 },
                    { x: 118, y: 210 },
                    { x: 454, y: 184 },
                    { x: 874, y: 446 }
                ],
                relics: [
                    { x: 56, y: 372, value: 120 },
                    { x: 504, y: 164, value: 120 },
                    { x: 924, y: 448, value: 120 }
                ],
                hazards: [
                    { x: 270, y: 516, w: 350, h: 24, kind: "sandpit" }
                ],
                windVents: [
                    { x: 636, y: 356, w: 42, h: 136, maxLiftVy: -265 }
                ],
                enemies: [
                    { x: 860, y: 470, patrolMinX: 830, patrolMaxX: 938, speed: 38, direction: 1, aggroRange: 76, kind: "scarab" }
                ],
                gears: [
                    { x: 468, y: 315, radius: 50, direction: "cw", speed: 0.65, chronosFreeze: true, interactive: true, freezeDuration: 5.5 },
                    { x: 747, y: 216, radius: 34, direction: "ccw", speed: 1.05, requiresChannel: "eastLift", chronosFreeze: true, interactive: true, interactRadius: 105, freezeChannel: "gear5B", freezeDuration: 6.5 },
                    { x: 815, y: 356, radius: 26, direction: "cw", speed: 1.15, requiresChannel: "grandSeal", chronosFreeze: true }
                ],
                pillars: [
                    { x: 10, y: 120, h: 372 },
                    { x: 926, y: 247, h: 245 }
                ],
                environment: {
                    sun: { x: 480, y: 108, r: 52 },
                    beamOffsets: [110, 390, 680],
                    mountainRanges: [
                        {
                            minY: 165,
                            topColor: "#5b3b49",
                            midColor: "#40262c",
                            baseColor: "#261417",
                            ridgeHighlight: "rgba(130, 245, 238, 0.25)",
                            points: [[0, 260], [130, 185], [260, 245], [410, 170], [540, 235], [700, 178], [840, 238], [960, 192]]
                        },
                        {
                            minY: 255,
                            topColor: "#6d3a28",
                            midColor: "#4a2417",
                            baseColor: "#29120b",
                            ridgeHighlight: "rgba(255, 210, 142, 0.24)",
                            points: [[0, 342], [190, 286], [380, 348], [580, 278], [760, 336], [960, 290]]
                        }
                    ],
                    templeWalls: [
                        { x: 24, y: 150, w: 195, h: 342, archCount: 1, topColor: "#7e482e", bottomColor: "#3e2012" },
                        { x: 740, y: 155, w: 205, h: 337, archCount: 1, topColor: "#7e482e", bottomColor: "#3e2012" }
                    ],
                    monoliths: [
                        { x: 422, y: 185, w: 92, h: 307, taper: 0.76, runeColor: "rgba(104, 248, 240, 0.58)" }
                    ],
                    staircases: [
                        { x: 145, y: 420, w: 96, h: 72, steps: 6, dir: "right" },
                        { x: 805, y: 420, w: 96, h: 72, steps: 6, dir: "left" }
                    ],
                    brokenStructures: [
                        { x: 222, y: 472, w: 46, h: 22, angle: 0.1 },
                        { x: 642, y: 472, w: 46, h: 22, angle: -0.1 },
                        { x: 344, y: 208, w: 34, h: 22, angle: -0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 468, y: 315, r: 74 },
                        { kind: "chain", x: 747, y: 150, h: 235 },
                        { kind: "conduit", x: 804, y: 342, w: 22, h: 42 }
                    ],
                    inscriptions: [
                        { kind: "sundial", x: 468, y: 315, r: 46, glow: true },
                        { kind: "frieze", x: 758, y: 174, count: 3, glow: true },
                        { kind: "frieze", x: 68, y: 174, count: 4, glow: true }
                    ],
                    midPillars: [
                        { x: 226, y: 235, w: 28, h: 257, broken: true },
                        { x: 688, y: 235, w: 28, h: 257, broken: true }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 112, h: 18 },
                        { x: 842, y: 494, w: 118, h: 20 }
                    ],
                    foregroundRocks: [
                        { x: 4, y: 468, w: 46, h: 26 },
                        { x: 912, y: 466, w: 48, h: 28 }
                    ]
                }
            }
        ];
    }
}

window.LevelManager = LevelManager;
