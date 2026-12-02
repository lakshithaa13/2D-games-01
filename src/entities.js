/**
 * Modular Game Entities for "Obelisk: Sands of Time"
 * Shared across all 5 levels.
 */

class Player {
    constructor(x, y, movementConfig = {}) {
        this.spawnX = x;
        this.spawnY = y;
        this.x = x;
        this.y = y;
        this.w = 28;
        this.h = 46;
        this.vx = 0;
        this.vy = 0;
        this.facing = 1;
        this.onGround = false;
        this.wasOnGround = false;
        this.groundPlatform = null;

        this.animTime = 0;
        this.pushing = false;
        this.animController = new window.CharacterAnimationController();
        this.controller = new window.PlayerController(this, movementConfig);
        this.scarfPoints = Array.from({ length: 6 }, () => ({ x: x + 14, y: y + 16 }));
    }

    update(dt, input, solids, bounds, audio, particles, windForce = 0) {
        return this.controller.update(dt, input, solids, bounds, audio, particles, windForce);
    }
}

class ChronosBridge {
    constructor({ x, y, w, h = 16 }) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.solid = false;
        this.oneWay = false;
        this.dx = 0;
        this.dy = 0;
        this.alpha = 0.22;
    }

    update(dt, chronosActive) {
        this.solid = chronosActive;
        const targetAlpha = chronosActive ? 1 : 0.22;
        this.alpha += (targetAlpha - this.alpha) * Math.min(1, dt * 10);
    }
}

class SandGate {
    constructor({ x, y, w = 22, h, channel, chronosLock = true }) {
        this.x = x;
        this.y = y;
        this.closedY = y;
        this.w = w;
        this.h = h;
        this.channel = channel;
        this.chronosLock = chronosLock;
        this.openAmount = 0;
        this.solid = true;
        this.dx = 0;
        this.dy = 0;
    }

    update(dt, channels, chronosActive) {
        const shouldOpen = channels.has(this.channel);
        if (!shouldOpen && this.chronosLock && chronosActive && this.openAmount > 0.25) {
            // Chronos freezes partially open gates in place
            return;
        }
        const target = shouldOpen ? 1 : 0;
        const speed = shouldOpen ? 3.2 : 2.1;
        if (this.openAmount < target) {
            this.openAmount = Math.min(target, this.openAmount + speed * dt);
        } else if (this.openAmount > target) {
            this.openAmount = Math.max(target, this.openAmount - speed * dt);
        }

        this.y = this.closedY - this.openAmount * (this.h - 10);
        this.solid = this.openAmount < 0.72;
    }
}

class PressurePlate {
    constructor({ x, y, channel, latch = false, holdDuration = 0 }) {
        this.x = x;
        this.y = y;
        this.w = 46;
        this.h = 10;
        this.channel = channel;
        this.latch = latch;
        this.holdDuration = holdDuration;
        this.active = false;
        this.timer = 0;
        this.depress = 0;
    }

    update(dt, player, blocks, chronosActive, audio) {
        const triggerBox = { x: this.x + 2, y: this.y - 8, w: this.w - 4, h: 14 };
        let pressedNow = CollisionSystem.intersects(player, triggerBox);

        if (!pressedNow && blocks) {
            for (const block of blocks) {
                if (CollisionSystem.intersects(block, triggerBox)) {
                    pressedNow = true;
                    break;
                }
            }
        }

        const wasActive = this.active;
        if (pressedNow) {
            this.active = true;
            this.timer = this.holdDuration;
        } else if (!this.latch) {
            if (this.holdDuration > 0) {
                if (!chronosActive) {
                    this.timer = Math.max(0, this.timer - dt);
                }
                this.active = this.timer > 0;
            } else {
                this.active = false;
            }
        }

        if (!wasActive && this.active) {
            audio.playSwitch();
        }

        const targetDepress = this.active ? 1 : 0;
        this.depress += (targetDepress - this.depress) * Math.min(1, dt * 14);
    }
}

