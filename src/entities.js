/**
 * Modular Game Entities for "Obelisk: Sands of Time"
 * Shared across all 5 levels.
 */

class Player {
    constructor(x, y) {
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

        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;

        this.animTime = 0;
        this.pushing = false;
        this.animController = new window.CharacterAnimationController();
        this.scarfPoints = Array.from({ length: 6 }, () => ({ x: x + 14, y: y + 16 }));
    }

    update(dt, input, solids, bounds, audio, particles) {
        const moveSpeed = 248;
        const accel = this.onGround ? 1950 : 1300;
        const friction = this.onGround ? 2250 : 520;
        const gravity = 1460;
        const maxFall = 780;
        const jumpVelocity = -565;

        this.wasOnGround = this.onGround;

        // Carry player smoothly if standing on a moving platform
        if (this.onGround && this.groundPlatform && (this.groundPlatform.dx || this.groundPlatform.dy)) {
            this.x += this.groundPlatform.dx;
            this.y += this.groundPlatform.dy;
        }

        const left = input.isAnyDown(["ArrowLeft", "KeyA"]);
        const right = input.isAnyDown(["ArrowRight", "KeyD"]);
        const dir = (right ? 1 : 0) - (left ? 1 : 0);

        if (dir !== 0) {
            this.facing = dir;
            this.vx += dir * accel * dt;
            if (Math.abs(this.vx) > moveSpeed) {
                this.vx = dir * moveSpeed;
            }
        } else {
            const drop = friction * dt;
            if (Math.abs(this.vx) <= drop) {
                this.vx = 0;
            } else {
                this.vx -= Math.sign(this.vx) * drop;
            }
        }

        if (this.onGround) {
            this.coyoteTimer = 0.11;
        } else {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }

        if (input.wasAnyPressed(["Space", "ArrowUp", "KeyW"])) {
            this.jumpBufferTimer = 0.12;
        } else {
            this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        }

        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
            this.vy = jumpVelocity;
            this.onGround = false;
            this.coyoteTimer = 0;
            this.jumpBufferTimer = 0;
            audio.playJump();
            particles.emitSandBurst(this.x + this.w * 0.5, this.y + this.h, 7);
        }

        // Variable jump height for crisp control
        if (!input.isAnyDown(["Space", "ArrowUp", "KeyW"]) && this.vy < -220) {
            this.vy += gravity * 1.45 * dt;
        }

        this.vy = Math.min(maxFall, this.vy + gravity * dt);

        // X Axis
        this.x += this.vx * dt;
        CollisionSystem.resolveHorizontal(this, solids);

        // Y Axis
        const prevBottom = this.y + this.h;
        this.y += this.vy * dt;
        CollisionSystem.resolveVertical(this, solids, prevBottom);

        if (!this.wasOnGround && this.onGround) {
            this.animController.triggerLand();
            audio.playLand();
            particles.emitSandBurst(this.x + this.w * 0.5, this.y + this.h, 6);
        }

        this.animTime += dt * (Math.abs(this.vx) > 20 ? 1.6 : 1);
        this.animController.update(dt, {
            vx: this.vx,
            vy: this.vy,
            onGround: this.onGround,
            pushing: this.pushing
        });

        // Update trailing scarf physics
        const anchorX = this.x + this.w * 0.5 - this.facing * 4;
        const anchorY = this.y + 15;
        this.scarfPoints[0].x = anchorX;
        this.scarfPoints[0].y = anchorY;
        for (let i = 1; i < this.scarfPoints.length; i++) {
            const prev = this.scarfPoints[i - 1];
            const curr = this.scarfPoints[i];
            const targetX = prev.x - this.facing * 5.5;
            const targetY = prev.y + 1.4 + Math.sin(this.animTime * 6 + i) * 1.1;
            curr.x += (targetX - curr.x) * Math.min(1, dt * 16);
            curr.y += (targetY - curr.y) * Math.min(1, dt * 16);
        }

        return CollisionSystem.clampToBounds(this, bounds.width, bounds.height);
    }
}

