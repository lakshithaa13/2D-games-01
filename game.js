/**
 * Obelisk: Sands of Time — Main Game Engine
 * Coordinates initialization, rAF game loop, delta time, game states,
 * shared puzzle/platformer update pipeline, and illustrated rendering.
 */

const GAME_STATES = Object.freeze({
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY"
});

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.width = 960;
        this.height = 540;

        this.input = new window.InputManager();
        this.audio = new window.AudioEngine();
        this.levelManager = new window.LevelManager();
        this.particles = new window.ParticleSystem();
        this.renderer = new window.IllustratedRenderer(this.width, this.height);

        this.state = GAME_STATES.TITLE;
        this.level = null;
        this.channels = new Set();

        this.chronos = {
            active: false,
            duration: 4.2,
            remaining: 0,
            cooldown: 0,
            maxCooldown: 1.0
        };

        this.lastTimestamp = 0;
        this.rafId = null;

        this.ui = {
            levelPill: document.getElementById("hudLevelPill"),
            btnRestart: document.getElementById("btnRestart"),
            btnPause: document.getElementById("btnPause"),
            btnMute: document.getElementById("btnMute")
        };

        this.loop = this.loop.bind(this);
    }

    init() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.input.attach();
        this._bindUI();

        // Preload Chamber I behind title screen (or jump directly to ?chamber=1..5 if specified)
        const params = new URLSearchParams(window.location.search);
        const requestedChamber = parseInt(params.get("chamber"), 10);
        if (Number.isInteger(requestedChamber) && requestedChamber >= 1 && requestedChamber <= this.levelManager.count) {
            this.loadLevel(requestedChamber - 1);
            this.state = GAME_STATES.PLAYING;
        } else {
            this.loadLevel(0);
            this.state = GAME_STATES.TITLE;
        }
        this._syncUI();

        this.lastTimestamp = performance.now();
        this.rafId = requestAnimationFrame(this.loop);
    }

    _bindUI() {
        if (this.ui.btnRestart) {
            this.ui.btnRestart.addEventListener("click", () => {
                this.audio.unlock();
                if (this.state === GAME_STATES.TITLE) {
                    this.startGame();
                } else {
                    this.restartLevel();
                }
            });
        }

        if (this.ui.btnPause) {
            this.ui.btnPause.addEventListener("click", () => {
                this.audio.unlock();
                this.togglePause();
            });
        }

        if (this.ui.btnMute) {
            this.ui.btnMute.addEventListener("click", () => {
                this.audio.unlock();
                const muted = this.audio.toggleMute();
                this.ui.btnMute.textContent = muted ? "Audio: Off" : "Audio: On";
            });
        }
    }

    _syncUI() {
        if (this.ui.levelPill && this.level) {
            const romanTotal = "V";
            this.ui.levelPill.textContent = `Chamber ${this.level.roman} / ${romanTotal}`;
        }
        if (this.ui.btnPause) {
            this.ui.btnPause.textContent = this.state === GAME_STATES.PAUSED ? "Resume" : "Pause";
        }
    }

    loadLevel(index) {
        this.level = this.levelManager.loadLevel(index);
        this.channels.clear();
        this.particles.particles.length = 0;
        this.chronos.active = false;
        this.chronos.remaining = 0;
        this.chronos.cooldown = 0;
        this._syncUI();
    }

    startGame() {
        this.loadLevel(0);
        this.state = GAME_STATES.PLAYING;
        this._syncUI();
    }

    restartLevel() {
        this.loadLevel(this.levelManager.currentIndex);
        this.state = GAME_STATES.PLAYING;
        this._syncUI();
    }

    togglePause() {
        if (this.state === GAME_STATES.PLAYING) {
            this.state = GAME_STATES.PAUSED;
        } else if (this.state === GAME_STATES.PAUSED) {
            this.state = GAME_STATES.PLAYING;
        }
        this._syncUI();
    }

    loop(timestamp) {
        const rawDt = (timestamp - this.lastTimestamp) / 1000;
        this.lastTimestamp = timestamp;
        const dt = Math.min(Math.max(rawDt, 0), 0.05);

        this.update(dt);
        this.render(dt);
        this.input.endFrame();

        this.rafId = requestAnimationFrame(this.loop);
    }

    update(dt) {
        // Global mute shortcut
        if (this.input.wasPressed("KeyM")) {
            const muted = this.audio.toggleMute();
            if (this.ui.btnMute) {
                this.ui.btnMute.textContent = muted ? "Audio: Off" : "Audio: On";
            }
        }

        if (this.state === GAME_STATES.TITLE) {
            this.particles.update(dt, false);
            if (this.level) {
                this.level.player.animController.update(dt, { vx: 0, vy: 0, onGround: true, pushing: false });
            }
            if (this.input.wasAnyPressed(["Space", "Enter"])) {
                this.audio.unlock();
                this.startGame();
            }
            return;
        }

        if (this.input.wasAnyPressed(["KeyP", "Escape"])) {
            if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
                this.togglePause();
                return;
            }
        }

        if (this.input.wasPressed("KeyR")) {
            if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED || this.state === GAME_STATES.GAME_OVER) {
                this.restartLevel();
                return;
            }
        }

        if (this.state === GAME_STATES.PAUSED) {
            return;
        }

        if (this.state === GAME_STATES.GAME_OVER) {
            this.particles.update(dt, false);
            if (this.level) {
                this.level.player.animController.update(dt);
            }
            if (this.input.wasAnyPressed(["Space", "Enter", "KeyR"])) {
                this.restartLevel();
            }
            return;
        }

        if (this.state === GAME_STATES.LEVEL_COMPLETE) {
            this.particles.update(dt, false);
            if (this.level) {
                this.level.player.animController.update(dt);
            }
            if (this.input.wasAnyPressed(["Space", "Enter"])) {
                const nextIndex = this.levelManager.currentIndex + 1;
                if (nextIndex < this.levelManager.count) {
                    this.loadLevel(nextIndex);
                    this.state = GAME_STATES.PLAYING;
                    this._syncUI();
                } else {
                    this.state = GAME_STATES.VICTORY;
                }
            }
            return;
        }

        if (this.state === GAME_STATES.VICTORY) {
            this.particles.update(dt, false);
            if (this.level) {
                this.level.player.animController.update(dt);
            }
            if (this.input.wasAnyPressed(["Space", "Enter"])) {
                this.startGame();
            }
            return;
        }

        // PLAYING STATE
        this._updateChronos(dt);
        this._updatePlayingLevel(dt);
    }

    _updateChronos(dt) {
        if (this.chronos.active) {
            this.chronos.remaining -= dt;
            if (this.chronos.remaining <= 0) {
                this.chronos.active = false;
                this.chronos.remaining = 0;
                this.chronos.cooldown = this.chronos.maxCooldown;
            }
        } else {
            if (this.chronos.cooldown > 0) {
                this.chronos.cooldown = Math.max(0, this.chronos.cooldown - dt);
            }
            if (this.chronos.cooldown <= 0 && this.input.wasAnyPressed(["ShiftLeft", "ShiftRight", "KeyF"])) {
                this.chronos.active = true;
                this.chronos.remaining = this.chronos.duration;
                this.level.player.animController.triggerInteract();
                this.audio.playChronosPulse();
                this.particles.emitRuneBurst(
                    this.level.player.x + this.level.player.w * 0.5,
                    this.level.player.y + this.level.player.h * 0.5,
                    18
                );
            }
        }
    }

    _updatePlayingLevel(dt) {
        const lvl = this.level;
        const bounds = { width: this.width, height: this.height };

        // 1. Update switches and rebuild active channels
        this.channels.clear();
        for (const plate of lvl.pressurePlates) {
            plate.update(dt, lvl.player, lvl.stoneBlocks, this.chronos.active, this.audio);
            if (plate.active) {
                this.channels.add(plate.channel);
            }
        }
        for (const lever of lvl.levers) {
            const pulled = lever.update(dt, lvl.player, this.input, this.audio);
            if (pulled) {
                lvl.player.animController.triggerInteract();
            }
            if (lever.active) {
                this.channels.add(lever.channel);
            }
        }

        // 2. Update mechanisms (gates, bridges, moving platforms, decorative gears)
        for (const gate of lvl.sandGates) {
            gate.update(dt, this.channels, this.chronos.active);
        }
        for (const bridge of lvl.chronosBridges) {
            bridge.update(dt, this.chronos.active);
        }
        for (const mp of lvl.movingPlatforms) {
            mp.update(dt, this.chronos.active, this.channels);
        }
        for (const up of lvl.unstablePlatforms || []) {
            up.update(dt, lvl.player, this.chronos.active, this.particles);
        }
        for (const gear of lvl.gears) {
            gear.update(dt, this.chronos.active, this.channels);
        }

        // 3. Collect all active solids
        const solids = [
            ...lvl.platforms,
            ...(lvl.unstablePlatforms || []),
            ...lvl.movingPlatforms,
            ...lvl.chronosBridges,
            ...lvl.sandGates,
            ...lvl.stoneBlocks
        ];

        // 4. Update pushable stone blocks
        lvl.player.pushing = false;
        for (const block of lvl.stoneBlocks) {
            block.update(dt, lvl.player, solids, bounds);
        }

        // 5. Update player physics & check abyss fall
        const fellOut = lvl.player.update(dt, this.input, solids, bounds, this.audio, this.particles);
        if (fellOut) {
            lvl.player.animController.triggerDamage(true);
            this.audio.playHazard();
            this.state = GAME_STATES.GAME_OVER;
            return;
        }

        // 6. Check hazards
        if (window.CollisionSystem.detectHazard(lvl.player, lvl.hazards)) {
            lvl.player.animController.triggerDamage(true);
            this.audio.playHazard();
            this.state = GAME_STATES.GAME_OVER;
            return;
        }

        // 7. Update Time Shards
        let collectedCount = 0;
        for (const shard of lvl.shards) {
            shard.update(dt, lvl.player, this.audio, this.particles);
            if (shard.collected) collectedCount++;
        }

        // 8. Update Obelisk & check completion
        const allCollected = collectedCount === lvl.shards.length;
        lvl.obelisk.update(dt, allCollected, this.audio);
        if (lvl.obelisk.checkReached(lvl.player)) {
            lvl.player.animController.triggerVictory(true);
            this.particles.emitRuneBurst(
                lvl.player.x + lvl.player.w * 0.5,
                lvl.player.y + 8,
                22
            );
            if (this.levelManager.currentIndex === this.levelManager.count - 1) {
                this.state = GAME_STATES.VICTORY;
            } else {
                this.state = GAME_STATES.LEVEL_COMPLETE;
            }
        }

        // 9. Update atmospheric & burst particles
        this.particles.update(dt, this.chronos.active);
    }

    render(dt) {
        this.renderer.render(
            this.ctx,
            this.state,
            this.level,
            this.chronos,
            this.particles,
            dt
        );
    }
}

window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;
    const game = new Game(canvas);
    game.init();
    window.__obeliskGame = game;
});
