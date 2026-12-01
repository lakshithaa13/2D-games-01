/**
 * Modular Level Manager & Five Single-Screen Chambers (960 x 540)
 * All five levels run on the same shared engine.
 */
class LevelManager {
    constructor() {
        this.levels = LevelManager.createBlueprints();
        this.currentIndex = 0;
    }

    get count() {
        return this.levels.length;
    }

    get currentBlueprint() {
        return this.levels[this.currentIndex];
    }

    loadLevel(index) {
        const safeIndex = Math.max(0, Math.min(this.levels.length - 1, index));
        this.currentIndex = safeIndex;
        const bp = this.levels[safeIndex];
        const E = window.GameEntities;
        const P = window.PlatformSystem;

        return {
            index: safeIndex,
            roman: bp.roman,
            name: bp.name,
            hint: bp.hint,
            palette: bp.palette,
            movement: bp.movement || { preset: "standard" },
            player: new E.Player(bp.spawn.x, bp.spawn.y, bp.movement || { preset: "standard" }),
            platforms: bp.platforms.map((p) => new P.Platform(p)),
            unstablePlatforms: (bp.unstablePlatforms || []).map((u) => new P.UnstablePlatform(u)),
            movingPlatforms: (bp.movingPlatforms || []).map((m) => new P.MovingPlatform(m)),
            chronosBridges: (bp.chronosBridges || []).map((c) => new E.ChronosBridge(c)),
            sandGates: (bp.sandGates || []).map((g) => new E.SandGate(g)),
            pressurePlates: (bp.pressurePlates || []).map((p) => new E.PressurePlate(p)),
            levers: (bp.levers || []).map((l) => new E.Lever(l)),
            stoneBlocks: (bp.stoneBlocks || []).map((b) => new E.StoneBlock(b)),
            shards: bp.shards.map((s) => new E.TimeShard(s)),
            hazards: (bp.hazards || []).map((h) => new E.Hazard(h)),
            gears: (bp.gears || []).map((g) => new E.GearProp(g)),
            pillars: bp.pillars || [],
            environment: bp.environment || {},
            obelisk: new E.Obelisk(bp.obelisk)
        };
    }

