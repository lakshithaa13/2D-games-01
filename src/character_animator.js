/**
 * Reusable 2D Character Animation Controller & Illustrated Explorer Renderer
 * Supports 9 articulated animations:
 *   idle, walk, run, jump, fall, land, interact, damage, victory
 */

const CHARACTER_ANIMS = Object.freeze({
    IDLE: "idle",
    WALK: "walk",
    RUN: "run",
    JUMP: "jump",
    FALL: "fall",
    LAND: "land",
    INTERACT: "interact",
    DAMAGE: "damage",
    VICTORY: "victory"
});

class CharacterAnimationController {
    constructor() {
        this.state = CHARACTER_ANIMS.IDLE;
        this.time = 0;
        this.oneShotTimer = 0;
        this.oneShotDuration = 0;
        this.lockedState = null;

        this.pose = {
            torsoTilt: 0,
            torsoBob: 0,
            headTilt: 0,
            frontLegAngle: 0,
            backLegAngle: 0,
            frontKneeBend: 0,
            backKneeBend: 0,
            frontArmAngle: 0.25,
            backArmAngle: -0.25,
            astrolabeRaise: 0,
            scaleX: 1,
            scaleY: 1,
            damageFlash: 0,
            victoryGlow: 0
        };
    }

    reset() {
        this.state = CHARACTER_ANIMS.IDLE;
        this.time = 0;
        this.oneShotTimer = 0;
        this.oneShotDuration = 0;
        this.lockedState = null;
        this.pose.damageFlash = 0;
        this.pose.victoryGlow = 0;
    }

    triggerLand() {
        if (this.lockedState) return;
        this.state = CHARACTER_ANIMS.LAND;
        this.oneShotDuration = 0.16;
        this.oneShotTimer = this.oneShotDuration;
        this.time = 0;
    }

    triggerInteract() {
        if (this.lockedState) return;
        this.state = CHARACTER_ANIMS.INTERACT;
        this.oneShotDuration = 0.34;
        this.oneShotTimer = this.oneShotDuration;
        this.time = 0;
    }

    triggerDamage(lock = true) {
        this.state = CHARACTER_ANIMS.DAMAGE;
        this.oneShotDuration = 0.52;
        this.oneShotTimer = this.oneShotDuration;
        this.lockedState = lock ? CHARACTER_ANIMS.DAMAGE : null;
        this.time = 0;
    }

    triggerVictory(lock = true) {
        this.state = CHARACTER_ANIMS.VICTORY;
        this.oneShotDuration = 1.2;
        this.oneShotTimer = this.oneShotDuration;
        this.lockedState = lock ? CHARACTER_ANIMS.VICTORY : null;
        this.time = 0;
    }

    update(dt, motion = null) {
        this.time += dt;

        if (this.lockedState) {
            this.state = this.lockedState;
            if (this.oneShotTimer > 0) {
                this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
            }
        } else if (this.oneShotTimer > 0) {
            this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
            if (this.oneShotTimer === 0) {
                this.state = this._resolveLocomotionState(motion);
                this.time = 0;
            }
        } else if (motion) {
            const next = this._resolveLocomotionState(motion);
            if (next !== this.state) {
                this.state = next;
                this.time = 0;
            }
        }

        const target = this._evaluatePose(this.state, this.time, motion);
        const blend = Math.min(1, dt * (this.state === CHARACTER_ANIMS.LAND ? 26 : 16));
        for (const key of Object.keys(this.pose)) {
            this.pose[key] += (target[key] - this.pose[key]) * blend;
        }
    }

    _resolveLocomotionState(motion) {
        if (!motion) return CHARACTER_ANIMS.IDLE;
        if (!motion.onGround) {
            return motion.vy > 15 ? CHARACTER_ANIMS.FALL : CHARACTER_ANIMS.JUMP;
        }
        const speed = Math.abs(motion.vx);
        const walkMin = motion.walkThreshold ?? 16;
        const runMin = motion.runThreshold ?? 165;
        if (speed > runMin && !motion.pushing) {
            return CHARACTER_ANIMS.RUN;
        }
        if (speed > walkMin) {
            return CHARACTER_ANIMS.WALK;
        }
        return CHARACTER_ANIMS.IDLE;
    }

