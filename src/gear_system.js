/**
 * Reusable Rotating Gear Mechanism & Illustrated Bronze Gear Renderer
 *
 * Features:
 *   - Clockwise ("cw" / +1) & counterclockwise ("ccw" / -1) rotation
 *   - Adjustable rotation speed (rad/s) with smooth spin-down & spin-up easing
 *   - Continuous rotation when active
 *   - Player E-key interaction (directly near interactive gears or via GearLockPedestal)
 *   - Temporary gear freezing with live countdown timer
 *   - Safe boarding gap synchronization with linked platforms
 *   - Automatic gear reactivation when countdown expires
 *   - Optional solid top boarding deck / collision box support
 */

class RotatingGear {
    constructor({
        x,
        y,
        radius = 44,
        speed = 0.85,
        direction = 1,
        requiresChannel = null,
        chronosFreeze = true,
        freezeChannel = null,
        interactive = false,
        freezeDuration = 5.0,
        interactRadius = 86,
        solidDeck = false
    }) {
        this.x = x;
        this.y = y;
        this.radius = radius;

        // Normalize direction: "ccw" or negative speed -> -1; "cw" or positive -> +1
        const dirSign = direction === "ccw" || direction === -1 ? -1 : (speed < 0 ? -1 : 1);
        this.direction = dirSign;
        this.speed = Math.abs(speed);
        this.currentSpeed = this.direction * this.speed;

        this.requiresChannel = requiresChannel;
        this.chronosFreeze = chronosFreeze;
        this.freezeChannel = freezeChannel;
        this.interactive = interactive;
        this.freezeDuration = freezeDuration;
        this.interactRadius = interactRadius;
        this.solidDeck = solidDeck;

        this.angle = 0;
        this.frozen = false;
        this.freezeTimer = 0;
        this.freezeRatio = 0;
        this.nearPlayer = false;
        this.reactivateFlash = 0;
        this.wasFrozen = false;

        // Optional solid top boarding deck aligned to upper gear rim
        this.deck = solidDeck
            ? {
                x: x - radius * 0.72,
                y: y - radius - 8,
                w: radius * 1.44,
                h: 14,
                solid: true,
                oneWay: true,
                dx: 0,
                dy: 0
            }
            : null;
    }

    freeze(duration = this.freezeDuration) {
        this.frozen = true;
        this.freezeTimer = duration;
        this.freezeRatio = 1;
    }

    update(dt, chronosActive, channels, player = null, input = null, audio = null, particles = null) {
        let triggered = false;
        this.wasFrozen = this.frozen;

        const unpowered = Boolean(this.requiresChannel && (!channels || !channels.has(this.requiresChannel)));

        // Proximity E-key interaction directly on powered interactive gears
        if (this.interactive && player && !unpowered) {
            const pcx = player.x + player.w * 0.5;
            const pcy = player.y + player.h * 0.5;
            const dist = Math.hypot(pcx - this.x, pcy - this.y);
            this.nearPlayer = dist <= this.radius + this.interactRadius;

            if (this.nearPlayer && input && input.wasAnyPressed(["KeyE", "Enter"])) {
                this.freeze(this.freezeDuration);
                triggered = true;
                if (audio) {
                    if (typeof audio.playGearFreeze === "function") audio.playGearFreeze();
                    else audio.playChronosPulse();
                }
                if (particles) {
                    if (typeof particles.emitSparkBurst === "function") particles.emitSparkBurst(this.x, this.y, 12);
                    particles.emitRuneBurst(this.x, this.y, 14);
                }
            }
        } else {
            this.nearPlayer = false;
        }

        // Countdown for direct gear freeze & automatic reactivation
        if (this.freezeTimer > 0) {
            this.freezeTimer = Math.max(0, this.freezeTimer - dt);
            this.freezeRatio = this.freezeTimer / Math.max(0.01, this.freezeDuration);
            if (this.freezeTimer === 0) {
                this.reactivateFlash = 1;
                if (audio) audio.playSwitch();
                if (particles) particles.emitSandBurst(this.x, this.y, 8);
            }
        } else {
            this.freezeRatio = 0;
        }

        const externallyFrozen = Boolean(
            (this.chronosFreeze && chronosActive) ||
            (this.freezeChannel && channels.has(this.freezeChannel))
        );

        this.frozen = unpowered || externallyFrozen || this.freezeTimer > 0;

        if (this.wasFrozen && !this.frozen) {
            this.reactivateFlash = 1;
        }
        if (this.reactivateFlash > 0) {
            this.reactivateFlash = Math.max(0, this.reactivateFlash - dt * 2.5);
        }

        // Smooth acceleration & deceleration easing
        const targetSpeed = this.frozen ? 0 : this.direction * this.speed;
        const easeRate = this.frozen ? 14 : 6.5;
        this.currentSpeed += (targetSpeed - this.currentSpeed) * Math.min(1, dt * easeRate);
        this.angle = (this.angle + this.currentSpeed * dt) % (Math.PI * 2);

        if (this.deck) {
            this.deck.solid = true;
        }

        return triggered;
    }
}

