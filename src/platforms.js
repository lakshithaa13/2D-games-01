/**
 * Modular Platform System (Logic & State Only — Zero Rendering)
 *
 * Supports all 6 platform types across all five levels:
 *   1. permanent       - Fixed foundational sandstone floors & blocks
 *   2. elevated        - Raised temple ledges (often one-way jump-through)
 *   3. narrow          - Compact stepping plinths requiring precise footing
 *   4. unstable        - Cracked sandstone tiles that crumble shortly after contact and reform
 *   5. moving          - Autonomous oscillating sandstone/brass ferries
 *   6. gear_controlled - Mechanism-driven lifts powered by levers, plates & interlocking gears
 */

const PLATFORM_TYPES = Object.freeze({
    PERMANENT: "permanent",
    ELEVATED: "elevated",
    NARROW: "narrow",
    UNSTABLE: "unstable",
    MOVING: "moving",
    GEAR_CONTROLLED: "gear_controlled"
});

class Platform {
    constructor({ x, y, w, h, oneWay = false, style = "sandstone", kind = null }) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.oneWay = oneWay;
        this.style = style;
        this.kind = kind || (style === "floor" ? PLATFORM_TYPES.PERMANENT : (w <= 88 ? PLATFORM_TYPES.NARROW : PLATFORM_TYPES.ELEVATED));
        this.solid = true;
        this.dx = 0;
        this.dy = 0;
    }
}

const UNSTABLE_STATES = Object.freeze({
    STABLE: "stable",
    TRIGGERED: "triggered",
    CRACKING: "cracking",
    CRUMBLING: "crumbling",
    COLLAPSED: "collapsed",
    REGENERATING: "regenerating"
});

class UnstablePlatform {
    constructor({
        x,
        y,
        w = 68,
        h = 16,
        oneWay = true,
        collapseDurationMs = 2000,
        collapsedDurationMs = 1800,
        regenerateDurationMs = 600,
        chronosFreeze = false
    }) {
        this.x = x;
        this.y = y;
        this.baseX = x;
        this.baseY = y;
        this.w = w;
        this.h = h;
        this.oneWay = oneWay;
        this.kind = PLATFORM_TYPES.UNSTABLE;

        this.collapseDurationMs = collapseDurationMs;
        this.collapsedDurationMs = collapsedDurationMs;
        this.regenerateDurationMs = regenerateDurationMs;
        this.chronosFreeze = chronosFreeze;

        this.solid = true;
        this.state = UNSTABLE_STATES.STABLE;
        this.elapsedMs = 0;
        this.remainingMs = collapseDurationMs;
        this.phaseTimerMs = 0;
        this.crackIntensity = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
        this.alpha = 1;
        this.dx = 0;
        this.dy = 0;

        this.fallingStones = [];
        this._stoneSpawnAccumMs = 0;
    }

