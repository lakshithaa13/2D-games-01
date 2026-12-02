/**
 * Dynamic Desert Wind System for "Obelisk: Sands of Time"
 *
 * Implements:
 *   - Wind direction (-1 West / Left, 0 Calm, +1 East / Right)
 *   - Wind intensity regimes: Calm, Gentle, Moderate, Strong
 *   - Timed wind phases with smooth ramp transitions
 *   - Horizontal wind force influencing player ground movement & air jump arcs
 *   - Visual desert atmosphere: moving sand particles, rolling dust clouds, blowing debris
 *   - HUD-ready state summary (direction indicator + intensity badge + phase timer)
 */

const WIND_TIERS = Object.freeze({
    calm: {
        key: "calm",
        label: "Calm",
        targetIntensity: 0.06,
        forceMultiplier: 0.0,
        sandCount: 8,
        dustCloudCount: 2,
        debrisRate: 0.0,
        badgeColor: "#cbb896"
    },
    gentle: {
        key: "gentle",
        label: "Gentle",
        targetIntensity: 0.34,
        forceMultiplier: 0.34,
        sandCount: 24,
        dustCloudCount: 4,
        debrisRate: 0.35,
        badgeColor: "#7de6da"
    },
    moderate: {
        key: "moderate",
        label: "Moderate",
        targetIntensity: 0.66,
        forceMultiplier: 0.66,
        sandCount: 48,
        dustCloudCount: 7,
        debrisRate: 0.9,
        badgeColor: "#f0b95b"
    },
    strong: {
        key: "strong",
        label: "Strong",
        targetIntensity: 1.0,
        forceMultiplier: 1.0,
        sandCount: 78,
        dustCloudCount: 11,
        debrisRate: 1.75,
        badgeColor: "#f27844"
    }
});

const DEFAULT_WIND_PHASES = [
    { tier: "calm", direction: 0, duration: 999 }
];

class DynamicWindSystem {
    constructor(config = {}) {
        const cfg = config || {};
        this.enabled = cfg.enabled !== false;
        this.baseMaxForce = cfg.baseMaxForce ?? 230;
        this.transitionDuration = Math.max(0.25, cfg.transitionDuration ?? 1.35);
        this.bounds = cfg.bounds || { width: 960, height: 540 };
        this.phases = Array.isArray(cfg.phases) && cfg.phases.length > 0
            ? cfg.phases.map((p) => ({
                tier: WIND_TIERS[p.tier] ? p.tier : "gentle",
                direction: p.direction === -1 ? -1 : (p.direction === 1 ? 1 : 0),
                duration: Math.max(0.5, p.duration ?? 6.0)
            }))
            : DEFAULT_WIND_PHASES.map((p) => ({ ...p }));

        this.phaseIndex = 0;
        this.phaseElapsed = 0;
        this.transitionTimer = 0;
        this.isTransitioning = false;

        const first = this._currentPhaseSpec();
        const firstTier = WIND_TIERS[first.tier];
        this.tier = first.tier;
        this.direction = first.direction;
        this.smoothedDirection = first.direction;
        this.intensity = firstTier.targetIntensity;
        this.targetIntensity = firstTier.targetIntensity;
        this.horizontalForce = first.direction * this.baseMaxForce * firstTier.forceMultiplier;
        this._fromForce = this.horizontalForce;
        this._toForce = this.horizontalForce;
        this._fromIntensity = this.intensity;
        this._toIntensity = this.targetIntensity;
        this._fromDir = this.smoothedDirection;
        this._toDir = first.direction;

        this.sandParticles = [];
        this.dustClouds = [];
        this.debris = [];
        this._debrisAccum = 0;
        this._playerKickAccum = 0;
        this.time = 0;

        this._seedAtmosphere();
    }

    _currentPhaseSpec() {
        return this.phases[this.phaseIndex % this.phases.length];
    }

