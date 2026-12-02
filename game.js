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
            levelMenu: document.getElementById("levelMenu"),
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

        // Preload Level 1 behind title screen (or jump directly to ?chamber=1..5 if specified)
        const params = new URLSearchParams(window.location.search);
        const requestedChamber = parseInt(params.get("chamber"), 10);
        if (Number.isInteger(requestedChamber) && requestedChamber >= 1 && requestedChamber <= this.levelManager.count) {
            this.loadLevel(requestedChamber - 1, { unlockIfNeeded: true });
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
        if (this.ui.levelPill && this.ui.levelMenu) {
            this.ui.levelPill.addEventListener("click", (e) => {
                e.stopPropagation();
                this.ui.levelMenu.hidden = !this.ui.levelMenu.hidden;
            });
            document.addEventListener("click", (e) => {
                if (!this.ui.levelMenu.hidden && !this.ui.levelMenu.contains(e.target)) {
                    this.ui.levelMenu.hidden = true;
                }
            });
        }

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
            this.ui.levelPill.textContent = `Level ${this.level.roman} / V ▾`;
        }
        if (this.ui.btnPause) {
            this.ui.btnPause.textContent = this.state === GAME_STATES.PAUSED ? "Resume" : "Pause";
        }
        this._renderLevelMenu();
    }

    _renderLevelMenu() {
        if (!this.ui.levelMenu) return;
        const summaries = this.levelManager.getLevelSummaries();
        this.ui.levelMenu.innerHTML = "";
        for (const item of summaries) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `level-item${item.current ? " is-current" : ""}`;
            btn.disabled = !item.unlocked;

            const mark = item.completed ? "✓ " : (!item.unlocked ? "🔒 " : "");
            const labelSpan = document.createElement("span");
            labelSpan.textContent = `${mark}${item.roman}. ${item.name}`;

            const diffSpan = document.createElement("span");
            diffSpan.className = "level-diff";
            diffSpan.textContent = item.difficulty;

            btn.appendChild(labelSpan);
            btn.appendChild(diffSpan);

            btn.addEventListener("click", () => {
                if (!item.unlocked || this.levelManager.transition.active) return;
                this.audio.unlock();
                this.ui.levelMenu.hidden = true;
                this.transitionToLevel(item.index);
            });
            this.ui.levelMenu.appendChild(btn);
        }
    }

    loadLevel(index, options = {}) {
        this.level = this.levelManager.loadLevel(index, options);
        this.channels.clear();
        this.particles.particles.length = 0;
        this.chronos.active = false;
        this.chronos.remaining = 0;
        this.chronos.cooldown = 0;
        this._syncUI();
    }

    transitionToLevel(index) {
        this.levelManager.beginTransition(
            index,
            (targetIdx) => {
                this.loadLevel(targetIdx);
                this.state = GAME_STATES.PLAYING;
                this._syncUI();
            }
        );
    }

    startGame() {
        this.loadLevel(0);
        this.state = GAME_STATES.PLAYING;
        this._syncUI();
    }

    restartLevel({ useCheckpoint = false } = {}) {
        this.level = this.levelManager.resetLevel({ useCheckpoint });
        this.channels.clear();
        this.particles.particles.length = 0;
        this.chronos.active = false;
        this.chronos.remaining = 0;
        this.chronos.cooldown = 0;
        this.state = GAME_STATES.PLAYING;
        if (useCheckpoint && this.level) {
            if (typeof this.levelManager.beginFadeIn === "function") {
                this.levelManager.beginFadeIn(0.28);
            }
            this.particles.emitRuneBurst(
                this.level.player.x + this.level.player.w * 0.5,
                this.level.player.y + this.level.player.h * 0.5,
                16
            );
        }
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
        // Handle active level fade transition
        if (this.levelManager.transition.active) {
            this.levelManager.updateTransition(dt);
            this.particles.update(dt, false);
            return;
        }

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
                this.restartLevel({ useCheckpoint: false });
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
            if (this.input.wasAnyPressed(["Space", "Enter"])) {
                this.restartLevel({ useCheckpoint: this.levelManager.hasActiveCheckpoint() });
            }
            return;
        }

        if (this.state === GAME_STATES.LEVEL_COMPLETE) {
            this.completeTimer = (this.completeTimer || 0) + dt;
            this.particles.update(dt, false);
            if (this.level) {
                this.level.player.animController.update(dt);
            }
            if (this.input.wasAnyPressed(["Space", "Enter"])) {
                const nextIndex = this.levelManager.currentIndex + 1;
                if (nextIndex < this.levelManager.count) {
                    this.transitionToLevel(nextIndex);
                } else {
                    this.state = GAME_STATES.VICTORY;
                    this.completeTimer = 0;
                    this._syncUI();
                }
            }
            return;
        }

        if (this.state === GAME_STATES.VICTORY) {
            this.completeTimer = (this.completeTimer || 0) + dt;
            this.particles.update(dt, false);
            if (this.level) {
                this.level.player.animController.update(dt);
            }
            if (this.input.wasAnyPressed(["Space", "Enter"])) {
                this.transitionToLevel(0);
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
        lvl.elapsedTime = (lvl.elapsedTime || 0) + dt;
        const awardOnce = (key, points, x, y, label = null) => {
            if (!lvl.awardedEvents) lvl.awardedEvents = new Set();
            if (lvl.awardedEvents.has(key)) return;
            lvl.awardedEvents.add(key);
            this.levelManager.addScore(lvl, points, x, y, label);
        };

        // 1. Update switches and rebuild active channels
        this.channels.clear();
        lvl.pressurePlates.forEach((plate, idx) => {
            const wasActive = plate.active;
            plate.update(dt, lvl.player, lvl.stoneBlocks, this.chronos.active, this.audio);
            if (plate.active) {
                this.channels.add(plate.channel);
                if (!wasActive) {
                    awardOnce(`plate_${idx}`, 75, plate.x + plate.w * 0.5, plate.y - 12);
                }
            }
        });
        lvl.levers.forEach((lever, idx) => {
            const pulled = lever.update(dt, lvl.player, this.input, this.audio, this.channels);
            if (pulled) {
                lvl.player.animController.triggerInteract();
                awardOnce(`lever_${idx}`, 75, lever.x + lever.w * 0.5, lever.y - 14);
            }
            if (lever.active) {
                this.channels.add(lever.channel);
            }
        });
        (lvl.gearLocks || []).forEach((lock, idx) => {
            const triggered = lock.update(dt, lvl.player, this.input, this.audio, this.particles);
            if (triggered) {
                lvl.player.animController.triggerInteract();
                awardOnce(`gearlock_${idx}`, 75, lock.x + lock.w * 0.5, lock.y - 16);
            }
            if (lock.active) {
                this.channels.add(lock.channel);
            }
        });

        // 2. Update rotating gears (including direct E-key interaction) & channel propagation
        lvl.gears.forEach((gear, idx) => {
            const interacted = gear.update(dt, this.chronos.active, this.channels, lvl.player, this.input, this.audio, this.particles);
            if (interacted) {
                lvl.player.animController.triggerInteract();
                awardOnce(`gear_${idx}`, 75, gear.x, gear.y - gear.radius - 10);
            }
            if (gear.freezeTimer > 0 && gear.freezeChannel) {
                this.channels.add(gear.freezeChannel);
            }
        });

        // 3. Update mechanisms (gates, bridges, moving & unstable platforms)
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
        for (const hazard of lvl.hazards || []) {
            if (typeof hazard.update === "function") {
                hazard.update(dt, this.chronos.active);
            }
        }
        for (const enemy of lvl.enemies || []) {
            enemy.update(dt, this.chronos.active, lvl.player, this.audio);
        }
        for (const vent of lvl.windVents || []) {
            vent.update(dt, lvl.player, this.channels, this.chronos.active, this.particles);
        }

        // 3b. Update Dynamic Desert Wind System + gust transition audio swell
        if (lvl.wind) {
            const prevTier = lvl.wind.tier;
            lvl.wind.update(dt, this.chronos.active, lvl.player, this.particles);
            if (prevTier !== lvl.wind.tier && (lvl.wind.tier === "moderate" || lvl.wind.tier === "strong")) {
                if (typeof this.audio.playWindGust === "function") {
                    this.audio.playWindGust(lvl.wind.intensity);
                }
            }
        }
        const windForce = lvl.wind ? lvl.wind.getPlayerForce(this.chronos.active) : 0;

        // 4. Collect all active solids (including any solid gear boarding decks)
        const gearDecks = lvl.gears.filter((g) => g.deck).map((g) => g.deck);
        const solids = [
            ...lvl.platforms,
            ...(lvl.unstablePlatforms || []),
            ...lvl.movingPlatforms,
            ...gearDecks,
            ...lvl.chronosBridges,
            ...lvl.sandGates,
            ...lvl.stoneBlocks
        ];

        // 4b. Update pushable stone blocks
        lvl.player.pushing = false;
        for (const block of lvl.stoneBlocks) {
            block.update(dt, lvl.player, solids, bounds, this.input);
        }

        // 5. Update player physics (with dynamic wind push) & check abyss fall
        const fellOut = lvl.player.update(dt, this.input, solids, bounds, this.audio, this.particles, windForce);
        if (fellOut) {
            lvl.deaths = (lvl.deaths || 0) + 1;
            lvl.player.animController.triggerDamage(true);
            this.audio.playHazard();
            this.state = GAME_STATES.GAME_OVER;
            return;
        }

        // 6. Check hazards & patrolling enemies
        const hitEnemy = (lvl.enemies || []).some((e) => e.checkHit(lvl.player));
        if (hitEnemy || window.CollisionSystem.detectHazard(lvl.player, lvl.hazards)) {
            lvl.deaths = (lvl.deaths || 0) + 1;
            lvl.player.animController.triggerDamage(true);
            this.audio.playHazard();
            this.state = GAME_STATES.GAME_OVER;
            return;
        }

        // 7. Update Checkpoints & Time Shards
        for (const cp of lvl.checkpoints || []) {
            if (cp.update(dt, lvl.player, this.audio, this.particles)) {
                awardOnce(`cp_${cp.id}`, 100, cp.x + cp.w * 0.5, cp.y - 10);
                this.levelManager.activateCheckpoint(cp, lvl);
            }
        }

        let collectedCount = 0;
        for (const shard of lvl.shards) {
            const picked = shard.update(dt, lvl.player, this.audio, this.particles);
            if (picked) {
                this.levelManager.addScore(lvl, 150, shard.x + shard.w * 0.5, shard.y - 6);
            }
            if (shard.collected) collectedCount++;
        }

        let collectedRelics = 0;
        for (const relic of lvl.relics || []) {
            const picked = relic.update(dt, lvl.player, this.audio, this.particles);
            if (picked) {
                this.levelManager.addScore(lvl, relic.value, relic.x + relic.w * 0.5, relic.y - 6, `+${relic.value} RELIC`);
            }
            if (relic.collected) collectedRelics++;
        }
        if ((lvl.relics || []).length > 0 && collectedRelics === lvl.relics.length) {
            awardOnce("all_relics", 250, lvl.player.x + lvl.player.w * 0.5, lvl.player.y - 24, "+250 ALL RELICS");
        }

        // 8. Update Obelisk(s), Exit Archway & evaluate level completion condition
        const allCollected = collectedCount >= lvl.completionCondition.requiredShards;
        const obelisks = lvl.obelisks && lvl.obelisks.length ? lvl.obelisks : [lvl.obelisk];
        obelisks.forEach((obelisk, idx) => {
            const wasDiscovered = obelisk.discovered;
            const wasAwakened = obelisk.awakened;
            if (obelisk.update(dt, allCollected, this.audio, lvl.player, this.input, this.particles, collectedCount)) {
                lvl.player.animController.triggerInteract();
            }
            if (!wasDiscovered && obelisk.discovered) {
                awardOnce(`ob_disc_${idx}`, 150, obelisk.x + obelisk.w * 0.5, obelisk.y - 14, "+150 FOUND");
            }
            if (!wasAwakened && obelisk.awakened) {
                awardOnce(`ob_awak_${idx}`, 250, obelisk.x + obelisk.w * 0.5, obelisk.y - 18, "+250 AWAKENED");
            }
        });
        const allAwakened = obelisks.every((o) => o.awakened);
        lvl.exitPortal.update(dt, allAwakened);

        const completion = this.levelManager.evaluateCompletion(lvl, collectedCount);
        if (completion.exited) {
            lvl.player.animController.triggerVictory(true);
            if (typeof this.particles.emitVictoryFountain === "function") {
                this.particles.emitVictoryFountain(lvl.exitPortal.x + lvl.exitPortal.w * 0.5, lvl.exitPortal.y + 18);
            } else {
                this.particles.emitRuneBurst(lvl.player.x + lvl.player.w * 0.5, lvl.player.y + 8, 22);
            }
            if (typeof this.audio.playVictoryFanfare === "function") {
                this.audio.playVictoryFanfare();
            }
            this.completeTimer = 0;
            const { hasNext } = this.levelManager.completeCurrentLevel(lvl);
            this._syncUI();
            this.state = hasNext ? GAME_STATES.LEVEL_COMPLETE : GAME_STATES.VICTORY;
        }

        // 9. Update floating score popups & atmospheric particles
        for (let i = (lvl.floatingScores || []).length - 1; i >= 0; i--) {
            const fs = lvl.floatingScores[i];
            fs.life -= dt;
            fs.y -= 26 * dt;
            if (fs.life <= 0) {
                lvl.floatingScores.splice(i, 1);
            }
        }
        this.particles.update(dt, this.chronos.active);
    }

    render(dt) {
        this.renderer.render(
            this.ctx,
            this.state,
            this.level,
            this.chronos,
            this.particles,
            dt,
            {
                hasCheckpoint: this.levelManager.hasActiveCheckpoint(),
                transitionAlpha: this.levelManager.getTransitionAlpha(),
                scoreStats: this.levelManager.lastCompletionStats,
                totalScore: this.levelManager.getTotalScore(),
                completeTimer: this.completeTimer || 0,
                bestScores: this.levelManager.bestScores,
                nextLevelSummary: this.levelManager.currentIndex + 1 < this.levelManager.count
                    ? this.levelManager.levels[this.levelManager.currentIndex + 1]
                    : null
            }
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