    update(dt, player, chronosActive, particles) {
        const dtMs = dt * 1000;
        this._updateFallingStones(dt);

        const standingOn =
            this.solid &&
            player &&
            player.onGround &&
            player.groundPlatform === this;

        if (this.state === UNSTABLE_STATES.STABLE) {
            this.solid = true;
            this.alpha = 1;
            this.crackIntensity = 0;
            this.elapsedMs = 0;
            this.remainingMs = this.collapseDurationMs;
            this.shakeOffsetX = 0;
            this.shakeOffsetY = 0;

            if (standingOn) {
                this.state = UNSTABLE_STATES.TRIGGERED;
                this.elapsedMs = 0;
                this.remainingMs = this.collapseDurationMs;
                this.crackIntensity = 0.12;
                this._spawnStoneBurst(3, 45);
                if (particles) {
                    particles.emitSandBurst(this.x + this.w * 0.5, this.y + this.h, 5);
                }
            }
            return;
        }

        if (
            this.state === UNSTABLE_STATES.TRIGGERED ||
            this.state === UNSTABLE_STATES.CRACKING ||
            this.state === UNSTABLE_STATES.CRUMBLING
        ) {
            if (!(this.chronosFreeze && chronosActive)) {
                this.elapsedMs += dtMs;
                this.remainingMs = Math.max(0, this.collapseDurationMs - this.elapsedMs);
            }

            const progress = Math.min(1, this.elapsedMs / this.collapseDurationMs);

            if (this.elapsedMs + 0.001 >= this.collapseDurationMs) {
                // Exact 2000ms collapse: remove from collision detection
                this.state = UNSTABLE_STATES.COLLAPSED;
                this.solid = false;
                this.phaseTimerMs = this.collapsedDurationMs;
                this.crackIntensity = 1;
                this.shakeOffsetX = 0;
                this.shakeOffsetY = 0;
                this._spawnStoneBurst(10, 120);
                if (particles) {
                    particles.emitSandBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 12);
                }
                if (player && player.groundPlatform === this) {
                    player.onGround = false;
                    player.groundPlatform = null;
                }
                return;
            }

            if (this.elapsedMs >= 1300) {
                this.state = UNSTABLE_STATES.CRUMBLING;
                this.crackIntensity = 0.72 + ((this.elapsedMs - 1300) / 700) * 0.28;
                const tremor = 1.6 + progress * 1.8;
                this.shakeOffsetX = (Math.random() - 0.5) * tremor * 2;
                this.shakeOffsetY = (Math.random() - 0.5) * tremor;

                this._stoneSpawnAccumMs += dtMs;
                if (this._stoneSpawnAccumMs >= 95) {
                    this._stoneSpawnAccumMs = 0;
                    this._spawnStoneBurst(2, 65);
                    if (particles) {
                        particles.emitSandBurst(this.x + Math.random() * this.w, this.y + this.h, 2);
                    }
                }
            } else if (this.elapsedMs >= 250) {
                this.state = UNSTABLE_STATES.CRACKING;
                this.crackIntensity = 0.15 + ((this.elapsedMs - 250) / 1050) * 0.57;
                this.shakeOffsetX = (Math.random() - 0.5) * 1.1;
                this.shakeOffsetY = 0;

                this._stoneSpawnAccumMs += dtMs;
                if (this._stoneSpawnAccumMs >= 210) {
                    this._stoneSpawnAccumMs = 0;
                    this._spawnStoneBurst(1, 35);
                }
            } else {
                this.state = UNSTABLE_STATES.TRIGGERED;
                this.crackIntensity = 0.12 + (this.elapsedMs / 250) * 0.05;
                this.shakeOffsetX = (Math.random() - 0.5) * 0.6;
                this.shakeOffsetY = 0;
            }
            return;
        }

        if (this.state === UNSTABLE_STATES.COLLAPSED) {
            this.solid = false;
            this.alpha = 0.18;
            this.phaseTimerMs -= dtMs;
            if (this.phaseTimerMs <= 0) {
                this.state = UNSTABLE_STATES.REGENERATING;
                this.phaseTimerMs = this.regenerateDurationMs;
            }
            return;
        }

        if (this.state === UNSTABLE_STATES.REGENERATING) {
            this.solid = false;
            this.phaseTimerMs -= dtMs;
            const regenProgress = 1 - Math.max(0, this.phaseTimerMs) / this.regenerateDurationMs;
            this.alpha = 0.22 + regenProgress * 0.78;
            this.crackIntensity = (1 - regenProgress) * 0.4;
            if (this.phaseTimerMs <= 0) {
                this.state = UNSTABLE_STATES.STABLE;
                this.solid = true;
                this.alpha = 1;
                this.crackIntensity = 0;
                this.elapsedMs = 0;
                this.remainingMs = this.collapseDurationMs;
                if (particles) {
                    particles.emitSandBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 6);
                }
            }
        }
    }

    _spawnStoneBurst(count, spreadSpeed) {
        for (let i = 0; i < count; i++) {
            this.fallingStones.push({
                x: this.baseX + 6 + Math.random() * Math.max(8, this.w - 12),
                y: this.baseY + this.h - 2,
                vx: (Math.random() - 0.5) * spreadSpeed,
                vy: 25 + Math.random() * 65,
                size: 3.2 + Math.random() * 4.2,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 7,
                life: 0.65 + Math.random() * 0.35,
                maxLife: 1.0,
                tint: i % 2 === 0 ? "#c88d4d" : "#8b5629"
            });
        }
    }

    _updateFallingStones(dt) {
        for (let i = this.fallingStones.length - 1; i >= 0; i--) {
            const s = this.fallingStones[i];
            s.life -= dt;
            if (s.life <= 0) {
                this.fallingStones.splice(i, 1);
                continue;
            }
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vy += 460 * dt;
            s.rot += s.vRot * dt;
        }
    }
}