class Lever {
    constructor({ x, y, channel, requiresChannel = null, label = null }) {
        this.x = x;
        this.y = y;
        this.w = 32;
        this.h = 36;
        this.channel = channel;
        this.requiresChannel = requiresChannel;
        this.label = label;
        this.active = false;
        this.locked = false;
        this.pullAnim = 0;
        this.nearPlayer = false;
    }

    update(dt, player, input, audio, channels = null) {
        const zone = { x: this.x - 14, y: this.y - 10, w: this.w + 28, h: this.h + 16 };
        this.nearPlayer = CollisionSystem.intersects(player, zone);
        this.locked = Boolean(this.requiresChannel && (!channels || !channels.has(this.requiresChannel)));
        let toggled = false;
        if (this.nearPlayer && !this.locked && input.wasAnyPressed(["KeyE", "Enter"])) {
            this.active = !this.active;
            if (audio) audio.playSwitch();
            toggled = true;
        }
        const target = this.active ? 1 : 0;
        this.pullAnim += (target - this.pullAnim) * Math.min(1, dt * 10);
        return toggled;
    }
}

class StoneBlock {
    constructor({ x, y, size = 34 }) {
        this.x = x;
        this.y = y;
        this.w = size;
        this.h = size;
        this.vx = 0;
        this.vy = 0;
        this.solid = true;
        this.oneWay = false;
        this.dx = 0;
        this.dy = 0;
        this.onGround = false;
        this.groundPlatform = null;
    }

    update(dt, player, solids, bounds, input = null) {
        const prevX = this.x;
        const prevY = this.y;

        // Horizontal push from player (responsive even when player.vx was zeroed on contact)
        const pushBand = { x: this.x - 4, y: this.y + 4, w: this.w + 8, h: this.h - 8 };
        let beingPushed = false;
        const pressingRight = input ? input.isAnyDown(["ArrowRight", "KeyD"]) : player.vx > 0;
        const pressingLeft = input ? input.isAnyDown(["ArrowLeft", "KeyA"]) : player.vx < 0;
        if (CollisionSystem.intersects(player, pushBand)) {
            if (player.x + player.w * 0.5 < this.x + this.w * 0.5 && (pressingRight || player.vx > 0)) {
                this.vx = Math.min(125, Math.max(110, Math.abs(player.vx) * 0.65));
                beingPushed = true;
            } else if (player.x + player.w * 0.5 > this.x + this.w * 0.5 && (pressingLeft || player.vx < 0)) {
                this.vx = -Math.min(125, Math.max(110, Math.abs(player.vx) * 0.65));
                beingPushed = true;
            }
        }
        if (!beingPushed) {
            this.vx *= Math.pow(0.001, dt);
            if (Math.abs(this.vx) < 4) this.vx = 0;
        }
        if (beingPushed) {
            player.pushing = true;
        }

        this.vy = Math.min(700, this.vy + 1400 * dt);

        const otherSolids = solids.filter((s) => s !== this);
        this.x += this.vx * dt;
        CollisionSystem.resolveHorizontal(this, otherSolids);

        const prevBottom = this.y + this.h;
        this.y += this.vy * dt;
        CollisionSystem.resolveVertical(this, otherSolids, prevBottom);
        CollisionSystem.clampToBounds(this, bounds.width, bounds.height);

        this.dx = this.x - prevX;
        this.dy = this.y - prevY;
    }
}

class TimeShard {
    constructor({ x, y }) {
        this.x = x;
        this.y = y;
        this.w = 22;
        this.h = 26;
        this.collected = false;
        this.bobOffset = Math.random() * Math.PI * 2;
    }

    update(dt, player, audio, particles) {
        if (this.collected) return false;
        this.bobOffset += dt * 3.2;
        if (CollisionSystem.intersects(player, this)) {
            this.collected = true;
            audio.playShard();
            particles.emitRuneBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 16);
            return true;
        }
        return false;
    }
}

class SunRelic {
    constructor({ x, y, value = 100 }) {
        this.x = x;
        this.y = y;
        this.w = 18;
        this.h = 18;
        this.value = value;
        this.collected = false;
        this.spin = Math.random() * Math.PI * 2;
    }