    _evaluatePose(state, t, motion) {
        const base = {
            torsoTilt: 0,
            torsoBob: 0,
            headTilt: 0,
            frontLegAngle: 0.06,
            backLegAngle: -0.06,
            frontKneeBend: 0.04,
            backKneeBend: 0.04,
            frontArmAngle: 0.25,
            backArmAngle: -0.18,
            astrolabeRaise: 0,
            scaleX: 1,
            scaleY: 1,
            damageFlash: 0,
            victoryGlow: 0
        };

        const airLean = !motion ? 0 : Math.max(-0.18, Math.min(0.18, (motion.vx / 280) * 0.16));
        const windLean = !motion || !motion.windForce ? 0 : Math.max(-0.1, Math.min(0.1, (motion.windForce / 240) * 0.08));

        switch (state) {
            case CHARACTER_ANIMS.IDLE: {
                const breathe = Math.sin(t * 2.6);
                base.torsoBob = breathe * -1.1;
                base.torsoTilt = breathe * 0.018 + windLean;
                base.frontArmAngle = 0.22 + breathe * 0.04;
                base.backArmAngle = -0.15 - breathe * 0.03;
                return base;
            }

            case CHARACTER_ANIMS.WALK: {
                const phase = t * 7.8;
                const stride = Math.sin(phase);
                const lift = Math.abs(Math.cos(phase));
                base.torsoTilt = (motion && motion.pushing ? 0.22 : 0.08) + windLean * 0.6;
                base.torsoBob = -lift * 1.8;
                base.frontLegAngle = stride * 0.48;
                base.backLegAngle = -stride * 0.48;
                base.frontKneeBend = Math.max(0, -Math.cos(phase)) * 0.42;
                base.backKneeBend = Math.max(0, Math.cos(phase)) * 0.42;
                base.frontArmAngle = motion && motion.pushing ? -0.78 : -stride * 0.35 + 0.12;
                base.backArmAngle = motion && motion.pushing ? -0.65 : stride * 0.38;
                return base;
            }

            case CHARACTER_ANIMS.RUN: {
                const phase = t * 12.2;
                const stride = Math.sin(phase);
                base.torsoTilt = 0.2 + windLean * 0.5;
                base.headTilt = -0.08;
                base.torsoBob = -Math.abs(Math.sin(phase)) * 3.2;
                base.frontLegAngle = stride * 0.78;
                base.backLegAngle = -stride * 0.78;
                base.frontKneeBend = Math.max(0.1, -Math.cos(phase) * 0.65);
                base.backKneeBend = Math.max(0.1, Math.cos(phase) * 0.65);
                base.frontArmAngle = -stride * 0.58 + 0.15;
                base.backArmAngle = stride * 0.65 - 0.1;
                return base;
            }

            case CHARACTER_ANIMS.JUMP: {
                base.torsoTilt = 0.1 + airLean * 0.55;
                base.headTilt = -0.08;
                base.torsoBob = -2;
                base.frontLegAngle = -0.52;
                base.frontKneeBend = 0.75;
                base.backLegAngle = 0.38;
                base.backKneeBend = 0.24;
                base.frontArmAngle = -0.68;
                base.backArmAngle = 0.48;
                base.astrolabeRaise = 0.35;
                base.scaleX = 0.9;
                base.scaleY = 1.1;
                return base;
            }

            case CHARACTER_ANIMS.FALL: {
                const sway = Math.sin(t * 9) * 0.06;
                base.torsoTilt = -0.06 + airLean * 0.45;
                base.headTilt = 0.08;
                base.frontLegAngle = 0.34 + sway;
                base.frontKneeBend = 0.26;
                base.backLegAngle = -0.28 - sway;
                base.backKneeBend = 0.44;
                base.frontArmAngle = -0.95 + sway;
                base.backArmAngle = -0.75 - sway;
                return base;
            }

            case CHARACTER_ANIMS.LAND: {
                const progress = 1 - this.oneShotTimer / Math.max(0.01, this.oneShotDuration);
                const crouch = Math.sin(progress * Math.PI);
                base.torsoBob = 5.5 * crouch;
                base.torsoTilt = 0.18 * crouch;
                base.frontLegAngle = -0.36 * crouch;
                base.backLegAngle = 0.36 * crouch;
                base.frontKneeBend = 0.65 * crouch;
                base.backKneeBend = 0.65 * crouch;
                base.frontArmAngle = 0.55 * crouch;
                base.backArmAngle = 0.42 * crouch;
                base.scaleX = 1 + 0.16 * crouch;
                base.scaleY = 1 - 0.14 * crouch;
                return base;
            }

            case CHARACTER_ANIMS.INTERACT: {
                const progress = 1 - this.oneShotTimer / Math.max(0.01, this.oneShotDuration);
                const reach = Math.sin(progress * Math.PI);
                base.torsoTilt = 0.24 * reach;
                base.torsoBob = 1.5 * reach;
                base.frontArmAngle = -1.05 * reach;
                base.backArmAngle = 0.38 * reach;
                base.astrolabeRaise = 0.65 * reach;
                return base;
            }

            case CHARACTER_ANIMS.DAMAGE: {
                const recoil = Math.min(1, t * 5);
                const pulse = 0.55 + 0.45 * Math.sin(t * 22);
                base.torsoTilt = -0.36 * recoil;
                base.headTilt = -0.25 * recoil;
                base.torsoBob = 3 * recoil;
                base.frontLegAngle = -0.25 * recoil;
                base.backLegAngle = 0.35 * recoil;
                base.frontKneeBend = 0.4 * recoil;
                base.frontArmAngle = -1.25 * recoil;
                base.backArmAngle = 0.72 * recoil;
                base.scaleX = 1.08;
                base.scaleY = 0.92;
                base.damageFlash = pulse;
                return base;
            }

            case CHARACTER_ANIMS.VICTORY: {
                const lift = Math.min(1, t * 3.2);
                const hover = Math.sin(t * 3.5);
                base.torsoTilt = -0.06 * lift;
                base.headTilt = -0.14 * lift;
                base.torsoBob = -1.5 + hover * 1.2;
                base.frontLegAngle = 0.14;
                base.backLegAngle = -0.16;
                base.frontArmAngle = -2.25 * lift + hover * 0.05;
                base.backArmAngle = 0.32;
                base.astrolabeRaise = 1 * lift;
                base.victoryGlow = 0.75 + 0.25 * Math.sin(t * 4.5);
                return base;
            }

            default:
                return base;
        }
    }
}