class Platform {
    constructor({ x, y, w, h, oneWay = false, style = "sandstone" }) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.oneWay = oneWay;
        this.style = style;
        this.solid = true;
        this.dx = 0;
        this.dy = 0;
    }
}

class MovingPlatform {
    constructor({ x, y, w, h, endX, endY, speed = 75, chronosFreeze = true, requiresChannel = null }) {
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
        this.solid = true;
        this.oneWay = false;
        this.dx = 0;
        this.dy = 0;
        this.progress = 0;
        this.direction = 1;
        this.frozen = false;
    }

    update(dt, chronosActive, channels) {
        const prevX = this.x;
        const prevY = this.y;
        this.dx = 0;
        this.dy = 0;

        if (this.requiresChannel && !channels.has(this.requiresChannel)) {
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

        // Smooth ease-in-out movement
        const eased = 0.5 - 0.5 * Math.cos(this.progress * Math.PI);
        this.x = this.startX + (this.endX - this.startX) * eased;
        this.y = this.startY + (this.endY - this.startY) * eased;
        this.dx = this.x - prevX;
        this.dy = this.y - prevY;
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
    constructor({ x, y, channel }) {
        this.x = x;
        this.y = y;
        this.w = 32;
        this.h = 36;
        this.channel = channel;
        this.active = false;
        this.pullAnim = 0;
        this.nearPlayer = false;
    }

    update(dt, player, input, audio) {
        const zone = { x: this.x - 14, y: this.y - 10, w: this.w + 28, h: this.h + 16 };
        this.nearPlayer = CollisionSystem.intersects(player, zone);
        let toggled = false;
        if (this.nearPlayer && input.wasAnyPressed(["KeyE", "Enter"])) {
            this.active = !this.active;
            audio.playSwitch();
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

    update(dt, player, solids, bounds) {
        const prevX = this.x;
        const prevY = this.y;

        // Horizontal push from player
        const pushBand = { x: this.x - 3, y: this.y + 4, w: this.w + 6, h: this.h - 8 };
        let beingPushed = false;
        if (CollisionSystem.intersects(player, pushBand)) {
            if (player.x + player.w * 0.5 < this.x + this.w * 0.5 && player.vx > 0) {
                this.vx = Math.min(125, player.vx * 0.65);
                beingPushed = true;
            } else if (player.x + player.w * 0.5 > this.x + this.w * 0.5 && player.vx < 0) {
                this.vx = Math.max(-125, player.vx * 0.65);
                beingPushed = true;
            }
        } else {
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

class Hazard {
    constructor({ x, y, w, h, kind = "spikes" }) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.kind = kind;
    }
}

class GearProp {
    constructor({ x, y, radius = 44, speed = 0.85, requiresChannel = null, chronosFreeze = true }) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.speed = speed;
        this.requiresChannel = requiresChannel;
        this.chronosFreeze = chronosFreeze;
        this.angle = 0;
    }

    update(dt, chronosActive, channels) {
        if (this.requiresChannel && !channels.has(this.requiresChannel)) return;
        if (this.chronosFreeze && chronosActive) return;
        this.angle += this.speed * dt;
    }
}

class Obelisk {
    constructor({ x, y }) {
        this.x = x;
        this.y = y;
        this.w = 54;
        this.h = 104;
        this.awakened = false;
        this.charge = 0;
    }

    update(dt, allShardsCollected, audio) {
        if (allShardsCollected && !this.awakened) {
            this.awakened = true;
            audio.playObeliskAwaken();
        }
        const target = this.awakened ? 1 : 0.15;
        this.charge += (target - this.charge) * Math.min(1, dt * 4.5);
    }

    checkReached(player) {
        if (!this.awakened) return false;
        const portal = { x: this.x + 8, y: this.y + 18, w: this.w - 16, h: this.h - 18 };
        return CollisionSystem.intersects(player, portal);
    }
}

window.GameEntities = {
    Player,
    Platform,
    MovingPlatform,
    ChronosBridge,
    SandGate,
    PressurePlate,
    Lever,
    StoneBlock,
    TimeShard,
    Hazard,
    GearProp,
    Obelisk
};