    update(dt, player, audio, particles) {
        if (this.collected) return false;
        this.spin += dt * 3.8;
        if (CollisionSystem.intersects(player, this)) {
            this.collected = true;
            if (audio) audio.playShard();
            if (particles) particles.emitSparkBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 12);
            return true;
        }
        return false;
    }
}

class Hazard {
    constructor({
        x,
        y,
        w,
        h,
        kind = "spikes",
        endX = null,
        endY = null,
        speed = 65,
        spinSpeed = 5.2,
        chronosFreeze = true
    }) {
        this.baseX = x;
        this.baseY = y;
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.kind = kind;
        this.endX = endX;
        this.endY = endY;
        this.speed = speed;
        this.spinSpeed = spinSpeed;
        this.chronosFreeze = chronosFreeze;
        this.angle = 0;
        this.progress = 0;
        this.direction = 1;
        this.frozen = false;
        this.moving = (endX !== null && endX !== x) || (endY !== null && endY !== y);
    }

    update(dt, chronosActive = false) {
        if (!this.moving) return;
        if (this.chronosFreeze && chronosActive) {
            this.frozen = true;
            return;
        }
        this.frozen = false;
        this.angle += this.spinSpeed * dt;
        const tx = this.endX !== null ? this.endX : this.baseX;
        const ty = this.endY !== null ? this.endY : this.baseY;
        const dist = Math.hypot(tx - this.baseX, ty - this.baseY);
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
        this.x = this.baseX + (tx - this.baseX) * eased;
        this.y = this.baseY + (ty - this.baseY) * eased;
    }
}

class GearLockPedestal {
    constructor({ x, y, channel, duration = 5.0 }) {
        this.x = x;
        this.y = y;
        this.w = 28;
        this.h = 38;
        this.channel = channel;
        this.duration = duration;
        this.timer = 0;
        this.active = false;
        this.nearPlayer = false;
    }

    update(dt, player, input, audio, particles) {
        const zone = { x: this.x - 24, y: this.y - 16, w: this.w + 48, h: this.h + 24 };
        this.nearPlayer = CollisionSystem.intersects(player, zone);
        let triggered = false;

        if (this.nearPlayer && input.wasAnyPressed(["KeyE", "Enter"])) {
            this.active = true;
            this.timer = this.duration;
            triggered = true;
            if (audio) audio.playChronosPulse();
            if (particles) particles.emitRuneBurst(this.x + this.w * 0.5, this.y + 8, 14);
        }

        if (this.active) {
            this.timer -= dt;
            if (this.timer <= 0) {
                this.timer = 0;
                this.active = false;
            }
        }
        return triggered;
    }
}

class Checkpoint {
    constructor({ x, y, id = "cp1" }) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.w = 26;
        this.h = 44;
        this.activated = false;
        this.glow = 0;
    }

    update(dt, player, audio, particles) {
        if (!this.activated && CollisionSystem.intersects(player, this)) {
            this.activated = true;
            if (audio) {
                if (typeof audio.playCheckpoint === "function") audio.playCheckpoint();
                else audio.playSwitch();
            }
            if (particles) particles.emitRuneBurst(this.x + this.w * 0.5, this.y + 10, 12);
            return true;
        }
        const target = this.activated ? 1 : 0.12;
        this.glow += (target - this.glow) * Math.min(1, dt * 6);
        return false;
    }
}

class ExitPortal {
    constructor({ x, y }) {
        this.x = x;
        this.y = y;
        this.w = 44;
        this.h = 74;
        this.open = false;
        this.openAnim = 0;
    }

    update(dt, obeliskAwakened) {
        this.open = Boolean(obeliskAwakened);
        const target = this.open ? 1 : 0;
        this.openAnim += (target - this.openAnim) * Math.min(1, dt * 5);
    }

    checkEntered(player) {
        if (!this.open) return false;
        const zone = { x: this.x + 8, y: this.y + 14, w: this.w - 16, h: this.h - 14 };
        return CollisionSystem.intersects(player, zone);
    }
}

