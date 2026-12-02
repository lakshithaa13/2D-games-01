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
        this.activeCheckpoint = null;

        this.transition = {
            active: false,
            phase: "idle", // idle | out | in
            progress: 0,
            duration: 0.35,
            targetIndex: 0,
            onComplete: null
        };

        this.init();
    }

    init() {
        this.currentIndex = 0;
        this.unlockedCount = 1;
        this.completedIndices.clear();
        this.activeCheckpoint = null;
        this._restoreProgress();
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
        this.activeCheckpoint = {
            levelIndex: level.index,
            id: checkpoint.id,
            x: checkpoint.x,
            y: checkpoint.y - 2,
            collectedShardIndices: level.shards
                .map((s, idx) => (s.collected ? idx : -1))
                .filter((idx) => idx >= 0),
            activatedLevers: level.levers.map((l) => Boolean(l.active)),
            latchedPlates: level.pressurePlates.map((p) => Boolean(p.latch && p.active))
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
            hazards: (bp.hazards || []).map((h) => new E.Hazard(h)),
            gears: (bp.gears || []).map((g) => new window.RotatingGear(g)),
            checkpoints: (bp.checkpoints || []).map((cp) => new E.Checkpoint(cp)),
            tutorials: bp.tutorials || null,
            pillars: bp.pillars || [],
            environment: bp.environment || {},
            obelisk: new E.Obelisk(bp.obelisk),
            exitPortal: new E.ExitPortal(bp.exit)
        };

        // Restore checkpoint progress if respawning at a checkpoint
        if (this.hasActiveCheckpoint()) {
            const cp = this.activeCheckpoint;
            for (const shardIdx of cp.collectedShardIndices) {
                if (level.shards[shardIdx]) {
                    level.shards[shardIdx].collected = true;
                }
            }
            cp.activatedLevers.forEach((isActive, idx) => {
                if (level.levers[idx]) level.levers[idx].active = isActive;
            });
            cp.latchedPlates.forEach((isLatched, idx) => {
                if (level.pressurePlates[idx] && isLatched) level.pressurePlates[idx].active = true;
            });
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
        const obeliskAwakened = level.obelisk.awakened;
        const exited = level.exitPortal.checkEntered(level.player);
        return { allShardsCollected, obeliskAwakened, exited };
    }

    completeCurrentLevel() {
        this.completedIndices.add(this.currentIndex);
        this.clearCheckpoint();
        const nextIndex = this.currentIndex + 1;
        const hasNext = nextIndex < this.count;
        if (hasNext) {
            this.unlockLevel(nextIndex);
        }
        this._saveProgress();
        return { hasNext, nextIndex };
    }

    beginTransition(targetIndex, onSwap, onComplete = null) {
        this.transition.active = true;
        this.transition.phase = "out";
        this.transition.progress = 0;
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

    getTransitionAlpha() {
        if (!this.transition.active) return 0;
        return this.transition.phase === "out"
            ? Math.min(1, this.transition.progress)
            : Math.max(0, 1 - this.transition.progress);
    }

    _saveProgress() {
        try {
            window.localStorage.setItem(
                LevelManager.STORAGE_KEY,
                JSON.stringify({
                    unlockedCount: this.unlockedCount,
                    completed: Array.from(this.completedIndices)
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

            // LEVEL 3: THE SHATTERED PATH – MEDIUM-HARD
            {
                roman: "III",
                name: "The Shattered Path",
                difficulty: "Medium-Hard",
                hint: "Press Shift or F for Chronos Pulse: solidify shattered sand-bridges and freeze timed gates.",
                movement: { preset: "agile" },
                palette: { skyTop: "#202330", skyMid: "#5b4232", skyLow: "#cb9c5e", beamColor: "rgba(130, 240, 232, 0.11)" },
                spawn: { x: 48, y: 444 },
                obelisk: { x: 812, y: 246 },
                exit: { x: 892, y: 276 },
                checkpoints: [
                    { id: "l3_cp1", x: 514, y: 448 }
                ],
                platforms: [
                    { x: 0, y: 492, w: 230, h: 48, style: "floor", kind: "permanent" },
                    { x: 405, y: 492, w: 150, h: 48, style: "floor", kind: "permanent" },
                    { x: 740, y: 492, w: 220, h: 48, style: "floor", kind: "permanent" },
                    { x: 432, y: 416, w: 96, h: 18, oneWay: true, kind: "elevated" },
                    { x: 745, y: 422, w: 72, h: 16, oneWay: true, kind: "narrow" },
                    { x: 748, y: 350, w: 205, h: 20, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 584, y: 446, w: 66, h: 16, oneWay: true },
                    { x: 660, y: 432, w: 64, h: 16, oneWay: true }
                ],
                chronosBridges: [
                    { x: 244, y: 472, w: 146, h: 16 },
                    { x: 552, y: 382, w: 172, h: 16 }
                ],
                pressurePlates: [
                    { x: 458, y: 482, channel: "vaultGate", latch: false, holdDuration: 3.4 }
                ],
                sandGates: [
                    { x: 760, y: 382, w: 22, h: 110, channel: "vaultGate", chronosLock: true }
                ],
                shards: [
                    { x: 306, y: 428 },
                    { x: 628, y: 336 },
                    { x: 830, y: 446 }
                ],
                hazards: [
                    { x: 230, y: 516, w: 175, h: 24, kind: "sandpit" },
                    { x: 555, y: 516, w: 185, h: 24, kind: "sandpit" }
                ],
                gears: [
                    { x: 480, y: 380, radius: 42, direction: "ccw", speed: 1.2, chronosFreeze: true, interactive: true, freezeDuration: 4.2, solidDeck: true },
                    { x: 771, y: 358, radius: 30, direction: "cw", speed: 1.15, requiresChannel: "vaultGate", chronosFreeze: true }
                ],
                pillars: [
                    { x: 16, y: 170, h: 322 },
                    { x: 514, y: 170, h: 322 }
                ],
                environment: {
                    sun: { x: 315, y: 118, r: 44 },
                    beamOffsets: [120, 385, 650],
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
                        { x: 750, y: 215, w: 195, h: 277, archCount: 1, topColor: "#855230", bottomColor: "#3f2211" }
                    ],
                    monoliths: [
                        { x: 424, y: 215, w: 72, h: 277, taper: 0.76, runeColor: "rgba(92, 232, 222, 0.58)" },
                        { x: 115, y: 255, w: 58, h: 237, taper: 0.8, runeColor: "rgba(92, 232, 222, 0.48)" }
                    ],
                    staircases: [
                        { x: 132, y: 422, w: 88, h: 70, steps: 6, dir: "right" }
                    ],
                    brokenStructures: [
                        { x: 212, y: 472, w: 38, h: 22, angle: 0.14 },
                        { x: 392, y: 472, w: 42, h: 22, angle: -0.12 },
                        { x: 718, y: 364, w: 44, h: 24, angle: 0.08 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 480, y: 380, r: 58 },
                        { kind: "chain", x: 771, y: 215, h: 145 }
                    ],
                    inscriptions: [
                        { kind: "frieze", x: 754, y: 228, count: 2, glow: true }
                    ],
                    midPillars: [
                        { x: 174, y: 325, w: 28, h: 167, broken: true },
                        { x: 712, y: 205, w: 28, h: 287, broken: true }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 110, h: 18 },
                        { x: 410, y: 494, w: 78, h: 14 },
                        { x: 845, y: 494, w: 115, h: 18 }
                    ],
                    foregroundRocks: [
                        { x: 6, y: 468, w: 48, h: 26 },
                        { x: 912, y: 468, w: 46, h: 26 }
                    ]
                }
            },

            // LEVEL 4: THE ERODING WINDS – HARD
            {
                roman: "IV",
                name: "The Eroding Winds",
                difficulty: "Hard",
                hint: "Weight the upper sundial plate with the stone cube, pull the vault lever (E), and brave the Chronos bridge.",
                movement: { preset: "vault" },
                palette: { skyTop: "#2b1c26", skyMid: "#6f4134", skyLow: "#d9a05d", beamColor: "rgba(255, 214, 146, 0.13)" },
                spawn: { x: 46, y: 444 },
                obelisk: { x: 792, y: 111 },
                exit: { x: 884, y: 141 },
                checkpoints: [
                    { id: "l4_cp1", x: 716, y: 448 }
                ],
                platforms: [
                    { x: 0, y: 492, w: 960, h: 48, style: "floor", kind: "permanent" },
                    { x: 262, y: 420, w: 78, h: 18, oneWay: true, kind: "narrow" },
                    { x: 20, y: 340, w: 236, h: 20, kind: "permanent" },
                    { x: 242, y: 308, w: 14, h: 32, kind: "permanent" }, // Stone bumper preventing block fall
                    { x: 155, y: 268, w: 110, h: 18, oneWay: true, kind: "elevated" },
                    { x: 305, y: 206, w: 120, h: 18, kind: "elevated" },
                    { x: 678, y: 215, w: 270, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 404, y: 438, w: 66, h: 16, oneWay: true },
                    { x: 486, y: 430, w: 64, h: 16, oneWay: true }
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
                    { x: 768, y: 456, channel: "liftB" }
                ],
                movingPlatforms: [
                    { x: 564, y: 424, w: 94, h: 18, endX: 564, endY: 222, speed: 88, requiresChannel: "liftB", chronosFreeze: true, kind: "gear_controlled" }
                ],
                chronosBridges: [
                    { x: 438, y: 220, w: 112, h: 16 }
                ],
                shards: [
                    { x: 200, y: 226 },
                    { x: 662, y: 446 },
                    { x: 354, y: 164 }
                ],
                hazards: [
                    { x: 365, y: 480, w: 175, h: 12, kind: "spikes" }
                ],
                gears: [
                    { x: 611, y: 230, radius: 42, direction: "cw", speed: 0.95, requiresChannel: "liftB", chronosFreeze: true },
                    { x: 631, y: 360, radius: 32, direction: "ccw", speed: 1.35, requiresChannel: "sunGate", chronosFreeze: true }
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
                        { x: 30, y: 175, w: 235, h: 317, archCount: 2, topColor: "#8a5233", bottomColor: "#462514" },
                        { x: 665, y: 185, w: 275, h: 307, archCount: 2, topColor: "#854f31", bottomColor: "#432312" }
                    ],
                    monoliths: [
                        { x: 322, y: 208, w: 66, h: 284, taper: 0.78, runeColor: "rgba(248, 208, 128, 0.48)" },
                        { x: 522, y: 218, w: 64, h: 274, taper: 0.8, runeColor: "rgba(92, 232, 222, 0.45)" }
                    ],
                    staircases: [
                        { x: 256, y: 420, w: 94, h: 72, steps: 6, dir: "left" },
                        { x: 805, y: 422, w: 98, h: 70, steps: 6, dir: "left" }
                    ],
                    brokenStructures: [
                        { x: 365, y: 468, w: 46, h: 22, angle: -0.06 },
                        { x: 686, y: 192, w: 52, h: 23, angle: 0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 611, y: 230, r: 58 },
                        { kind: "chain", x: 611, y: 145, h: 240 },
                        { kind: "conduit", x: 642, y: 360, w: 24, h: 132 }
                    ],
                    inscriptions: [
                        { kind: "sundial", x: 145, y: 245, r: 44, glow: true },
                        { kind: "sundial", x: 810, y: 260, r: 44, glow: true },
                        { kind: "frieze", x: 690, y: 202, count: 7, glow: false }
                    ],
                    midPillars: [
                        { x: 270, y: 215, w: 28, h: 277, broken: true },
                        { x: 676, y: 237, w: 30, h: 255, broken: false }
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

            // LEVEL 5: THE LAST OBELISK – VERY HARD
            {
                roman: "V",
                name: "The Last Obelisk",
                difficulty: "Very Hard",
                hint: "Master levers, stone weights, unstable tiles, and Chronos bridges to awaken the Last Obelisk.",
                movement: { preset: "master" },
                palette: { skyTop: "#191c2b", skyMid: "#5b3634", skyLow: "#d99d56", beamColor: "rgba(110, 238, 228, 0.14)" },
                spawn: { x: 46, y: 444 },
                obelisk: { x: 822, y: 121 },
                exit: { x: 896, y: 151 },
                checkpoints: [
                    { id: "l5_cp1", x: 418, y: 186 }
                ],
                platforms: [
                    { x: 0, y: 492, w: 260, h: 48, style: "floor", kind: "permanent" },
                    { x: 700, y: 492, w: 260, h: 48, style: "floor", kind: "permanent" },
                    { x: 20, y: 406, w: 82, h: 18, oneWay: true, kind: "narrow" },
                    { x: 136, y: 332, w: 116, h: 18, oneWay: true, kind: "elevated" },
                    { x: 18, y: 252, w: 148, h: 20, kind: "permanent" },
                    { x: 342, y: 230, w: 252, h: 22, kind: "permanent" },
                    { x: 580, y: 198, w: 14, h: 32, kind: "permanent" }, // Stone bumper keeping block on plate
                    { x: 814, y: 225, w: 140, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 175, y: 440, w: 66, h: 16, oneWay: true },
                    { x: 252, y: 386, w: 64, h: 16, oneWay: true }
                ],
                movingPlatforms: [
                    { x: 278, y: 468, w: 104, h: 18, endX: 576, endY: 468, speed: 96, chronosFreeze: true, kind: "moving" },
                    { x: 710, y: 432, w: 94, h: 18, endX: 710, endY: 232, speed: 90, requiresChannel: "eastLift", chronosFreeze: true, kind: "gear_controlled" }
                ],
                chronosBridges: [
                    { x: 184, y: 244, w: 140, h: 16 },
                    { x: 606, y: 236, w: 92, h: 16 }
                ],
                levers: [
                    { x: 46, y: 216, channel: "eastLift" }
                ],
                stoneBlocks: [
                    { x: 372, y: 188, size: 34 }
                ],
                pressurePlates: [
                    { x: 518, y: 220, channel: "grandSeal", latch: false }
                ],
                sandGates: [
                    { x: 735, y: 382, w: 22, h: 110, channel: "grandSeal", chronosLock: true }
                ],
                shards: [
                    { x: 468, y: 416 },
                    { x: 116, y: 210 },
                    { x: 454, y: 184 },
                    { x: 866, y: 446 }
                ],
                hazards: [
                    { x: 260, y: 516, w: 440, h: 24, kind: "sandpit" }
                ],
                gears: [
                    { x: 468, y: 315, radius: 54, direction: "cw", speed: 0.78, chronosFreeze: true, interactive: true, freezeDuration: 4.5 },
                    { x: 757, y: 230, radius: 38, direction: "ccw", speed: 1.25, requiresChannel: "eastLift", chronosFreeze: true },
                    { x: 746, y: 356, radius: 28, direction: "cw", speed: 1.45, requiresChannel: "grandSeal", chronosFreeze: true }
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
                        { x: 682, y: 472, w: 46, h: 22, angle: -0.1 },
                        { x: 344, y: 208, w: 34, h: 22, angle: -0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 468, y: 315, r: 74 },
                        { kind: "chain", x: 757, y: 165, h: 245 },
                        { kind: "conduit", x: 735, y: 342, w: 22, h: 42 }
                    ],
                    inscriptions: [
                        { kind: "sundial", x: 468, y: 315, r: 46, glow: true },
                        { kind: "frieze", x: 758, y: 174, count: 3, glow: true },
                        { kind: "frieze", x: 68, y: 174, count: 4, glow: true }
                    ],
                    midPillars: [
                        { x: 226, y: 235, w: 28, h: 257, broken: true },
                        { x: 706, y: 235, w: 28, h: 257, broken: true }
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
