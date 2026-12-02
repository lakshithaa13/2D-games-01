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

class UnstablePlatform {
    constructor({ x, y, w = 68, h = 16, oneWay = true, crumbleDelay = 0.8, respawnDelay = 2.0 }) {
        this.x = x;
        this.y = y;
        this.baseX = x;
        this.baseY = y;
        this.w = w;
        this.h = h;
        this.oneWay = oneWay;
        this.kind = PLATFORM_TYPES.UNSTABLE;
        this.crumbleDelay = crumbleDelay;
        this.respawnDelay = respawnDelay;

        this.solid = true;
        this.state = "intact"; // intact | shaking | collapsed
        this.timer = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
        this.alpha = 1;
        this.dx = 0;
        this.dy = 0;
    }

    update(dt, player, chronosActive, particles) {
        const standingOn =
            this.solid &&
            player.onGround &&
            player.groundPlatform === this;

        if (this.state === "intact") {
            this.alpha = 1;
            this.shakeOffsetX = 0;
            this.shakeOffsetY = 0;
            if (standingOn) {
                this.state = "shaking";
                this.timer = this.crumbleDelay;
            }
        } else if (this.state === "shaking") {
            if (!chronosActive) {
                this.timer -= dt;
                const intensity = 1.8 * (1 - Math.max(0, this.timer) / this.crumbleDelay) + 0.7;
                this.shakeOffsetX = (Math.random() - 0.5) * intensity * 2;
                this.shakeOffsetY = (Math.random() - 0.5) * intensity;
                if (particles && Math.random() < dt * 16) {
                    particles.emitSandBurst(this.x + Math.random() * this.w, this.y + this.h, 1);
                }
            } else {
                this.shakeOffsetX = 0;
                this.shakeOffsetY = 0;
            }

            if (this.timer <= 0) {
                this.state = "collapsed";
                this.solid = false;
                this.timer = this.respawnDelay;
                this.shakeOffsetX = 0;
                this.shakeOffsetY = 0;
                if (particles) {
                    particles.emitSandBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 10);
                }
            }
        } else if (this.state === "collapsed") {
            this.alpha = Math.max(0.16, 1 - this.timer / this.respawnDelay);
            if (!chronosActive) {
                this.timer -= dt;
            }
            if (this.timer <= 0) {
                this.state = "intact";
                this.solid = true;
                this.alpha = 1;
            }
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
        kind = null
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
        this.oneWay = false;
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
window.PlatformSystem = {
    Platform,
    UnstablePlatform,
    MovingPlatform
};