    _seedAtmosphere() {
        const { width, height } = this.bounds;
        const spec = WIND_TIERS[this.tier] || WIND_TIERS.calm;
        for (let i = 0; i < Math.max(8, Math.round(spec.sandCount * 0.7)); i++) {
            this.sandParticles.push(this._makeSandParticle(Math.random() * width, Math.random() * height));
        }
        for (let i = 0; i < spec.dustCloudCount; i++) {
            this.dustClouds.push(this._makeDustCloud(Math.random() * width));
        }
    }

    _makeSandParticle(x, y) {
        const dirSign = Math.abs(this.smoothedDirection) > 0.1 ? Math.sign(this.smoothedDirection) : 1;
        const speedBase = 55 + this.intensity * 360;
        return {
            x,
            y,
            vx: dirSign * (speedBase * (0.75 + Math.random() * 0.6)),
            vy: -14 + Math.random() * 34,
            len: 4 + this.intensity * 14 + Math.random() * 6,
            thickness: 1 + Math.random() * 1.4,
            alpha: 0.22 + this.intensity * 0.45 + Math.random() * 0.18,
            color: Math.random() > 0.35 ? "#f4cc8a" : "#d99d56"
        };
    }

    _makeDustCloud(x = null) {
        const { width, height } = this.bounds;
        const dirSign = Math.abs(this.smoothedDirection) > 0.1 ? Math.sign(this.smoothedDirection) : 1;
        const spawnX = x !== null ? x : (dirSign > 0 ? -90 : width + 90);
        return {
            x: spawnX,
            y: 240 + Math.random() * (height - 270),
            r: 36 + Math.random() * 48,
            stretch: 1.55 + Math.random() * 0.85,
            speed: 24 + this.intensity * 110 + Math.random() * 28,
            alpha: 0.05 + this.intensity * 0.11,
            phase: Math.random() * Math.PI * 2
        };
    }

    _makeDebris() {
        const { width, height } = this.bounds;
        const dirSign = Math.abs(this.smoothedDirection) > 0.1 ? Math.sign(this.smoothedDirection) : 1;
        const kinds = ["chip", "leaf", "flake"];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        return {
            x: dirSign > 0 ? -18 : width + 18,
            y: 90 + Math.random() * (height - 135),
            vx: dirSign * (135 + this.intensity * 260 + Math.random() * 70),
            vy: -22 + Math.random() * 44,
            size: kind === "chip" ? 4.5 + Math.random() * 3.5 : 5 + Math.random() * 4,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 11,
            wobblePhase: Math.random() * Math.PI * 2,
            kind,
            tint: kind === "leaf" ? "#9c6d36" : (kind === "chip" ? "#b6793e" : "#e2af6a")
        };
    }

    setPhase(index) {
        const normalized = ((index % this.phases.length) + this.phases.length) % this.phases.length;
        this.phaseIndex = normalized;
        this.phaseElapsed = 0;

        const nextSpec = this._currentPhaseSpec();
        const tierSpec = WIND_TIERS[nextSpec.tier] || WIND_TIERS.calm;

        this.tier = nextSpec.tier;
        this.direction = nextSpec.direction;
        this.targetIntensity = tierSpec.targetIntensity;

        this._fromForce = this.horizontalForce;
        this._toForce = nextSpec.direction * this.baseMaxForce * tierSpec.forceMultiplier;
        this._fromIntensity = this.intensity;
        this._toIntensity = tierSpec.targetIntensity;
        this._fromDir = this.smoothedDirection;
        this._toDir = nextSpec.direction;

        this.transitionTimer = this.transitionDuration;
        this.isTransitioning = true;
    }

