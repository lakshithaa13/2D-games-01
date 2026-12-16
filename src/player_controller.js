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
        groundAcceleration: 1920,
        airAcceleration: 1380,
        groundFriction: 2550,
        airFriction: 620,
        gravity: 1460,
        fallGravityMultiplier: 1.12,
        lowJumpGravityMultiplier: 1.45,
        maxFallSpeed: 780,
        jumpVelocity: -565,
        coyoteTime: 0.13,
        jumpBufferTime: 0.13,
        walkThreshold: 16,
        runThresholdRatio: 0.66
    },
    agile: {
        name: "Agile",
        maxSpeed: 262,
        groundAcceleration: 2100,
        airAcceleration: 1560,
        groundFriction: 2700,
        airFriction: 580,
        gravity: 1440,
        fallGravityMultiplier: 1.1,
        lowJumpGravityMultiplier: 1.42,
        maxFallSpeed: 760,
        jumpVelocity: -568,
        coyoteTime: 0.13,
        jumpBufferTime: 0.14,
        walkThreshold: 16,
        runThresholdRatio: 0.65
    },
    vault: {
        name: "Vault",
        maxSpeed: 244,
        groundAcceleration: 1880,
        airAcceleration: 1350,
        groundFriction: 2750,
        airFriction: 660,
        gravity: 1490,
        fallGravityMultiplier: 1.15,
        lowJumpGravityMultiplier: 1.48,
        maxFallSpeed: 800,
        jumpVelocity: -572,
        coyoteTime: 0.12,
        jumpBufferTime: 0.13,
        walkThreshold: 16,
        runThresholdRatio: 0.68
    },
    master: {
        name: "Master",
        maxSpeed: 256,
        groundAcceleration: 2050,
        airAcceleration: 1460,
        groundFriction: 2800,
        airFriction: 680,
        gravity: 1520,
        fallGravityMultiplier: 1.18,
        lowJumpGravityMultiplier: 1.52,
        maxFallSpeed: 820,
        jumpVelocity: -576,
        coyoteTime: 0.12,
        jumpBufferTime: 0.13,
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
        this.windForce = 0;
        this._stepDustCooldown = 0;
    }

    configure(movementConfig = {}) {
        this.config = PlayerController.resolveConfig(movementConfig);
    }

    update(dt, input, solids, bounds, audio, particles, windForce = 0) {
        const p = this.player;
        dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1 / 30) : 0;
        const cfg = this.config;
        this.windForce = windForce;

        p.wasOnGround = p.onGround;
        this.justLanded = false;

        // Carry player smoothly when standing on a moving platform
        window.CollisionSystem.applyMovingPlatformCarry(p);

        // 1. Horizontal input, acceleration, air control, friction & desert wind force
        const prevVx = p.vx;
        this._applyHorizontalMovement(dt, input, windForce);

        // 2. Coyote time, jump buffering & jump physics (with mild gust turbulence)
        this._applyJumpAndGravity(dt, input, audio, particles, windForce);

        // 3. Axis-separated collision resolution & horizontal boundary clamping
        p.x += ((prevVx + p.vx) * 0.5) * dt;
        window.CollisionSystem.resolveHorizontal(p, solids);
        if (bounds && typeof bounds.width === "number") {
            const maxX = Math.max(0, bounds.width - p.w);
            if (p.x < 0) {
                p.x = 0;
                if (p.vx < 0) p.vx = 0;
            } else if (p.x > maxX) {
                p.x = maxX;
                if (p.vx > 0) p.vx = 0;
            }
        }

        const prevBottom = p.y + p.h;
        const preLandingVy = p.vy;
        p.y += p.vy * dt;
        window.CollisionSystem.resolveVertical(p, solids, prevBottom);

        // Explicit ground probe fallback for moving/descended platforms
        if (!p.onGround && p.vy >= 0) {
            const support = window.CollisionSystem.detectGround(p, solids);
            if (support && p.vy === 0) {
                p.onGround = true;
                p.groundPlatform = support;
            }
        }

        // 4. Keep character inside playable chamber bounds (top & sides)
        const fellBelowWorld = window.CollisionSystem.resolveScreenBounds(p, bounds);

        // 5. Ground, landing & falling detection
        this._updateVerticalStates(dt, preLandingVy, audio, particles);

        // 6. Synchronize character animations, running dust & wind-affected scarf trail
        this._syncAnimations(dt, windForce, particles);

        return fellBelowWorld;
    }

    _applyHorizontalMovement(dt, input, windForce = 0) {
        const p = this.player;
        const cfg = this.config;

        const left = input.isAnyDown(["ArrowLeft", "KeyA"]);
        const right = input.isAnyDown(["ArrowRight", "KeyD"]);
        const dir = (right ? 1 : 0) - (left ? 1 : 0);

        const accel = p.onGround ? cfg.groundAcceleration : cfg.airAcceleration;
        const friction = p.onGround ? cfg.groundFriction : cfg.airFriction;
        const windInfluence = p.onGround ? 0.45 : 0.90;
        const windAccel = windForce * windInfluence;

        if (dir !== 0) {
            p.facing = dir;
            // Keep facing direction consistent with horizontal movement
            if (p.vx === 0) {
                p.vx = 0;
            }
            // Balanced tailwind boost vs gentle headwind cap so all gaps stay achievable
            const sameDir = windForce !== 0 && Math.sign(windForce) === dir;
            const oppDir = windForce !== 0 && Math.sign(windForce) !== dir;
            const speedDelta = sameDir
                ? Math.min(42, Math.abs(windForce) * 0.16)
                : oppDir
                    ? -Math.min(36, Math.abs(windForce) * 0.14)
                    : 0;
            const effectiveMax = Math.max(175, cfg.maxSpeed + speedDelta);
            const targetVx = dir * effectiveMax;

            // Extra traction when braking/reversing direction; smooth exponential settle near top speed
            const reversing = p.vx !== 0 && Math.sign(p.vx) !== dir;
            const turnMultiplier = reversing ? (p.onGround ? 1.85 : 1.55) : 1.0;
            const effectiveAccel = accel * turnMultiplier;
            const nextVx = p.vx + (dir * effectiveAccel + windAccel) * dt;

            if (!reversing && Math.abs(nextVx) > effectiveMax * 0.82 && Math.sign(nextVx) === dir) {
                const blend = 1 - Math.exp(-(p.onGround ? 18 : 13) * dt);
                p.vx += (targetVx - p.vx) * blend;
            } else {
                p.vx = nextVx;
            }

            if (Math.abs(p.vx) > effectiveMax && Math.sign(p.vx) === dir) {
                p.vx = targetVx;
            }
        } else if (p.onGround && Math.abs(windForce) > 175) {
            // Strong desert gusts overcome boot traction and slide a stationary explorer
            const excess = Math.abs(windForce) - 165;
            const targetDrift = Math.sign(windForce) * Math.min(72, excess * 0.95);
            p.vx += (targetDrift - p.vx) * Math.min(1, dt * 4.5);
        } else {
            const drop = friction * dt;
            const damp = Math.exp(-(p.onGround ? 12 : 3.2) * dt);
            const linearStop = Math.abs(p.vx) <= drop ? 0 : p.vx - Math.sign(p.vx) * drop;
            const smoothStop = p.vx * damp;
            p.vx = Math.abs(linearStop) < Math.abs(smoothStop) ? linearStop : smoothStop;
            if (Math.abs(p.vx) < 6) {
                p.vx = 0;
            }

            // Airborne gusts accelerate the explorer freely through mid-air
            if (!p.onGround && Math.abs(windAccel) > 12) {
                p.vx += windAccel * dt;
                const driftCap = 138;
                if (Math.abs(p.vx) > driftCap) {
                    p.vx = Math.sign(p.vx) * driftCap;
                }
            }
            // Apply a final horizontal speed safety limit
            const maxAllowedSpeed = cfg.maxSpeed + 80;
            p.vx = Math.max(-maxAllowedSpeed, Math.min(maxAllowedSpeed, p.vx));
        }
    }

    _applyJumpAndGravity(dt, input, audio, particles, windForce = 0) {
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
            if (particles) {
                particles.emitSandBurst(p.x + p.w * 0.5, p.y + p.h, 7);
                if (typeof particles.emitJumpRing === "function") {
                    particles.emitJumpRing(p.x + p.w * 0.5, p.y + p.h - 1);
                }
            }
        }

        // Apply tuned gravity (apex hang-time + strong-gust lift keep every jump crisp and achievable)
        const jumpHeld = input.isAnyDown(["Space", "KeyW", "ArrowUp"]);
        let gravityScale = 1;
        // Smooth gravity transition near jump apex
        if (Math.abs(p.vy) < 45 && !p.onGround) {
            gravityScale = Math.min(gravityScale, 0.92);
        }
        if (!p.onGround && Math.abs(p.vy) < 75 && jumpHeld) {
            gravityScale = 0.88;
        } else if (p.vy > 0) {
            gravityScale = cfg.fallGravityMultiplier;
        } else if (p.vy < -180 && !jumpHeld) {
            gravityScale = cfg.lowJumpGravityMultiplier;
        }
        if (Math.abs(windForce) > 130) {
            gravityScale *= Math.max(0.93, 1 - (Math.abs(windForce) - 130) * 0.0004);
        }

        p.vy = Math.min(cfg.maxFallSpeed, p.vy + cfg.gravity * gravityScale * dt);
    }

    _updateVerticalStates(dt, preLandingVy, audio, particles) {
        const p = this.player;
        // Reset vertical velocity after landing
        if (p.onGround && p.vy > 0) {
            p.vy = 0;
        }
        const landing = window.CollisionSystem.detectLanding(p.wasOnGround, p.onGround, preLandingVy, 95);

        if (landing.landed) {
            this.justLanded = true;
            this.isJumping = false;
            this.isFalling = false;
            this.airTime = 0;
            if (landing.hardImpact) {
                p.animController.triggerLand();
                if (audio) audio.playLand();
                if (particles) {
                    particles.emitSandBurst(p.x + p.w * 0.5, p.y + p.h, 6);
                    if (typeof particles.emitJumpRing === "function") {
                        particles.emitJumpRing(p.x + p.w * 0.5, p.y + p.h - 1, "rgba(235, 192, 128, 0.62)");
                    }
                }
            }
        } else if (!p.onGround) {
            this.airTime += dt;
            this.isFalling = window.CollisionSystem.detectFalling(p.onGround, p.vy);
            this.isJumping = !this.isFalling;
        } else {
            this.isJumping = false;
            this.isFalling = false;
            this.airTime = 0;
        }
    }

    _syncAnimations(dt, windForce = 0, particles = null) {
        const p = this.player;
        const cfg = this.config;
        const speed = Math.abs(p.vx);
        const runThreshold = cfg.maxSpeed * cfg.runThresholdRatio;

        const animationSpeed = speed > cfg.walkThreshold ? 1.5 : 1;
        p.animTime += dt * animationSpeed;

        p.animController.update(dt, {
            vx: p.vx,
            vy: p.vy,
            onGround: p.onGround,
            pushing: p.pushing,
            windForce,
            walkThreshold: cfg.walkThreshold,
            runThreshold
        });
        this.movementState = p.animController.state;

        this._stepDustCooldown = Math.max(0, this._stepDustCooldown - dt);
        if (particles && p.onGround && speed > runThreshold && this._stepDustCooldown === 0) {
            particles.emitSandBurst(p.x + p.w * 0.5 - p.facing * 6, p.y + p.h, 1);
            this._stepDustCooldown = 0.2;
        }

        // Smooth scarf trail anchored to shoulders & billowing in desert wind
        const anchorX = p.x + p.w * 0.5 - p.facing * 4;
        const anchorY = p.y + 15;
        if (!Array.isArray(p.scarfPoints) || p.scarfPoints.length < 2 || !p.scarfPoints[0]) {
            return;
        }
        const windBias = Math.max(-8, Math.min(8, (windForce / 240) * 6.5));
        const flutterBoost = 1 + Math.min(1.6, Math.abs(windForce) / 140);
        p.scarfPoints[0].x = anchorX;
        p.scarfPoints[0].y = anchorY;
        for (let i = 1; i < p.scarfPoints.length; i++) {
            const prev = p.scarfPoints[i - 1];
            const curr = p.scarfPoints[i];
            // Skip invalid scarf segments safely
            if (!prev || !curr) {
                continue;
            }
            const stepOffset = Math.abs(windForce) > 75 ? windBias : (-p.facing * 5.5 + windBias * 0.5);
            const targetX = prev.x + stepOffset;
            const targetY = prev.y + 1.1 + Math.sin(p.animTime * 6 * flutterBoost + i * 0.9) * (1.1 * flutterBoost);
            curr.x += (targetX - curr.x) * Math.min(1, dt * 16);
            curr.y += (targetY - curr.y) * Math.min(1, dt * 16);
        }
    }
}

window.MOVEMENT_PRESETS = MOVEMENT_PRESETS;
window.PlayerController = PlayerController;
