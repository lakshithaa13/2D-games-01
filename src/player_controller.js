/**
 * Configurable 2D Player Movement Controller for "Obelisk: Sands of Time"
 *
 * Implements:
 *   - Horizontal movement with acceleration & friction (ground + air)
 *   - Configurable gravity, variable jump height, coyote time & jump buffering
 *   - Ground, landing, and falling detection
 *   - Playable-bounds clamping
 *   - Smooth animation state synchronization (idle, walk, run, jump, fall, land)
 *   - Difficulty presets & per-level movement overrides
 */

const MOVEMENT_PRESETS = Object.freeze({
    standard: {
        name: "Standard",
        maxSpeed: 248,
        groundAcceleration: 1580,
        airAcceleration: 1120,
        groundFriction: 2100,
        airFriction: 460,
        gravity: 1460,
        fallGravityMultiplier: 1.12,
        lowJumpGravityMultiplier: 1.45,
        maxFallSpeed: 780,
        jumpVelocity: -565,
        coyoteTime: 0.12,
        jumpBufferTime: 0.12,
        walkThreshold: 16,
        runThresholdRatio: 0.66
    },
    agile: {
        name: "Agile",
        maxSpeed: 262,
        groundAcceleration: 1740,
        airAcceleration: 1320,
        groundFriction: 2250,
        airFriction: 420,
        gravity: 1440,
        fallGravityMultiplier: 1.1,
        lowJumpGravityMultiplier: 1.42,
        maxFallSpeed: 760,
        jumpVelocity: -568,
        coyoteTime: 0.12,
        jumpBufferTime: 0.13,
        walkThreshold: 16,
        runThresholdRatio: 0.65
    },
    vault: {
        name: "Vault",
        maxSpeed: 244,
        groundAcceleration: 1520,
        airAcceleration: 1080,
        groundFriction: 2350,
        airFriction: 520,
        gravity: 1490,
        fallGravityMultiplier: 1.15,
        lowJumpGravityMultiplier: 1.48,
        maxFallSpeed: 800,
        jumpVelocity: -572,
        coyoteTime: 0.11,
        jumpBufferTime: 0.12,
        walkThreshold: 16,
        runThresholdRatio: 0.68
    },
    master: {
        name: "Master",
        maxSpeed: 256,
        groundAcceleration: 1680,
        airAcceleration: 1180,
        groundFriction: 2400,
        airFriction: 540,
        gravity: 1520,
        fallGravityMultiplier: 1.18,
        lowJumpGravityMultiplier: 1.52,
        maxFallSpeed: 820,
        jumpVelocity: -576,
        coyoteTime: 0.095,
        jumpBufferTime: 0.11,
        walkThreshold: 16,
        runThresholdRatio: 0.66
    }
});

class PlayerController {
    static resolveConfig(overrides = {}) {
        const presetKey = overrides && overrides.preset ? overrides.preset : "standard";
        const base = MOVEMENT_PRESETS[presetKey] || MOVEMENT_PRESETS.standard;
        return { ...base, ...overrides };
    }

    constructor(player, movementConfig = {}) {
        this.player = player;
        this.config = PlayerController.resolveConfig(movementConfig);

        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.airTime = 0;
        this.justLanded = false;
        this.isFalling = false;
        this.isJumping = false;
        this.movementState = "idle";
    }

    configure(movementConfig = {}) {
        this.config = PlayerController.resolveConfig(movementConfig);
    }

    update(dt, input, solids, bounds, audio, particles) {
        const p = this.player;
        const cfg = this.config;

        p.wasOnGround = p.onGround;
        this.justLanded = false;

        // Carry player smoothly when standing on a moving platform
        if (p.onGround && p.groundPlatform && (p.groundPlatform.dx || p.groundPlatform.dy)) {
            p.x += p.groundPlatform.dx;
            p.y += p.groundPlatform.dy;
        }

        // 1. Horizontal input, acceleration, air control & friction
        this._applyHorizontalMovement(dt, input);

        // 2. Coyote time, jump buffering & jump physics
        this._applyJumpAndGravity(dt, input, audio, particles);

        // 3. Axis-separated collision resolution & ground detection
        p.x += p.vx * dt;
        window.CollisionSystem.resolveHorizontal(p, solids);

        const prevBottom = p.y + p.h;
        const preLandingVy = p.vy;
        p.y += p.vy * dt;
        window.CollisionSystem.resolveVertical(p, solids, prevBottom);

        // 4. Keep character inside playable chamber bounds (top & sides)
        const fellBelowWorld = this._enforcePlayableBounds(bounds);

        // 5. Ground, landing & falling detection
        this._updateVerticalStates(dt, preLandingVy, audio, particles);

        // 6. Synchronize character animations & scarf trail
        this._syncAnimations(dt);

        return fellBelowWorld;
    }