    update(dt, chronosActive = false, player = null, particles = null) {
        if (!this.enabled) return;
        this.time += dt;

        const phase = this._currentPhaseSpec();
        this.phaseElapsed += dt;

        // Advance to next wind phase once current duration finishes (when cycling multiple phases)
        if (this.phases.length > 1 && this.phaseElapsed >= phase.duration) {
            this.setPhase(this.phaseIndex + 1);
        }

        // Smooth ease-in-out wind transitions
        if (this.isTransitioning) {
            this.transitionTimer = Math.max(0, this.transitionTimer - dt);
            const rawT = 1 - this.transitionTimer / this.transitionDuration;
            const eased = rawT * rawT * (3 - 2 * rawT);

            this.horizontalForce = this._fromForce + (this._toForce - this._fromForce) * eased;
            this.intensity = this._fromIntensity + (this._toIntensity - this._fromIntensity) * eased;
            this.smoothedDirection = this._fromDir + (this._toDir - this._fromDir) * eased;

            if (this.transitionTimer <= 0) {
                this.isTransitioning = false;
                this.horizontalForce = this._toForce;
                this.intensity = this._toIntensity;
                this.smoothedDirection = this._toDir;
            }
        }

        const timeScale = chronosActive ? 0.48 : 1;
        this._updateAtmosphere(dt * timeScale);

        // Kick up sand near player's feet during moderate/strong gusts
        if (player && player.onGround && particles && this.intensity >= 0.45) {
            this._playerKickAccum += dt * (0.8 + this.intensity * 2.2);
            if (this._playerKickAccum >= 0.22) {
                this._playerKickAccum = 0;
                particles.emitSandBurst(player.x + player.w * 0.5, player.y + player.h - 2, 2);
            }
        }
    }

    _updateAtmosphere(dt) {
        const { width, height } = this.bounds;
        const tierSpec = WIND_TIERS[this.tier] || WIND_TIERS.calm;
        const dirSign = Math.abs(this.smoothedDirection) > 0.08
            ? Math.sign(this.smoothedDirection)
            : (this.direction !== 0 ? this.direction : 1);

        // Adjust moving sand particle pool to match current intensity
        const desiredSand = Math.round(tierSpec.sandCount * (0.65 + this.intensity * 0.45));
        while (this.sandParticles.length < desiredSand) {
            const edgeX = dirSign >= 0 ? -Math.random() * 40 : width + Math.random() * 40;
            this.sandParticles.push(this._makeSandParticle(edgeX, Math.random() * height));
        }
        if (this.sandParticles.length > desiredSand + 12) {
            this.sandParticles.length = desiredSand + 12;
        }

        const speedBoost = 40 + Math.abs(this.horizontalForce) * 1.45;
        for (let i = 0; i < this.sandParticles.length; i++) {
            const p = this.sandParticles[i];
            const targetVx = dirSign * (speedBoost * (0.7 + (i % 5) * 0.14));
            p.vx += (targetVx - p.vx) * Math.min(1, dt * 3.5);
            p.x += p.vx * dt;
            p.y += (p.vy + Math.sin(this.time * 4 + i) * 10) * dt;
            p.len = 4 + this.intensity * 15;
            p.alpha = 0.18 + this.intensity * 0.48;

            if (dirSign >= 0 && p.x > width + 30) {
                p.x = -20;
                p.y = Math.random() * height;
            } else if (dirSign < 0 && p.x < -30) {
                p.x = width + 20;
                p.y = Math.random() * height;
            }
            if (p.y < -10) p.y = height - 4;
            if (p.y > height + 10) p.y = 4;
        }

        // Maintain dust clouds
        while (this.dustClouds.length < tierSpec.dustCloudCount) {
            this.dustClouds.push(this._makeDustCloud());
        }
        if (this.dustClouds.length > tierSpec.dustCloudCount + 3) {
            this.dustClouds.length = tierSpec.dustCloudCount + 3;
        }
        for (let i = 0; i < this.dustClouds.length; i++) {
            const c = this.dustClouds[i];
            const driftSpeed = 16 + Math.abs(this.horizontalForce) * 0.55;
            c.x += dirSign * driftSpeed * dt;
            c.y += Math.sin(this.time * 1.4 + c.phase) * 6 * dt;
            c.alpha = 0.04 + this.intensity * 0.12;
            if (dirSign >= 0 && c.x - c.r * c.stretch > width + 40) {
                c.x = -c.r * c.stretch - 20;
                c.y = 220 + Math.random() * (height - 250);
            } else if (dirSign < 0 && c.x + c.r * c.stretch < -40) {
                c.x = width + c.r * c.stretch + 20;
                c.y = 220 + Math.random() * (height - 250);
            }
        }

        // Spawn & advance blowing debris during gentle/moderate/strong gusts
        if (Math.abs(this.horizontalForce) > 35 && tierSpec.debrisRate > 0) {
            this._debrisAccum += dt * tierSpec.debrisRate * 3.2;
            while (this._debrisAccum >= 1) {
                this._debrisAccum -= 1;
                if (this.debris.length < 28) {
                    this.debris.push(this._makeDebris());
                }
            }
        }
        for (let i = this.debris.length - 1; i >= 0; i--) {
            const d = this.debris[i];
            d.vx += (dirSign * (130 + this.intensity * 260) - d.vx) * Math.min(1, dt * 2.5);
            d.x += d.vx * dt;
            d.y += (d.vy + Math.sin(this.time * 6 + d.wobblePhase) * 28) * dt;
            d.rot += d.vRot * dt;
            if (d.x < -40 || d.x > width + 40 || d.y < -30 || d.y > height + 30) {
                this.debris.splice(i, 1);
            }
        }
    }