class MovingPlatform {
    constructor({
        x,
        y,
        w,
        h,
        endX,
        endY,
        speed = 75,
        chronosFreeze = true,
        requiresChannel = null,
        kind = null,
        oneWay = false
    }) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.endX = endX;
        this.endY = endY;
        this.speed = speed;
        this.chronosFreeze = chronosFreeze;
        this.requiresChannel = requiresChannel;
        this.kind = kind || (requiresChannel ? PLATFORM_TYPES.GEAR_CONTROLLED : PLATFORM_TYPES.MOVING);
        this.solid = true;
        this.oneWay = Boolean(oneWay);
        this.dx = 0;
        this.dy = 0;
        this.progress = 0;
        this.direction = 1;
        this.frozen = false;
        this.powered = !requiresChannel;
        this.freezeToChannel = arguments[0].freezeToChannel || null;
        this.freezeInPlace = Boolean(arguments[0].freezeInPlace);
        this.frozenY = arguments[0].frozenY ?? null;
        this.frozenX = arguments[0].frozenX ?? null;
    }

    update(dt, chronosActive, channels) {
        const prevX = this.x;
        const prevY = this.y;
        this.dx = 0;
        this.dy = 0;

        // Gear-freeze boarding platform: freezes in place (timing puzzle) or locks to safe coordinates
        if (this.freezeToChannel) {
            const isLocked = chronosActive || channels.has(this.freezeToChannel);
            this.powered = isLocked;
            if (isLocked) {
                this.frozen = true;
                if (!this.freezeInPlace) {
                    const targetX = this.frozenX !== null ? this.frozenX : this.startX;
                    const targetY = this.frozenY !== null ? this.frozenY : this.startY;
                    this.x += (targetX - this.x) * Math.min(1, dt * 12);
                    this.y += (targetY - this.y) * Math.min(1, dt * 12);
                    this.dx = this.x - prevX;
                    this.dy = this.y - prevY;
                }
                return;
            }
        }

        this.powered = !this.requiresChannel || channels.has(this.requiresChannel);
        if (!this.powered) {
            this.frozen = true;
            return;
        }

        if (this.chronosFreeze && chronosActive) {
            this.frozen = true;
            return;
        }
        this.frozen = false;

        const dist = Math.hypot(this.endX - this.startX, this.endY - this.startY);
        if (dist < 1) return;

        this.progress += (this.speed / dist) * this.direction * dt;
        if (this.progress >= 1) {
            this.progress = 1;
            this.direction = -1;
        } else if (this.progress <= 0) {
            this.progress = 0;
            this.direction = 1;
        }

        const eased = 0.5 - 0.5 * Math.cos(this.progress * Math.PI);
        this.x = this.startX + (this.endX - this.startX) * eased;
        this.y = this.startY + (this.endY - this.startY) * eased;
        this.dx = this.x - prevX;
        this.dy = this.y - prevY;
    }
}

window.PLATFORM_TYPES = PLATFORM_TYPES;
window.UNSTABLE_STATES = UNSTABLE_STATES;
window.PlatformSystem = {
    Platform,
    UnstablePlatform,
    MovingPlatform
};