class Obelisk {
    constructor({ x, y, hidden = false, requireInteract = false, revealRadius = 155, requiredShards = null, label = "" }) {
        this.x = x;
        this.y = y;
        this.w = 54;
        this.h = 104;
        this.hidden = Boolean(hidden);
        this.requireInteract = Boolean(requireInteract);
        this.revealRadius = revealRadius;
        this.requiredShards = Number.isInteger(requiredShards) ? requiredShards : null;
        this.label = label || "";
        this.discovered = !this.hidden;
        this.revealAnim = this.discovered ? 1 : 0;
        this.nearPlayer = false;
        this.canAwaken = false;
        this.awakened = false;
        this.charge = 0;
    }

    update(dt, allShardsCollected, audio, player = null, input = null, particles = null, collectedCount = null) {
        const cx = this.x + this.w * 0.5;
        const cy = this.y + this.h * 0.5;
        let interacted = false;

        if (player) {
            const pcx = player.x + player.w * 0.5;
            const pcy = player.y + player.h * 0.5;
            const dist = Math.hypot(pcx - cx, pcy - cy);
            if (this.hidden && !this.discovered && dist <= this.revealRadius) {
                this.discovered = true;
                if (audio) {
                    if (typeof audio.playObeliskUnveil === "function") audio.playObeliskUnveil();
                    else audio.playSwitch();
                }
                if (particles) particles.emitRuneBurst(cx, cy, 18);
            }
            this.nearPlayer = dist <= 84;
        } else {
            this.nearPlayer = false;
        }

        const targetReveal = this.discovered ? 1 : 0;
        this.revealAnim += (targetReveal - this.revealAnim) * Math.min(1, dt * 4.5);
        const shardGateMet = (this.requiredShards !== null && typeof collectedCount === "number")
            ? collectedCount >= this.requiredShards
            : Boolean(allShardsCollected);
        this.canAwaken = shardGateMet;

        if (this.requireInteract) {
            if (!this.awakened && this.discovered && shardGateMet && this.nearPlayer && input && input.wasPressed("KeyE")) {
                this.awakened = true;
                interacted = true;
                if (audio) audio.playObeliskAwaken();
                if (particles) particles.emitRuneBurst(cx, cy, 22);
            }
        } else if (shardGateMet && !this.awakened) {
            this.awakened = true;
            if (audio) audio.playObeliskAwaken();
        }

        const target = this.awakened ? 1 : (this.discovered ? 0.15 : 0.04);
        this.charge += (target - this.charge) * Math.min(1, dt * 4.5);
        return interacted;
    }

    checkReached(player) {
        if (!this.awakened) return false;
        const portal = { x: this.x + 8, y: this.y + 18, w: this.w - 16, h: this.h - 18 };
        return CollisionSystem.intersects(player, portal);
    }
}

class SandSentinel {
    constructor({
        x,
        y,
        w = 28,
        h = 22,
        patrolMinX = x - 40,
        patrolMaxX = x + 68,
        speed = 58,
        direction = 1,
        hover = false,
        chronosFreeze = true,
        aggroRange = 128,
        kind = "scarab"
    }) {
        this.x = x;
        this.baseY = y;
        this.y = y;
        this.w = w;
        this.h = h;
        this.patrolMinX = patrolMinX;
        this.patrolMaxX = patrolMaxX;
        this.speed = Math.abs(speed);
        this.direction = direction >= 0 ? 1 : -1;
        this.hover = Boolean(hover);
        this.chronosFreeze = chronosFreeze;
        this.aggroRange = aggroRange;
        this.kind = kind;
        this.aiState = "patrol"; // patrol | windup | chase | paused
        this.turnPauseTimer = 0;
        this.windupTimer = 0;
        this.wasAlerted = false;
        this.frozen = false;
        this.animPhase = Math.random() * Math.PI * 2;
    }