    static createBlueprints() {
        return [
            // CHAMBER I: SUNLIT ANTECHAMBER
            {
                roman: "I",
                name: "Sunlit Antechamber",
                hint: "Step onto the brass plate to unseal the gate, gather all 3 Time Shards, and awaken the Obelisk.",
                movement: { preset: "standard" },
                palette: { skyTop: "#3a2216", skyMid: "#8c4e28", skyLow: "#dfb06c", beamColor: "rgba(255, 224, 155, 0.14)" },
                spawn: { x: 64, y: 444 },
                obelisk: { x: 860, y: 388 },
                platforms: [
                    { x: 0, y: 492, w: 960, h: 48, style: "floor", kind: "permanent" },
                    { x: 210, y: 424, w: 120, h: 20, oneWay: true, kind: "elevated" },
                    { x: 75, y: 348, w: 135, h: 20, oneWay: true, kind: "elevated" },
                    { x: 382, y: 356, w: 82, h: 18, oneWay: true, kind: "narrow" },
                    { x: 540, y: 298, w: 145, h: 20, oneWay: true, kind: "elevated" }
                ],
                unstablePlatforms: [
                    { x: 484, y: 444, w: 62, h: 16, oneWay: true }
                ],
                pressurePlates: [
                    { x: 118, y: 338, channel: "gate1", latch: true }
                ],
                sandGates: [
                    { x: 715, y: 382, w: 22, h: 110, channel: "gate1", chronosLock: false }
                ],
                shards: [
                    { x: 258, y: 382 },
                    { x: 600, y: 254 },
                    { x: 785, y: 446 }
                ],
                hazards: [
                    { x: 472, y: 480, w: 86, h: 12, kind: "spikes" }
                ],
                gears: [
                    { x: 726, y: 355, radius: 34, speed: 0.55, requiresChannel: "gate1", chronosFreeze: false }
                ],
                pillars: [
                    { x: 36, y: 180, h: 312 },
                    { x: 904, y: 180, h: 312 }
                ],
                environment: {
                    sun: { x: 680, y: 125, r: 46 },
                    beamOffsets: [140, 410, 680],
                    mountainRanges: [
                        {
                            minY: 220,
                            topColor: "#9a5f38",
                            midColor: "#754325",
                            baseColor: "#4f2a15",
                            ridgeHighlight: "rgba(255, 224, 165, 0.25)",
                            points: [[0, 315], [140, 260], [280, 295], [430, 232], [610, 285], [770, 240], [960, 290]]
                        },
                        {
                            minY: 290,
                            topColor: "#794524",
                            midColor: "#572f17",
                            baseColor: "#361b0c",
                            ridgeHighlight: "rgba(247, 198, 124, 0.22)",
                            points: [[0, 368], [180, 330], [340, 378], [520, 312], [710, 362], [860, 326], [960, 355]]
                        }
                    ],
                    templeWalls: [
                        { x: 640, y: 245, w: 260, h: 247, archCount: 2, topColor: "#8f5931", bottomColor: "#4c2a14" }
                    ],
                    monoliths: [
                        { x: 310, y: 215, w: 68, h: 277, taper: 0.78, runeColor: "rgba(92, 232, 222, 0.35)" },
                        { x: 805, y: 285, w: 54, h: 207, taper: 0.8, runeColor: "rgba(247, 206, 128, 0.4)" }
                    ],
                    staircases: [
                        { x: 640, y: 414, w: 72, h: 78, steps: 6, dir: "left" }
                    ],
                    brokenStructures: [
                        { x: 185, y: 468, w: 58, h: 24, angle: -0.05 },
                        { x: 542, y: 272, w: 46, h: 26, angle: 0.08 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 726, y: 355, r: 44 },
                        { kind: "chain", x: 726, y: 245, h: 110 }
                    ],
                    inscriptions: [
                        { kind: "frieze", x: 676, y: 264, count: 7, glow: false },
                        { kind: "sundial", x: 470, y: 210, r: 34, glow: false }
                    ],
                    midPillars: [
                        { x: 246, y: 245, w: 28, h: 247, broken: true },
                        { x: 586, y: 205, w: 30, h: 287, broken: false }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 120, h: 20 },
                        { x: 340, y: 494, w: 115, h: 16 },
                        { x: 850, y: 494, w: 110, h: 18 }
                    ],
                    foregroundRocks: [
                        { x: 6, y: 470, w: 46, h: 24 },
                        { x: 912, y: 468, w: 48, h: 26 }
                    ]
                }
            },

            // CHAMBER II: HALL OF BRASS GEARS
            {
                roman: "II",
                name: "Hall of Brass Gears",
                hint: "Cross the brass ferry and pull the lever (E) to power the counterweight lift.",
                movement: { preset: "standard", airAcceleration: 1180 },
                palette: { skyTop: "#2f1b15", skyMid: "#784225", skyLow: "#d29a57", beamColor: "rgba(255, 206, 130, 0.13)" },
                spawn: { x: 52, y: 444 },
                obelisk: { x: 874, y: 146 },
                platforms: [
                    { x: 0, y: 492, w: 320, h: 48, style: "floor", kind: "permanent" },
                    { x: 610, y: 492, w: 350, h: 48, style: "floor", kind: "permanent" },
                    { x: 185, y: 426, w: 84, h: 18, oneWay: true, kind: "narrow" },
                    { x: 35, y: 376, w: 150, h: 20, oneWay: true, kind: "elevated" },
                    { x: 220, y: 302, w: 130, h: 20, oneWay: true, kind: "elevated" },
                    { x: 755, y: 250, w: 195, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 416, y: 334, w: 68, h: 16, oneWay: true }
                ],
                movingPlatforms: [
                    { x: 335, y: 470, w: 96, h: 18, endX: 498, endY: 470, speed: 84, chronosFreeze: true, kind: "moving" },
                    { x: 636, y: 432, w: 94, h: 18, endX: 636, endY: 258, speed: 86, requiresChannel: "liftA", chronosFreeze: true, kind: "gear_controlled" }
                ],
                levers: [
                    { x: 74, y: 340, channel: "liftA" }
                ],
                shards: [
                    { x: 454, y: 418 },
                    { x: 274, y: 260 },
                    { x: 800, y: 208 }
                ],
                hazards: [
                    { x: 320, y: 516, w: 290, h: 24, kind: "sandpit" }
                ],
                gears: [
                    { x: 683, y: 235, radius: 44, speed: 1.05, requiresChannel: "liftA", chronosFreeze: true },
                    { x: 740, y: 278, radius: 28, speed: -1.65, requiresChannel: "liftA", chronosFreeze: true },
                    { x: 465, y: 500, radius: 38, speed: 0.8, chronosFreeze: true }
                ],
                pillars: [
                    { x: 18, y: 170, h: 322 },
                    { x: 924, y: 272, h: 220 }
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
                        { x: 40, y: 195, w: 280, h: 297, archCount: 2, topColor: "#84502b", bottomColor: "#432412" },
                        { x: 625, y: 175, w: 295, h: 317, archCount: 2, topColor: "#7e4b28", bottomColor: "#3e2010" }
                    ],
                    monoliths: [
                        { x: 628, y: 265, w: 58, h: 227, taper: 0.84, runeColor: "rgba(247, 198, 114, 0.45)" }
                    ],
                    staircases: [
                        { x: 180, y: 426, w: 84, h: 66, steps: 6, dir: "right" },
                        { x: 742, y: 420, w: 96, h: 72, steps: 6, dir: "left" }
                    ],
                    brokenStructures: [
                        { x: 256, y: 468, w: 52, h: 24, angle: 0.04 },
                        { x: 646, y: 146, w: 72, h: 28, angle: -0.04 }
                    ],
                    mechanicals: [
                        { kind: "astrolabe", x: 683, y: 235, r: 62 },
                        { kind: "chain", x: 646, y: 185, h: 250 },
                        { kind: "chain", x: 720, y: 185, h: 250 },
                        { kind: "conduit", x: 112, y: 392, w: 24, h: 100 }
                    ],
                    inscriptions: [
                        { kind: "frieze", x: 660, y: 194, count: 8, glow: false },
                        { kind: "sundial", x: 182, y: 245, r: 38, glow: true }
                    ],
                    midPillars: [
                        { x: 280, y: 240, w: 30, h: 252, broken: true },
                        { x: 760, y: 272, w: 30, h: 220, broken: false }
                    ],
                    sandDrifts: [
                        { x: 0, y: 494, w: 96, h: 18 },
                        { x: 830, y: 494, w: 130, h: 20 }
                    ],
                    foregroundRocks: [
                        { x: 4, y: 472, w: 42, h: 22 },
                        { x: 910, y: 466, w: 50, h: 28 }
                    ]
                }
            },