class GearSystemRenderer {
    constructor(gearImage) {
        this.gearImage = gearImage;
    }

    render(ctx, gears, gearLocks, time, chronosActive) {
        // Map channel -> active timer from GearLockPedestal so linked gears show countdown arcs too
        const channelTimers = new Map();
        for (const lock of gearLocks || []) {
            if (lock.active) {
                channelTimers.set(lock.channel, {
                    timer: lock.timer,
                    duration: lock.duration
                });
            }
        }

        for (const gear of gears) {
            const linked = gear.freezeChannel ? channelTimers.get(gear.freezeChannel) : null;
            const timer = gear.freezeTimer > 0 ? gear.freezeTimer : (linked ? linked.timer : 0);
            const duration = gear.freezeTimer > 0 ? gear.freezeDuration : (linked ? linked.duration : 0);
            const ratio = duration > 0 ? Math.max(0, Math.min(1, timer / duration)) : 0;

            ctx.save();

            // Cast shadow behind bronze gear
            ctx.fillStyle = "rgba(18, 9, 4, 0.34)";
            ctx.beginPath();
            ctx.arc(gear.x + 5, gear.y + 7, gear.radius * 0.96, 0, Math.PI * 2);
            ctx.fill();

            // Chronos freeze aura & warning pulse in last 1.2s before reactivation
            if (gear.frozen && (ratio > 0 || chronosActive)) {
                const warning = timer > 0 && timer <= 1.2;
                const pulse = warning ? 0.55 + 0.45 * Math.sin(time * 18) : 0.75;
                const aura = ctx.createRadialGradient(gear.x, gear.y, gear.radius * 0.4, gear.x, gear.y, gear.radius + 18);
                aura.addColorStop(0, warning ? `rgba(255, 198, 102, ${0.42 * pulse})` : "rgba(116, 252, 244, 0.45)");
                aura.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = aura;
                ctx.beginPath();
                ctx.arc(gear.x, gear.y, gear.radius + 18, 0, Math.PI * 2);
                ctx.fill();
            } else if (gear.reactivateFlash > 0.05) {
                ctx.strokeStyle = `rgba(255, 224, 146, ${gear.reactivateFlash * 0.8})`;
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(gear.x, gear.y, gear.radius + 10 * (1 - gear.reactivateFlash), 0, Math.PI * 2);
                ctx.stroke();
            }

            // Rotating bronze gear artwork
            ctx.save();
            ctx.translate(gear.x, gear.y);
            ctx.rotate(gear.angle);
            ctx.globalAlpha = gear.frozen ? 0.92 : 0.9;
            if (this.gearImage && this.gearImage.complete && this.gearImage.naturalWidth > 0) {
                const size = gear.radius * 2;
                ctx.drawImage(this.gearImage, -gear.radius, -gear.radius, size, size);
            } else {
                ctx.fillStyle = "#b97f2f";
                ctx.beginPath();
                ctx.arc(0, 0, gear.radius, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // Subtle rotation direction chevron ring when spinning
            if (!gear.frozen && Math.abs(gear.currentSpeed) > 0.1) {
                const arcStart = gear.angle * 0.5;
                ctx.strokeStyle = "rgba(255, 228, 168, 0.34)";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(gear.x, gear.y, gear.radius + 7, arcStart, arcStart + 0.9);
                ctx.stroke();
            }

            // Live freeze countdown ring & timer readout
            if (ratio > 0) {
                const warning = timer <= 1.2;
                ctx.strokeStyle = "rgba(18, 10, 6, 0.65)";
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(gear.x, gear.y, gear.radius + 9, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = warning ? "#ffbe6b" : "#66f8ef";
                ctx.lineWidth = 3.5;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.arc(gear.x, gear.y, gear.radius + 9, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
                ctx.stroke();

                // Numeric countdown badge
                ctx.fillStyle = "rgba(18, 11, 7, 0.88)";
                ctx.beginPath();
                ctx.roundRect(gear.x - 22, gear.y - gear.radius - 26, 44, 18, 6);
                ctx.fill();
                ctx.strokeStyle = warning ? "#ffbe6b" : "#66f8ef";
                ctx.lineWidth = 1.2;
                ctx.stroke();

                ctx.fillStyle = warning ? "#ffd596" : "#b8ffff";
                ctx.font = "bold 11px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`${timer.toFixed(1)}s`, gear.x, gear.y - gear.radius - 13);
            } else if (gear.interactive && gear.nearPlayer) {
                // Direct E-key prompt if interactive gear is nearby
                ctx.fillStyle = "rgba(18, 11, 7, 0.9)";
                ctx.beginPath();
                ctx.roundRect(gear.x - 52, gear.y - gear.radius - 30, 104, 22, 6);
                ctx.fill();
                ctx.strokeStyle = "#7cfcf4";
                ctx.lineWidth = 1.4;
                ctx.stroke();

                ctx.fillStyle = "#fff1cf";
                ctx.font = "bold 11px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("[E] Freeze Gear", gear.x, gear.y - gear.radius - 15);
            }

            ctx.restore();
        }
    }
}

window.RotatingGear = RotatingGear;
window.GearSystemRenderer = GearSystemRenderer;