class ExplorerCharacterRenderer {
    render(ctx, player, chronosActive) {
        const pose = player.animController ? player.animController.pose : new CharacterAnimationController().pose;
        const footX = player.x + player.w * 0.5;
        const footY = player.y + player.h;

        ctx.save();

        // Soft ground contact shadow
        const shadowWidth = 14 * pose.scaleX;
        ctx.fillStyle = "rgba(18, 9, 4, 0.42)";
        ctx.beginPath();
        ctx.ellipse(footX, footY + 1, shadowWidth, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flowing terracotta desert scarf tail (smooth quadratic spline trail)
        if (player.scarfPoints && player.scarfPoints.length > 1) {
            ctx.save();
            const pts = player.scarfPoints;
            const traceScarf = () => {
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length - 1; i++) {
                    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
                    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
                    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
                }
                const last = pts[pts.length - 1];
                ctx.lineTo(last.x, last.y);
            };
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "#521a11";
            ctx.lineWidth = 8;
            traceScarf();
            ctx.stroke();

            ctx.strokeStyle = "#c25437";
            ctx.lineWidth = 5.4;
            traceScarf();
            ctx.stroke();
            ctx.restore();
        }

        // Character root transform anchored at feet (46px canonical height)
        ctx.translate(footX, footY);
        ctx.scale(player.facing * pose.scaleX, pose.scaleY);

        // Victory / Chronos radiant aura behind character
        if (pose.victoryGlow > 0.05 || chronosActive) {
            const auraR = pose.victoryGlow > 0.05 ? 44 : 36;
            const aura = ctx.createRadialGradient(4, -26, 4, 4, -26, auraR);
            aura.addColorStop(0, pose.victoryGlow > 0.05 ? "rgba(168, 255, 248, 0.62)" : "rgba(120, 245, 238, 0.40)");
            aura.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(4, -26, auraR, 0, Math.PI * 2);
            ctx.fill();

            // Orbiting Chronos energy glyph ring
            ctx.save();
            ctx.strokeStyle = pose.victoryGlow > 0.05 ? "rgba(255, 224, 146, 0.55)" : "rgba(124, 252, 244, 0.45)";
            ctx.lineWidth = 1.4;
            ctx.setLineDash([7, 6]);
            ctx.beginPath();
            ctx.ellipse(2, -25, 21, 13, Math.sin(player.animTime * 1.4) * 0.25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        const hipY = -17 + pose.torsoBob;

        // 1. Back Leg & Cuffed Brown Leather Boot
        this._drawLeg(ctx, -3, hipY, pose.backLegAngle, pose.backKneeBend, "#a98758", "#4d2a15");

        // 2. Back Arm (partially behind torso)
        this._drawArm(ctx, -2, hipY - 14, pose.backArmAngle, "#cfb081", "#5a3219", false, 0);

        // 3. Torso Group (Exploration Backpack, Sand Tunic, Leather Belt & Satchel, Head & Keffiyeh)
        ctx.save();
        ctx.translate(0, hipY);
        ctx.rotate(pose.torsoTilt);

        // Small Exploration Backpack (on back, negative X)
        this._drawBackpack(ctx);

        // Sand-Colored Adventure Tunic
        const tunicGrad = ctx.createLinearGradient(-10, -18, 10, 4);
        tunicGrad.addColorStop(0, "#f7e6c4");
        tunicGrad.addColorStop(0.55, "#d8ba8a");
        tunicGrad.addColorStop(1, "#aa8554");
        ctx.fillStyle = tunicGrad;
        ctx.beginPath();
        ctx.moveTo(-8, -18);
        ctx.quadraticCurveTo(0, -20, 8, -18);
        ctx.lineTo(10, 4);
        ctx.quadraticCurveTo(0, 7, -10, 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#4d321c";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle woven tunic fold lines
        ctx.strokeStyle = "rgba(130, 92, 50, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-3, -14);
        ctx.lineTo(-4, 2);
        ctx.moveTo(4, -14);
        ctx.lineTo(5, 2);
        ctx.stroke();

        // Cross-Body Brown Leather Satchel Strap
        ctx.strokeStyle = "#5c3219";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-7, -17);
        ctx.lineTo(8, -2);
        ctx.stroke();
        ctx.fillStyle = "#e8b44c";
        ctx.beginPath();
        ctx.arc(0.5, -9.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Brown Leather Belt, Brass Buckle & Hip Pouch
        ctx.fillStyle = "#5a3118";
        ctx.beginPath();
        ctx.roundRect(-10, -4, 20, 5, 1.5);
        ctx.fill();
        ctx.strokeStyle = "#2b1508";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#f2c464";
        ctx.fillRect(0, -3.5, 4.5, 4);

        ctx.fillStyle = "#6e3d1e";
        ctx.beginPath();
        ctx.roundRect(-11, -1, 6, 7, 1.5);
        ctx.fill();
        ctx.stroke();

        // Head & Desert Keffiyeh Head Covering
        ctx.save();
        ctx.translate(0.5, -20);
        ctx.rotate(pose.headTilt);
        this._drawHeadAndCovering(ctx);
        ctx.restore();

        // 4. Front Leg (drawn ahead of tunic hem? No, leg starts at hip under tunic, so front leg goes right before front arm)
        ctx.restore(); // exit torso tilt briefly for front leg grounded cleanly at hipY

        this._drawLeg(ctx, 3, hipY, pose.frontLegAngle, pose.frontKneeBend, "#d9ba8b", "#63361c");

        // 5. Front Arm + Ancient Chronos Astrolabe (attached to shoulder in torso space)
        ctx.save();
        ctx.translate(0, hipY);
        ctx.rotate(pose.torsoTilt);
        this._drawArm(ctx, 3, -14, pose.frontArmAngle, "#f2ddb7", "#6b3b1e", true, pose.astrolabeRaise + (chronosActive ? 0.5 : 0));
        ctx.restore();

        // Damage flash & shockwave overlay
        if (pose.damageFlash > 0.05) {
            ctx.fillStyle = `rgba(255, 92, 64, ${0.42 * pose.damageFlash})`;
            ctx.beginPath();
            ctx.ellipse(0, -24, 17, 25, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    _drawBackpack(ctx) {
        ctx.save();
        // Rolled sand-colored canvas bedroll on top of pack
        ctx.fillStyle = "#caa36f";
        ctx.strokeStyle = "#4c2c15";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-17, -18, 10, 5, 2.5);
        ctx.fill();
        ctx.stroke();

        // Main brown leather backpack body
        const packGrad = ctx.createLinearGradient(-17, -14, -7, 0);
        packGrad.addColorStop(0, "#87502d");
        packGrad.addColorStop(1, "#492713");
        ctx.fillStyle = packGrad;
        ctx.beginPath();
        ctx.roundRect(-16, -14, 9, 14, 3);
        ctx.fill();
        ctx.strokeStyle = "#2b1408";
        ctx.stroke();

        // Brass clasp & coiled exploration rope
        ctx.fillStyle = "#efc15c";
        ctx.fillRect(-13.5, -9, 3, 3);
        ctx.strokeStyle = "#dec18e";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-12, -1, 3.5, 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    _drawHeadAndCovering(ctx) {
        // Face
        const skin = ctx.createLinearGradient(-5, -10, 7, 2);
        skin.addColorStop(0, "#f2c59c");
        skin.addColorStop(1, "#c3865c");
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.arc(0, -4, 7.2, 0, Math.PI * 2);
        ctx.fill();

        // Desert Keffiyeh Head Covering (draped sand-linen hood)
        const wrapGrad = ctx.createLinearGradient(-9, -13, 8, 2);
        wrapGrad.addColorStop(0, "#f7e6c4");
        wrapGrad.addColorStop(0.6, "#d4ae76");
        wrapGrad.addColorStop(1, "#9a6f3f");
        ctx.fillStyle = wrapGrad;
        ctx.beginPath();
        ctx.moveTo(-9, -2);
        ctx.bezierCurveTo(-10, -13, 1, -15, 7, -11);
        ctx.bezierCurveTo(10, -8, 9, -2, 7, -2);
        ctx.quadraticCurveTo(1, -6, -5, -4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#4d321c";
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Dark woven Aghal headband with golden trim
        ctx.strokeStyle = "#3f2210";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-7.5, -8.5);
        ctx.quadraticCurveTo(0, -11, 7.5, -8.5);
        ctx.stroke();

        ctx.strokeStyle = "#eab958";
        ctx.lineWidth = 0.9;
        ctx.setLineDash([2.5, 2.5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Expressive eye
        ctx.fillStyle = "#23150e";
        ctx.beginPath();
        ctx.ellipse(3.6, -4, 1.3, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(4, -4.5, 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Terracotta neck scarf collar
        ctx.fillStyle = "#b84b31";
        ctx.strokeStyle = "#4d1a10";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(-7.5, 1, 15, 4.5, 2.2);
        ctx.fill();
        ctx.stroke();
    }

    _drawLeg(ctx, originX, originY, thighAngle, kneeBend, trouserColor, bootColor) {
        ctx.save();
        ctx.translate(originX, originY);
        ctx.rotate(thighAngle);

        // Upper trouser leg
        ctx.strokeStyle = "#4b311b";
        ctx.lineWidth = 6.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 8.5);
        ctx.stroke();

        ctx.strokeStyle = trouserColor;
        ctx.lineWidth = 4.6;
        ctx.stroke();

        // Knee joint + lower cuffed leather boot
        ctx.translate(0, 8.5);
        ctx.rotate(kneeBend);

        ctx.strokeStyle = "#291408";
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 7.5);
        ctx.stroke();

        ctx.strokeStyle = bootColor;
        ctx.lineWidth = 4.4;
        ctx.stroke();

        // Boot sole & toe
        ctx.fillStyle = bootColor;
        ctx.strokeStyle = "#291408";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(-2.5, 5.5, 8.5, 4, 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    _drawArm(ctx, originX, originY, armAngle, sleeveColor, bracerColor, holdsAstrolabe, astrolabeIntensity) {
        ctx.save();
        ctx.translate(originX, originY);
        ctx.rotate(armAngle);

        // Sleeve
        ctx.strokeStyle = "#4d321c";
        ctx.lineWidth = 5.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 8);
        ctx.stroke();

        ctx.strokeStyle = sleeveColor;
        ctx.lineWidth = 3.8;
        ctx.stroke();

        // Leather bracer forearm
        ctx.strokeStyle = "#291408";
        ctx.lineWidth = 5.2;
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.lineTo(0, 14);
        ctx.stroke();

        ctx.strokeStyle = bracerColor;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Ancient exploration equipment: Chronos Astrolabe relic
        if (holdsAstrolabe) {
            ctx.translate(0, 15.5);
            const glowR = 9 + astrolabeIntensity * 10;
            const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, glowR);
            glow.addColorStop(0, "rgba(180, 255, 252, 0.95)");
            glow.addColorStop(0.5, `rgba(72, 223, 216, ${0.42 + astrolabeIntensity * 0.35})`);
            glow.addColorStop(1, "rgba(72, 223, 216, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, glowR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#f2c464";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "#b8ffff";
            ctx.beginPath();
            ctx.arc(0, 0, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

window.CHARACTER_ANIMS = CHARACTER_ANIMS;
window.CharacterAnimationController = CharacterAnimationController;
window.ExplorerCharacterRenderer = ExplorerCharacterRenderer;