    getPlayerForce(chronosActive = false) {
        if (!this.enabled) return 0;
        return chronosActive ? this.horizontalForce * 0.45 : this.horizontalForce;
    }

    getSummary() {
        const spec = this._currentPhaseSpec();
        const tierSpec = WIND_TIERS[this.tier] || WIND_TIERS.calm;
        return {
            enabled: this.enabled,
            tier: this.tier,
            label: tierSpec.label,
            badgeColor: tierSpec.badgeColor,
            direction: this.direction,
            smoothedDirection: this.smoothedDirection,
            intensity: this.intensity,
            horizontalForce: this.horizontalForce,
            duration: spec.duration,
            remaining: Math.max(0, spec.duration - this.phaseElapsed),
            isTransitioning: this.isTransitioning
        };
    }

    renderBack(ctx) {
        if (!this.enabled) return;
        ctx.save();
        // Translucent layered desert dust clouds rolling behind mid/foreground ruins
        for (const c of this.dustClouds) {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.scale(c.stretch, 1);
            const grad = ctx.createRadialGradient(0, 0, c.r * 0.12, 0, 0, c.r);
            grad.addColorStop(0, `rgba(232, 180, 110, ${c.alpha.toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(196, 134, 72, ${(c.alpha * 0.52).toFixed(3)})`);
            grad.addColorStop(1, "rgba(196, 134, 72, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, c.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    renderFront(ctx) {
        if (!this.enabled) return;
        ctx.save();

        // Moving directional sand streaks
        for (const p of this.sandParticles) {
            const angle = Math.atan2(p.vy, p.vx);
            const dx = Math.cos(angle) * p.len;
            const dy = Math.sin(angle) * p.len;
            ctx.globalAlpha = Math.min(0.85, p.alpha);
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.thickness;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(p.x - dx, p.y - dy);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
        }

        // Tumbling blowing debris (sandstone chips, desert twigs/leaves, eroded flakes)
        for (const d of this.debris) {
            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(d.rot);
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = d.tint;
            ctx.strokeStyle = "rgba(42, 22, 10, 0.45)";
            ctx.lineWidth = 0.8;

            if (d.kind === "leaf") {
                ctx.beginPath();
                ctx.moveTo(-d.size, 0);
                ctx.quadraticCurveTo(0, -d.size * 0.55, d.size, 0);
                ctx.quadraticCurveTo(0, d.size * 0.55, -d.size, 0);
                ctx.fill();
                ctx.stroke();
            } else if (d.kind === "chip") {
                ctx.beginPath();
                ctx.moveTo(-d.size * 0.8, -d.size * 0.4);
                ctx.lineTo(d.size * 0.7, -d.size * 0.6);
                ctx.lineTo(d.size * 0.9, d.size * 0.45);
                ctx.lineTo(-d.size * 0.5, d.size * 0.7);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.moveTo(-d.size, -1.5);
                ctx.lineTo(d.size * 0.8, -2.5);
                ctx.lineTo(d.size, 2);
                ctx.lineTo(-d.size * 0.6, 2.2);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }

        ctx.restore();
    }
}

window.WIND_TIERS = WIND_TIERS;
window.DynamicWindSystem = DynamicWindSystem;