    _applyHorizontalMovement(dt, input) {
        const p = this.player;
        const cfg = this.config;

        const left = input.isAnyDown(["ArrowLeft", "KeyA"]);
        const right = input.isAnyDown(["ArrowRight", "KeyD"]);
        const dir = (right ? 1 : 0) - (left ? 1 : 0);

        const accel = p.onGround ? cfg.groundAcceleration : cfg.airAcceleration;
        const friction = p.onGround ? cfg.groundFriction : cfg.airFriction;

        if (dir !== 0) {
            p.facing = dir;
            // Apply extra responsiveness when reversing direction
            const reversing = p.vx !== 0 && Math.sign(p.vx) !== dir;
            const effectiveAccel = reversing ? accel * 1.45 : accel;
            p.vx += dir * effectiveAccel * dt;

            if (Math.abs(p.vx) > cfg.maxSpeed) {
                p.vx = dir * cfg.maxSpeed;
            }
        } else {
            const drop = friction * dt;
            if (Math.abs(p.vx) <= drop) {
                p.vx = 0;
            } else {
                p.vx -= Math.sign(p.vx) * drop;
            }
        }
    }

    _applyJumpAndGravity(dt, input, audio, particles) {
        const p = this.player;
        const cfg = this.config;

        if (p.onGround) {
            this.coyoteTimer = cfg.coyoteTime;
        } else {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }

        if (input.wasAnyPressed(["Space", "KeyW", "ArrowUp"])) {
            this.jumpBufferTimer = cfg.jumpBufferTime;
        } else {
            this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        }

        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
            p.vy = cfg.jumpVelocity;
            p.onGround = false;
            this.coyoteTimer = 0;
            this.jumpBufferTimer = 0;
            this.isJumping = true;
            this.isFalling = false;
            if (audio) audio.playJump();
            if (particles) particles.emitSandBurst(p.x + p.w * 0.5, p.y + p.h, 7);
        }

        // Apply tuned gravity (snappier fall & variable jump height when releasing jump early)
        const jumpHeld = input.isAnyDown(["Space", "KeyW", "ArrowUp"]);
        let gravityScale = 1;
        if (p.vy > 0) {
            gravityScale = cfg.fallGravityMultiplier;
        } else if (p.vy < -180 && !jumpHeld) {
            gravityScale = cfg.lowJumpGravityMultiplier;
        }

        p.vy = Math.min(cfg.maxFallSpeed, p.vy + cfg.gravity * gravityScale * dt);
    }

    _enforcePlayableBounds(bounds) {
        const p = this.player;
        if (p.x < 0) {
            p.x = 0;
            if (p.vx < 0) p.vx = 0;
        } else if (p.x + p.w > bounds.width) {
            p.x = bounds.width - p.w;
            if (p.vx > 0) p.vx = 0;
        }

        if (p.y < 0) {
            p.y = 0;
            if (p.vy < 0) p.vy = 0;
        }

        return p.y > bounds.height + 36;
    }

    _updateVerticalStates(dt, preLandingVy, audio, particles) {
        const p = this.player;

        if (!p.wasOnGround && p.onGround) {
            this.justLanded = true;
            this.isJumping = false;
            this.isFalling = false;
            this.airTime = 0;
            if (preLandingVy >= 95) {
                p.animController.triggerLand();
                if (audio) audio.playLand();
                if (particles) particles.emitSandBurst(p.x + p.w * 0.5, p.y + p.h, 6);
            }
        } else if (!p.onGround) {
            this.airTime += dt;
            this.isJumping = p.vy <= 15;
            this.isFalling = p.vy > 15;
        } else {
            this.isJumping = false;
            this.isFalling = false;
            this.airTime = 0;
        }
    }

    _syncAnimations(dt) {
        const p = this.player;
        const cfg = this.config;
        const speed = Math.abs(p.vx);
        const runThreshold = cfg.maxSpeed * cfg.runThresholdRatio;

        p.animTime += dt * (speed > cfg.walkThreshold ? 1.5 : 1);

        p.animController.update(dt, {
            vx: p.vx,
            vy: p.vy,
            onGround: p.onGround,
            pushing: p.pushing,
            walkThreshold: cfg.walkThreshold,
            runThreshold
        });
        this.movementState = p.animController.state;

        // Smooth scarf trail anchored to shoulders
        const anchorX = p.x + p.w * 0.5 - p.facing * 4;
        const anchorY = p.y + 15;
        p.scarfPoints[0].x = anchorX;
        p.scarfPoints[0].y = anchorY;
        for (let i = 1; i < p.scarfPoints.length; i++) {
            const prev = p.scarfPoints[i - 1];
            const curr = p.scarfPoints[i];
            const targetX = prev.x - p.facing * 5.5;
            const targetY = prev.y + 1.4 + Math.sin(p.animTime * 6 + i) * 1.1;
            curr.x += (targetX - curr.x) * Math.min(1, dt * 16);
            curr.y += (targetY - curr.y) * Math.min(1, dt * 16);
        }
    }
}

window.MOVEMENT_PRESETS = MOVEMENT_PRESETS;
window.PlayerController = PlayerController;