            // CHAMBER III: THE CHRONOS BRIDGE
            {
                roman: "III",
                name: "The Chronos Bridge",
                hint: "Press Shift or F for Chronos Pulse: solidify sand-bridges and freeze timed gates.",
                movement: { preset: "agile" },
                palette: { skyTop: "#202330", skyMid: "#5b4232", skyLow: "#cb9c5e", beamColor: "rgba(130, 240, 232, 0.11)" },
                spawn: { x: 48, y: 444 },
                obelisk: { x: 874, y: 246 },
                platforms: [
                    { x: 0, y: 492, w: 230, h: 48, style: "floor", kind: "permanent" },
                    { x: 405, y: 492, w: 150, h: 48, style: "floor", kind: "permanent" },
                    { x: 740, y: 492, w: 220, h: 48, style: "floor", kind: "permanent" },
                    { x: 432, y: 416, w: 96, h: 18, oneWay: true, kind: "elevated" },
                    { x: 745, y: 422, w: 72, h: 16, oneWay: true, kind: "narrow" },
                    { x: 748, y: 350, w: 205, h: 20, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 584, y: 446, w: 66, h: 16, oneWay: true }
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
                    { x: 480, y: 380, radius: 42, speed: 0.75, chronosFreeze: true },
                    { x: 771, y: 358, radius: 30, speed: -1.1, requiresChannel: "vaultGate", chronosFreeze: true }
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
                        { kind: "frieze", x: 762, y: 232, count: 3, glow: true }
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

            // CHAMBER IV: TWIN SUNDIAL VAULT
            {
                roman: "IV",
                name: "Twin Sundial Vault",
                hint: "Push the stone cube onto the upper plate, pull the vault lever, and cross the Chronos bridge.",
                movement: { preset: "vault" },
                palette: { skyTop: "#2b1c26", skyMid: "#6f4134", skyLow: "#d9a05d", beamColor: "rgba(255, 214, 146, 0.13)" },
                spawn: { x: 46, y: 444 },
                obelisk: { x: 866, y: 111 },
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
                    { x: 418, y: 438, w: 66, h: 16, oneWay: true }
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
                    { x: 750, y: 456, channel: "liftB" }
                ],
                movingPlatforms: [
                    { x: 564, y: 424, w: 94, h: 18, endX: 564, endY: 222, speed: 88, requiresChannel: "liftB", chronosFreeze: true, kind: "gear_controlled" }
                ],
                chronosBridges: [
                    { x: 438, y: 220, w: 112, h: 16 }
                ],
                shards: [
                    { x: 200, y: 226 },
                    { x: 682, y: 446 },
                    { x: 354, y: 164 }
                ],
                hazards: [
                    { x: 365, y: 480, w: 175, h: 12, kind: "spikes" }
                ],
                gears: [
                    { x: 611, y: 230, radius: 42, speed: 0.9, requiresChannel: "liftB", chronosFreeze: true },
                    { x: 631, y: 360, radius: 32, speed: -1.1, requiresChannel: "sunGate", chronosFreeze: true }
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

            // CHAMBER V: SANCTUM OF THE GRAND OBELISK
            {
                roman: "V",
                name: "Sanctum of the Grand Obelisk",
                hint: "Align all levers, stone weights, and Chronos bridges to collect all 4 Shards and claim the Grand Obelisk.",
                movement: { preset: "master" },
                palette: { skyTop: "#191c2b", skyMid: "#5b3634", skyLow: "#d99d56", beamColor: "rgba(110, 238, 228, 0.14)" },
                spawn: { x: 46, y: 444 },
                obelisk: { x: 866, y: 121 },
                platforms: [
                    { x: 0, y: 492, w: 260, h: 48, style: "floor", kind: "permanent" },
                    { x: 700, y: 492, w: 260, h: 48, style: "floor", kind: "permanent" },
                    { x: 20, y: 406, w: 82, h: 18, oneWay: true, kind: "narrow" },
                    { x: 136, y: 332, w: 116, h: 18, oneWay: true, kind: "elevated" },
                    { x: 18, y: 252, w: 148, h: 20, kind: "permanent" },
                    { x: 342, y: 230, w: 252, h: 22, kind: "permanent" },
                    { x: 580, y: 198, w: 14, h: 32, kind: "permanent" }, // Stone bumper keeping block on plate
                    { x: 816, y: 225, w: 134, h: 22, kind: "permanent" }
                ],
                unstablePlatforms: [
                    { x: 175, y: 440, w: 66, h: 16, oneWay: true }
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
                    { x: 468, y: 315, radius: 54, speed: 0.65, chronosFreeze: true },
                    { x: 757, y: 230, radius: 38, speed: -1.1, requiresChannel: "eastLift", chronosFreeze: true },
                    { x: 746, y: 356, radius: 28, speed: 1.25, requiresChannel: "grandSeal", chronosFreeze: true }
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