    update(dt, chronosActive = false, player = null, audio = null) {
        if (this.chronosFreeze && chronosActive) {
            this.frozen = true;
            return;
        }
        this.frozen = false;

        // Detect player within horizontal sight & matching tier height
        let seesPlayer = false;
        if (player) {
            const eCx = this.x + this.w * 0.5;
            const pCx = player.x + player.w * 0.5;
            const dx = pCx - eCx;
            const dy = Math.abs((player.y + player.h * 0.5) - (this.y + this.h * 0.5));
            const playerInZone = pCx >= this.patrolMinX - 24 && pCx <= this.patrolMaxX + 24;
            if (Math.abs(dx) <= this.aggroRange && dy <= 58 && playerInZone) {
                seesPlayer = true;
                if (Math.abs(dx) > 6) {
                    this.direction = dx > 0 ? 1 : -1;
                }
                this.turnPauseTimer = 0;
            }
        }

        if (seesPlayer && !this.wasAlerted) {
            this.wasAlerted = true;
            this.windupTimer = 0.16;
            if (audio && typeof audio.playEnemyAlert === "function") {
                audio.playEnemyAlert();
            }
        } else if (!seesPlayer) {
            this.wasAlerted = false;
            this.windupTimer = 0;
        }

        if (this.windupTimer > 0) {
            this.windupTimer = Math.max(0, this.windupTimer - dt);
            this.aiState = "windup";
            this.animPhase += dt * 14;
        } else if (this.turnPauseTimer > 0) {
            this.turnPauseTimer = Math.max(0, this.turnPauseTimer - dt);
            this.aiState = "paused";
            this.animPhase += dt * 3;
        } else {
            const chasing = seesPlayer;
            this.aiState = chasing ? "chase" : "patrol";
            const moveSpeed = chasing ? this.speed * 1.45 : this.speed;
            this.animPhase += dt * (chasing ? 12 : (this.hover ? 5.5 : 8.5));
            this.x += moveSpeed * this.direction * dt;

            const maxLeft = Math.max(this.patrolMinX, this.patrolMaxX - this.w);
            if (this.x <= this.patrolMinX) {
                this.x = this.patrolMinX;
                if (!chasing) this.turnPauseTimer = 0.22;
                this.direction = 1;
            } else if (this.x >= maxLeft) {
                this.x = maxLeft;
                if (!chasing) this.turnPauseTimer = 0.22;
                this.direction = -1;
            }
        }

        if (this.hover) {
            this.y = this.baseY + Math.sin(this.animPhase * 0.85) * 6;
        }
    }

    checkHit(player) {
        return CollisionSystem.intersectsInset(player, this, 4, 4);
    }
}

class WindVent {
    constructor({ x, y, w = 44, h = 110, liftAccel = 2050, maxLiftVy = -285, requiresChannel = null }) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.liftAccel = liftAccel;
        this.maxLiftVy = maxLiftVy;
        this.requiresChannel = requiresChannel;
        this.active = !requiresChannel;
        this.phase = Math.random() * Math.PI * 2;
        this._emitCooldown = 0;
    }

    update(dt, player, channels = null, chronosActive = false, particles = null) {
        this.active = !this.requiresChannel || Boolean(channels && channels.has(this.requiresChannel));
        if (!this.active) return false;

        this.phase += dt * (chronosActive ? 2.6 : 6.2);
        if (particles) {
            this._emitCooldown -= dt;
            if (this._emitCooldown <= 0) {
                this._emitCooldown = chronosActive ? 0.16 : 0.08;
                const px = this.x + 6 + Math.random() * Math.max(4, this.w - 12);
                const py = this.y + this.h - 4;
                if (typeof particles.emitWindUpdraft === "function") {
                    particles.emitWindUpdraft(px, py);
                }
            }
        }

        if (player && CollisionSystem.intersects(player, this)) {
            const boost = chronosActive ? 0.72 : 1.0;
            player.vy = Math.max(this.maxLiftVy, player.vy - this.liftAccel * boost * dt);
            if (player.vy < -30) {
                player.onGround = false;
            }
            return true;
        }
        return false;
    }
}

window.GameEntities = {
    Player,
    ChronosBridge,
    SandGate,
    PressurePlate,
    Lever,
    StoneBlock,
    TimeShard,
    SunRelic,
    Hazard,
    SandSentinel,
    WindVent,
    GearLockPedestal,
    Checkpoint,
    ExitPortal,
    Obelisk
};
