/**
 * Illustrated 2D Fantasy Renderer for "Obelisk: Sands of Time"
 * Features multi-layered sandstone textures, smooth gradients, atmospheric light shafts,
 * realistic shadows, glowing runes, and zero pixel-art edges.
 */
class ParticleSystem {
    constructor() {
        this.particles = [];
        this.rings = [];
        this.ambientMotes = Array.from({ length: 34 }, () => ({
            x: Math.random() * 960,
            y: Math.random() * 540,
            r: 1.1 + Math.random() * 2.2,
            vx: (Math.random() - 0.5) * 14,
            vy: -6 - Math.random() * 14,
            alpha: 0.18 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2
        }));
    }

    emitSandBurst(x, y, count = 8) {
        for (let i = 0; i < count; i++) {
            const angle = -Math.PI * Math.random();
            const speed = 28 + Math.random() * 75;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 15,
                r: 2 + Math.random() * 3,
                life: 0.35 + Math.random() * 0.3,
                maxLife: 0.65,
                color: "#e6b877"
            });
        }
    }

    emitRuneBurst(x, y, count = 14) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
            const speed = 40 + Math.random() * 110;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                r: 2.2 + Math.random() * 3.4,
                life: 0.55 + Math.random() * 0.35,
                maxLife: 0.9,
                color: i % 2 === 0 ? "#7cfcf4" : "#ffd984"
            });
        }
    }

    emitSparkBurst(x, y, count = 12) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
            const speed = 55 + Math.random() * 95;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 25,
                r: 1.8 + Math.random() * 2.4,
                life: 0.35 + Math.random() * 0.25,
                maxLife: 0.6,
                color: i % 2 === 0 ? "#ffe38f" : "#67f7ee"
            });
        }
    }

    emitVictoryFountain(x, y, count = 28) {
        for (let i = 0; i < count; i++) {
            const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
            const speed = 90 + Math.random() * 140;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                r: 2.4 + Math.random() * 3.5,
                life: 0.75 + Math.random() * 0.45,
                maxLife: 1.2,
                color: i % 3 === 0 ? "#ffffff" : (i % 2 === 0 ? "#7cfcf4" : "#f7c76b")
            });
        }
    }

    emitWindUpdraft(x, y) {
        this.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 16,
            vy: -135 - Math.random() * 95,
            r: 1.8 + Math.random() * 2.2,
            life: 0.42 + Math.random() * 0.25,
            maxLife: 0.67,
            color: Math.random() > 0.4 ? "#8efbf4" : "#f7cf78"
        });
    }

    emitJumpRing(x, y, color = "rgba(247, 212, 148, 0.72)") {
        this.rings.push({
            x,
            y,
            rx: 7,
            ry: 2.5,
            maxRx: 22,
            life: 0.28,
            maxLife: 0.28,
            color
        });
    }

    emitChronosTrail(x, y) {
        this.particles.push({
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 14,
            vy: -18 - Math.random() * 20,
            r: 2.0 + Math.random() * 1.8,
            life: 0.26 + Math.random() * 0.14,
            maxLife: 0.4,
            color: Math.random() > 0.35 ? "#6cf9f0" : "#ffe08c"
        });
    }

    update(dt, chronosActive) {
        const timeScale = chronosActive ? 0.35 : 1;
        for (const m of this.ambientMotes) {
            m.phase += dt * 1.4;
            m.x += (m.vx + Math.sin(m.phase) * 6) * dt * timeScale;
            m.y += m.vy * dt * timeScale;
            if (m.y < -10) {
                m.y = 550;
                m.x = Math.random() * 960;
            }
            if (m.x < -10) m.x = 970;
            if (m.x > 970) m.x = -10;
        }

        for (let i = this.rings.length - 1; i >= 0; i--) {
            const ring = this.rings[i];
            ring.life -= dt;
            if (ring.life <= 0) {
                this.rings.splice(i, 1);
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 180 * dt;
        }
    }

    render(ctx, chronosActive) {
        ctx.save();
        for (const m of this.ambientMotes) {
            ctx.globalAlpha = m.alpha * (0.7 + 0.3 * Math.sin(m.phase * 1.5));
            ctx.fillStyle = chronosActive ? "#8efbf4" : "#ffe1a6";
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
        }

        for (const r of this.rings) {
            const p = 1 - Math.max(0, r.life / r.maxLife);
            const curRx = r.rx + (r.maxRx - r.rx) * p;
            const curRy = r.ry + 3.5 * p;
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, curRx, curRy, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        for (const p of this.particles) {
            const t = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = t;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * t, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

class IllustratedRenderer {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.environmentRenderer = new window.EnvironmentRenderer(width, height);
        this.platformRenderer = new window.PlatformRenderer(this.environmentRenderer.sandstonePattern);
        this.characterRenderer = new window.ExplorerCharacterRenderer();
        this.assets = this._loadSvgAssets();
        this.gearRenderer = new window.GearSystemRenderer(this.assets.gear);
        this.time = 0;
    }

    _loadSvgAssets() {
        const paths = {
            explorer: "assets/player/explorer.svg",
            pillar: "assets/environment/sandstone_pillar.svg",
            gear: "assets/gears/brass_gear.svg",
            obelisk: "assets/obelisks/time_obelisk.svg",
            aura: "assets/effects/chronos_aura.svg"
        };
        const images = {};
        for (const [key, src] of Object.entries(paths)) {
            const img = new Image();
            img.src = src;
            images[key] = img;
        }
        return images;
    }

    render(ctx, state, level, chronosState, particles, dt, options = {}) {
        this.time += dt;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        if (!level) {
            particles.render(ctx, false);
            this._renderTitleOverlay(ctx, options);
            return;
        }

        // Layers 1-3: Distant mountains, temple structures, monoliths, staircases, middle pillars & sunbeams
        this.environmentRenderer.renderBackgroundLayers(ctx, level, this.time, chronosState.active);
        if (level.wind) level.wind.renderBack(ctx);

        // Animated mechanical gears, thermal updraft vents & Chronos bridges
        this._renderGears(ctx, level.gears, level.gearLocks, chronosState.active);
        this._renderWindVents(ctx, level.windVents || [], chronosState.active);
        this._renderChronosBridges(ctx, level.chronosBridges);

        // Layer 5: Interactive gameplay platforms (permanent, elevated, narrow, unstable, moving, gear-controlled)
        this.platformRenderer.renderStaticPlatforms(ctx, level.platforms);
        this.platformRenderer.renderUnstablePlatforms(ctx, level.unstablePlatforms || []);
        this.platformRenderer.renderMovingPlatforms(ctx, level.movingPlatforms);
        this._renderSandGates(ctx, level.sandGates);
        this._renderHazards(ctx, level.hazards);
        this._renderPressurePlates(ctx, level.pressurePlates);
        this._renderLevers(ctx, level.levers);
        this._renderGearLocks(ctx, level.gearLocks || []);
        this._renderCheckpoints(ctx, level.checkpoints || []);
        this._renderStoneBlocks(ctx, level.stoneBlocks);
        this._renderExitPortal(ctx, level.exitPortal);
        const obelisks = level.obelisks && level.obelisks.length ? level.obelisks : [level.obelisk];
        for (const ob of obelisks) {
            this._renderObelisk(ctx, ob);
        }
        this._renderShards(ctx, level.shards);
        this._renderRelics(ctx, level.relics || []);
        this._renderEnemies(ctx, level.enemies || []);
        this._renderPlayer(ctx, level.player, chronosState.active);

        // Layer 4: Foreground desert rocks, sand drifts & atmospheric desert wind gusts
        this.environmentRenderer.renderForegroundLayer(ctx, level);

        // Environmental mystic shrine wisps around hidden/veiled alcoves in Level 3
        if (level.index === 2 && level.obelisk) {
            this._renderShrineWisps(ctx, level.obelisk, chronosState.active);
        }

        particles.render(ctx, chronosState.active);
        this._renderFloatingScores(ctx, level.floatingScores || []);
        if (level.wind) level.wind.renderFront(ctx);
        this._renderAtmosphericVignette(ctx, chronosState);
        if (state !== "TITLE") {
            this._renderHUD(ctx, level, chronosState);
        }

        if (state === "TITLE") {
            this._renderTitleOverlay(ctx, options);
        } else if (state === "PAUSED") {
            const collectedP = level.shards.filter((s) => s.collected).length;
            this._renderModalOverlay(ctx, "Chamber Paused", `Level ${level.roman} • Shards: ${collectedP}/${level.shards.length} • Score: ${level.score || 0}`, [
                "Press P or Esc to Resume",
                "Press R to Restart Chamber"
            ]);
        } else if (state === "GAME_OVER") {
            const retryLines = options.hasCheckpoint
                ? [
                    `Score Preserved: ${level.score || 0} pts  •  Checkpoint Active`,
                    "Press Space or Enter to Respawn at Checkpoint"
                ]
                : [
                    `Chamber Score: ${level.score || 0} pts`,
                    "Press R or Space to Retry Chamber"
                ];
            this._renderModalOverlay(ctx, "Consumed by the Sands", "The chamber's traps claimed the explorer.", retryLines);
        } else if (state === "LEVEL_COMPLETE") {
            this._renderLevelCompleteOverlay(ctx, level, options);
        } else if (state === "VICTORY") {
            this._renderVictoryOverlay(ctx, level, options);
        }

        // Smooth golden-sand level transition fade
        const transitionAlpha = options.transitionAlpha || 0;
        if (transitionAlpha > 0.005) {
            ctx.save();
            const fadeGrad = ctx.createRadialGradient(
                this.width * 0.5, this.height * 0.5, 40,
                this.width * 0.5, this.height * 0.5, this.width * 0.72
            );
            fadeGrad.addColorStop(0, `rgba(42, 24, 12, ${transitionAlpha})`);
            fadeGrad.addColorStop(1, `rgba(14, 7, 3, ${Math.min(1, transitionAlpha * 1.1)})`);
            ctx.fillStyle = fadeGrad;
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.restore();
        }
    }

    _renderGears(ctx, gears, gearLocks, chronosActive) {
        this.gearRenderer.render(ctx, gears, gearLocks, this.time, chronosActive);
    }

    _renderWindVents(ctx, vents, chronosActive) {
        for (const v of vents) {
            ctx.save();
            const cx = v.x + v.w * 0.5;
            if (v.active) {
                const colGrad = ctx.createLinearGradient(0, v.y + v.h, 0, v.y);
                colGrad.addColorStop(0, "rgba(116, 248, 240, 0.28)");
                colGrad.addColorStop(0.6, "rgba(248, 208, 128, 0.14)");
                colGrad.addColorStop(1, "rgba(116, 248, 240, 0)");
                ctx.fillStyle = colGrad;
                ctx.fillRect(v.x + 4, v.y, v.w - 8, v.h);

                // Animated rising thermal air chevrons
                ctx.strokeStyle = chronosActive ? "rgba(128, 255, 248, 0.55)" : "rgba(255, 224, 152, 0.45)";
                ctx.lineWidth = 1.6;
                for (let i = 0; i < 4; i++) {
                    const p = ((v.phase * 0.22 + i * 0.25) % 1);
                    const ry = v.y + v.h - p * v.h;
                    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
                    ctx.beginPath();
                    ctx.moveTo(cx - 10, ry + 5);
                    ctx.lineTo(cx, ry);
                    ctx.lineTo(cx + 10, ry + 5);
                    ctx.stroke();
                }
            }
            ctx.globalAlpha = 1;
            // Ancient bronze emitter grate at base of updraft
            ctx.fillStyle = "#5c391c";
            ctx.strokeStyle = v.active ? "#7cfcf4" : "#8c5c2e";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(v.x, v.y + v.h - 6, v.w, 8, 3);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    _renderChronosBridges(ctx, bridges) {
        for (const b of bridges) {
            ctx.save();
            ctx.globalAlpha = b.alpha;
            if (b.solid) {
                const glow = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
                glow.addColorStop(0, "#50ded6");
                glow.addColorStop(0.5, "#d8fffc");
                glow.addColorStop(1, "#50ded6");
                ctx.fillStyle = glow;
                ctx.shadowColor = "#5ce8de";
                ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.roundRect(b.x, b.y, b.w, b.h, 7);
                ctx.fill();
            } else {
                ctx.strokeStyle = "#7ff5ed";
                ctx.lineWidth = 2;
                ctx.setLineDash([8, 6]);
                ctx.beginPath();
                ctx.roundRect(b.x, b.y, b.w, b.h, 7);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();
        }
    }

    _renderSandGates(ctx, gates) {
        for (const g of gates) {
            ctx.save();
            const grad = ctx.createLinearGradient(g.x, g.y, g.x + g.w, g.y);
            grad.addColorStop(0, "#755034");
            grad.addColorStop(0.5, "#b38354");
            grad.addColorStop(1, "#52331e");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(g.x, g.y, g.w, g.h, 4);
            ctx.fill();

            ctx.strokeStyle = "#f2c67c";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Glowing vertical rune slit
            ctx.fillStyle = g.solid ? "#e5894b" : "#67f7ee";
            ctx.fillRect(g.x + g.w * 0.5 - 2, g.y + 12, 4, Math.max(8, g.h - 24));
            ctx.restore();
        }
    }

    _renderHazards(ctx, hazards) {
        for (const h of hazards) {
            ctx.save();
            if (h.kind === "blade") {
                // Carved bronze track rail + oscillating spinning blade trap
                if (h.moving) {
                    const tx = h.endX !== null ? h.endX : h.baseX;
                    const ty = h.endY !== null ? h.endY : h.baseY;
                    ctx.strokeStyle = "rgba(180, 128, 68, 0.42)";
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(h.baseX + h.w * 0.5, h.baseY + h.h * 0.5);
                    ctx.lineTo(tx + h.w * 0.5, ty + h.h * 0.5);
                    ctx.stroke();
                }
                const cx = h.x + h.w * 0.5;
                const cy = h.y + h.h * 0.5;
                const r = Math.min(h.w, h.h) * 0.52;
                ctx.translate(cx, cy);
                ctx.rotate(h.angle || 0);

                // Notched bronze disc teeth
                const teeth = 8;
                ctx.fillStyle = h.frozen ? "#6cb9c4" : "#c78542";
                ctx.strokeStyle = h.frozen ? "#9efff9" : "#3a1f0e";
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                for (let t = 0; t < teeth * 2; t++) {
                    const ang = (Math.PI * t) / teeth;
                    const rad = t % 2 === 0 ? r + 3 : r - 2;
                    const px = Math.cos(ang) * rad;
                    const py = Math.sin(ang) * rad;
                    if (t === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = h.frozen ? "#8cfff7" : "#f28c4b";
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
                ctx.fill();
            } else if (h.kind === "sandpit") {
                const pitGrad = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
                pitGrad.addColorStop(0, "rgba(18, 9, 4, 0.85)");
                pitGrad.addColorStop(1, "#0d0603");
                ctx.fillStyle = pitGrad;
                ctx.fillRect(h.x, h.y, h.w, h.h);

                // Glowing ember/crimson warning shimmer
                ctx.strokeStyle = "rgba(235, 110, 62, 0.65)";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(h.x, h.y + 2);
                ctx.lineTo(h.x + h.w, h.y + 2);
                ctx.stroke();
            } else {
                const count = Math.max(3, Math.floor(h.w / 14));
                const step = h.w / count;
                for (let i = 0; i < count; i++) {
                    const sx = h.x + i * step;
                    const grad = ctx.createLinearGradient(sx, h.y, sx + step, h.y + h.h);
                    grad.addColorStop(0, "#d8a463");
                    grad.addColorStop(1, "#5c3419");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.moveTo(sx, h.y + h.h);
                    ctx.lineTo(sx + step * 0.5, h.y);
                    ctx.lineTo(sx + step, h.y + h.h);
                    ctx.closePath();
                    ctx.fill();
                }
            }
            ctx.restore();
        }
    }

    _renderPressurePlates(ctx, plates) {
        for (const p of plates) {
            ctx.save();
            const pressY = p.y + p.depress * 5;
            ctx.fillStyle = "#5c391c";
            ctx.fillRect(p.x - 4, p.y + 5, p.w + 8, 6);

            const grad = ctx.createLinearGradient(p.x, pressY, p.x + p.w, pressY);
            grad.addColorStop(0, p.active ? "#5ce8de" : "#e3a84e");
            grad.addColorStop(1, p.active ? "#2f9f98" : "#9c6623");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(p.x, pressY, p.w, 7, 3);
            ctx.fill();
            ctx.restore();
        }
    }

    _renderLevers(ctx, levers) {
        for (const l of levers) {
            ctx.save();
            const cx = l.x + l.w * 0.5;
            const by = l.y + l.h;

            // Pedestal
            ctx.fillStyle = "#8c5b2e";
            ctx.beginPath();
            ctx.roundRect(l.x + 3, by - 10, l.w - 6, 10, 3);
            ctx.fill();

            // Lever arm
            const angle = -0.55 + l.pullAnim * 1.1;
            ctx.translate(cx, by - 9);
            ctx.rotate(angle);
            ctx.strokeStyle = "#f2c87b";
            ctx.lineWidth = 4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -24);
            ctx.stroke();

            ctx.fillStyle = l.active ? "#65f7ee" : "#e39543";
            ctx.beginPath();
            ctx.arc(0, -25, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            if (l.label) {
                ctx.save();
                ctx.fillStyle = l.active ? "#8ffcf4" : (l.locked ? "rgba(235, 180, 120, 0.5)" : "#f2cf88");
                ctx.font = "bold 10px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(l.label, cx, by + 11);
                ctx.restore();
            }

            if (l.nearPlayer) {
                ctx.save();
                const text = l.locked ? "Pull Mech I First" : (l.active ? "[E] Active" : "[E] Activate");
                ctx.font = "bold 11px system-ui, sans-serif";
                const pw = Math.max(28, ctx.measureText(text).width + 16);
                ctx.fillStyle = "rgba(20, 12, 8, 0.9)";
                ctx.beginPath();
                ctx.roundRect(cx - pw * 0.5, l.y - 26, pw, 22, 6);
                ctx.fill();
                ctx.strokeStyle = l.locked ? "#e5894b" : "#f0c678";
                ctx.lineWidth = 1.2;
                ctx.stroke();
                ctx.fillStyle = l.locked ? "#ffd0a8" : "#fff1cf";
                ctx.textAlign = "center";
                ctx.fillText(text, cx, l.y - 11);
                ctx.restore();
            }
        }
    }

    _renderStoneBlocks(ctx, blocks) {
        for (const b of blocks) {
            ctx.save();
            ctx.fillStyle = "rgba(18, 9, 4, 0.4)";
            ctx.fillRect(b.x + 3, b.y + b.h - 2, b.w - 2, 6);

            const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
            grad.addColorStop(0, "#e5b272");
            grad.addColorStop(0.55, "#b37b42");
            grad.addColorStop(1, "#724621");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(b.x, b.y, b.w, b.h, 5);
            ctx.fill();

            ctx.strokeStyle = "#f6d79d";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Carved diamond glyph
            ctx.strokeStyle = "#5ce8de";
            ctx.lineWidth = 1.8;
            const cx = b.x + b.w * 0.5;
            const cy = b.y + b.h * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx, cy - 8);
            ctx.lineTo(cx + 8, cy);
            ctx.lineTo(cx, cy + 8);
            ctx.lineTo(cx - 8, cy);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }
    }

    _renderGearLocks(ctx, gearLocks) {
        for (const lock of gearLocks) {
            ctx.save();
            const cx = lock.x + lock.w * 0.5;
            const by = lock.y + lock.h;

            // Pedestal shaft
            const grad = ctx.createLinearGradient(lock.x, lock.y, lock.x + lock.w, by);
            grad.addColorStop(0, "#dfaa68");
            grad.addColorStop(1, "#6f421d");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(lock.x + 4, lock.y + 12, lock.w - 8, lock.h - 12, 3);
            ctx.fill();
            ctx.strokeStyle = "rgba(42, 20, 8, 0.78)";
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // Chronos crystal top
            const orbY = lock.y + 8;
            const aura = ctx.createRadialGradient(cx, orbY, 2, cx, orbY, lock.active ? 26 : 16);
            aura.addColorStop(0, lock.active ? "rgba(155, 255, 250, 0.95)" : "rgba(255, 218, 138, 0.7)");
            aura.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(cx, orbY, lock.active ? 26 : 16, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = lock.active ? "#7ffcf4" : "#f2c162";
            ctx.beginPath();
            ctx.moveTo(cx, orbY - 9);
            ctx.lineTo(cx + 8, orbY);
            ctx.lineTo(cx, orbY + 9);
            ctx.lineTo(cx - 8, orbY);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Freeze countdown ring above pedestal when active
            if (lock.active) {
                const ratio = Math.max(0, lock.timer / lock.duration);
                ctx.strokeStyle = "rgba(18, 10, 6, 0.65)";
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(cx, orbY - 22, 11, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = "#69f9f0";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(cx, orbY - 22, 11, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
                ctx.stroke();
            } else if (lock.nearPlayer) {
                // E-key interaction prompt
                const promptW = 104;
                const promptH = 24;
                const px = cx - promptW * 0.5;
                const py = lock.y - 34;
                ctx.fillStyle = "rgba(18, 11, 7, 0.9)";
                ctx.beginPath();
                ctx.roundRect(px, py, promptW, promptH, 6);
                ctx.fill();
                ctx.strokeStyle = "#7cfcf4";
                ctx.lineWidth = 1.4;
                ctx.stroke();

                ctx.fillStyle = "#fff1cf";
                ctx.font = "bold 11.5px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("[E] Freeze Gear", cx, py + 16);
            }
            ctx.restore();
        }
    }

    _renderCheckpoints(ctx, checkpoints) {
        for (const cp of checkpoints) {
            ctx.save();
            const cx = cp.x + cp.w * 0.5;
            const by = cp.y + cp.h;

            // Sandstone brazier pedestal
            const baseGrad = ctx.createLinearGradient(cp.x, cp.y + 18, cp.x + cp.w, by);
            baseGrad.addColorStop(0, "#d79e5d");
            baseGrad.addColorStop(1, "#6c401c");
            ctx.fillStyle = baseGrad;
            ctx.beginPath();
            ctx.moveTo(cp.x + 2, by);
            ctx.lineTo(cp.x + 6, cp.y + 18);
            ctx.lineTo(cp.x + cp.w - 6, cp.y + 18);
            ctx.lineTo(cp.x + cp.w - 2, by);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(44, 22, 9, 0.72)";
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // Brazier bowl
            ctx.fillStyle = "#5c3619";
            ctx.beginPath();
            ctx.roundRect(cp.x + 2, cp.y + 14, cp.w - 4, 7, 3);
            ctx.fill();
            ctx.stroke();

            // Flame / Chronos ember
            if (cp.activated) {
                const flicker = Math.sin(this.time * 10) * 2;
                const aura = ctx.createRadialGradient(cx, cp.y + 8, 2, cx, cp.y + 8, 22);
                aura.addColorStop(0, "rgba(170, 255, 250, 0.9)");
                aura.addColorStop(0.5, "rgba(72, 223, 216, 0.45)");
                aura.addColorStop(1, "rgba(72, 223, 216, 0)");
                ctx.fillStyle = aura;
                ctx.beginPath();
                ctx.arc(cx, cp.y + 8, 22, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = "#9efff9";
                ctx.beginPath();
                ctx.moveTo(cx, cp.y - 2 + flicker);
                ctx.quadraticCurveTo(cx + 8, cp.y + 8, cx, cp.y + 15);
                ctx.quadraticCurveTo(cx - 8, cp.y + 8, cx, cp.y - 2 + flicker);
                ctx.fill();
            } else {
                ctx.fillStyle = "rgba(235, 175, 92, 0.4)";
                ctx.beginPath();
                ctx.arc(cx, cp.y + 13, 3.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    _renderExitPortal(ctx, exitPortal) {
        if (!exitPortal) return;
        ctx.save();
        const { x, y, w, h, open, openAnim } = exitPortal;
        const cx = x + w * 0.5;
        const cy = y + h * 0.52;

        // Carved sandstone archway frame
        const stoneGrad = ctx.createLinearGradient(x, y, x + w, y + h);
        stoneGrad.addColorStop(0, "#dfaa68");
        stoneGrad.addColorStop(1, "#72431d");
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y + w * 0.5);
        ctx.arc(cx, y + w * 0.5, w * 0.5, Math.PI, 0, false);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(42, 20, 8, 0.78)";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Inner portal doorway
        const innerW = w - 12;
        const innerX = x + 6;
        const innerY = y + 6;
        const innerH = h - 6;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(innerX, innerY + innerH);
        ctx.lineTo(innerX, innerY + innerW * 0.5);
        ctx.arc(cx, innerY + innerW * 0.5, innerW * 0.5, Math.PI, 0, false);
        ctx.lineTo(innerX + innerW, innerY + innerH);
        ctx.closePath();
        ctx.clip();

        if (open || openAnim > 0.05) {
            const pGrad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 36);
            pGrad.addColorStop(0, "#e6ffff");
            pGrad.addColorStop(0.5, "#4de2da");
            pGrad.addColorStop(1, "#1e6a6e");
            ctx.fillStyle = pGrad;
            ctx.fillRect(innerX, innerY, innerW, innerH);

            // Swirling portal energy ring
            ctx.strokeStyle = "rgba(255, 236, 178, 0.7)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, cy + 4, 9 + Math.sin(this.time * 5) * 2, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#2b1a10";
            ctx.fillRect(innerX, innerY, innerW, innerH);
            ctx.strokeStyle = "rgba(218, 165, 90, 0.25)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx, innerY + 8);
            ctx.lineTo(cx, innerY + innerH);
            ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = open ? "#98fff8" : "rgba(247, 223, 181, 0.68)";
        ctx.font = open ? "bold 10px system-ui, sans-serif" : "600 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(open ? "EXIT" : "LOCKED", cx, y - 5);
        ctx.restore();
    }

    _renderObelisk(ctx, obelisk) {
        ctx.save();
        const cx = obelisk.x + obelisk.w * 0.5;
        const cy = obelisk.y + obelisk.h * 0.5;
        const reveal = obelisk.revealAnim !== undefined ? obelisk.revealAnim : 1;

        // Aura glow
        const auraR = obelisk.awakened ? 78 + Math.sin(this.time * 4) * 8 : 34 + reveal * 12;
        const aura = ctx.createRadialGradient(cx, cy, 6, cx, cy, auraR);
        aura.addColorStop(
            0,
            obelisk.awakened
                ? "rgba(120, 255, 248, 0.65)"
                : obelisk.discovered
                    ? "rgba(235, 180, 96, 0.24)"
                    : "rgba(92, 232, 222, 0.16)"
        );
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
        ctx.fill();

        const img = this.assets.obelisk;
        ctx.save();
        ctx.globalAlpha = obelisk.awakened ? 1 : (0.18 + reveal * 0.58);
        if (img && img.complete && img.naturalWidth > 0) {
            const liftY = obelisk.awakened ? Math.sin(this.time * 3) * 3 : 0;
            ctx.drawImage(img, obelisk.x - 4, obelisk.y + liftY, obelisk.w + 8, obelisk.h);
        } else {
            ctx.fillStyle = "#342d3b";
            ctx.fillRect(obelisk.x + 10, obelisk.y + 18, obelisk.w - 20, obelisk.h - 18);
        }
        ctx.restore();

        // Weathered sandstone alcove veil concealing a hidden obelisk before discovery
        if (obelisk.hidden && reveal < 0.98) {
            const veilAlpha = 1 - reveal;
            ctx.save();
            ctx.globalAlpha = veilAlpha;
            const veilGrad = ctx.createLinearGradient(obelisk.x - 8, obelisk.y, obelisk.x + obelisk.w + 8, obelisk.y + obelisk.h);
            veilGrad.addColorStop(0, "#7f4f2a");
            veilGrad.addColorStop(0.55, "#5c371c");
            veilGrad.addColorStop(1, "#351d0e");
            ctx.fillStyle = veilGrad;
            ctx.beginPath();
            ctx.moveTo(obelisk.x + 6, obelisk.y + 8);
            ctx.lineTo(obelisk.x + obelisk.w - 6, obelisk.y + 14);
            ctx.lineTo(obelisk.x + obelisk.w + 8, obelisk.y + obelisk.h);
            ctx.lineTo(obelisk.x - 8, obelisk.y + obelisk.h);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(92, 232, 222, 0.45)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 8, obelisk.y + 28);
            ctx.lineTo(cx + 4, obelisk.y + 54);
            ctx.lineTo(cx - 3, obelisk.y + 82);
            ctx.stroke();
            ctx.restore();
        }

        ctx.textAlign = "center";
        const labelPrefix = obelisk.label ? `OBELISK ${obelisk.label} ` : "";
        if (obelisk.awakened) {
            ctx.fillStyle = "#98fff8";
            ctx.font = "bold 11px system-ui, sans-serif";
            ctx.fillText(obelisk.label ? `OBELISK ${obelisk.label} AWAKENED` : "AWAKENED", cx, obelisk.y - 8);
        } else if (!obelisk.discovered) {
            ctx.fillStyle = "rgba(152, 255, 248, 0.58)";
            ctx.font = "600 10px system-ui, sans-serif";
            ctx.fillText("VEILED ALCOVE", cx, obelisk.y - 4);
        } else if (obelisk.requireInteract && obelisk.nearPlayer) {
            const needMsg = obelisk.requiredShards ? `NEED ${obelisk.requiredShards} SHARD${obelisk.requiredShards > 1 ? "S" : ""}` : "GATHER ALL SHARDS FIRST";
            const promptText = obelisk.canAwaken ? `[E] AWAKEN ${labelPrefix || "OBELISK"}`.trim() : needMsg;
            const pWidth = Math.max(132, promptText.length * 7.2 + 24);
            ctx.fillStyle = "rgba(18, 12, 8, 0.86)";
            ctx.beginPath();
            ctx.roundRect(cx - pWidth * 0.5, obelisk.y - 28, pWidth, 20, 6);
            ctx.fill();
            ctx.strokeStyle = obelisk.canAwaken ? "#5ce8de" : "#e7b86b";
            ctx.stroke();
            ctx.fillStyle = obelisk.canAwaken ? "#98fff8" : "#f7dfb5";
            ctx.font = "bold 10.5px system-ui, sans-serif";
            ctx.fillText(promptText, cx, obelisk.y - 14);
        } else {
            ctx.fillStyle = "rgba(247, 223, 181, 0.78)";
            ctx.font = "600 11px system-ui, sans-serif";
            ctx.fillText(obelisk.hidden ? "HIDDEN OBELISK" : `${labelPrefix}SEALED`, cx, obelisk.y - 6);
        }
        ctx.restore();
    }

    _renderShards(ctx, shards) {
        for (const s of shards) {
            if (s.collected) continue;
            const bob = Math.sin(s.bobOffset) * 5;
            const cx = s.x + s.w * 0.5;
            const cy = s.y + s.h * 0.5 + bob;

            ctx.save();
            const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
            glow.addColorStop(0, "rgba(148, 255, 248, 0.85)");
            glow.addColorStop(0.5, "rgba(242, 188, 92, 0.35)");
            glow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, 22, 0, Math.PI * 2);
            ctx.fill();

            // Illustrated crystal shard
            const grad = ctx.createLinearGradient(cx - 8, cy - 12, cx + 8, cy + 12);
            grad.addColorStop(0, "#d4ffff");
            grad.addColorStop(0.5, "#5ce8de");
            grad.addColorStop(1, "#e7ab48");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx, cy - 13);
            ctx.lineTo(cx + 9, cy - 1);
            ctx.lineTo(cx, cy + 13);
            ctx.lineTo(cx - 9, cy - 1);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
        }
    }

    _renderRelics(ctx, relics) {
        for (const r of relics) {
            if (r.collected) continue;
            const cx = r.x + r.w * 0.5;
            const cy = r.y + r.h * 0.5 + Math.sin(r.spin * 1.1) * 3.5;

            ctx.save();
            const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
            glow.addColorStop(0, "rgba(255, 228, 125, 0.85)");
            glow.addColorStop(1, "rgba(255, 165, 58, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(cx, cy);
            ctx.rotate(r.spin * 0.6);

            // Sunburst golden medallion rays
            ctx.strokeStyle = "#f7cf73";
            ctx.lineWidth = 1.5;
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI * 2 * i) / 6;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
                ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
                ctx.stroke();
            }

            const disc = ctx.createLinearGradient(-7, -7, 7, 7);
            disc.addColorStop(0, "#fff4b8");
            disc.addColorStop(0.5, "#f0b441");
            disc.addColorStop(1, "#9a5d17");
            ctx.fillStyle = disc;
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#4d2b0b";
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
        }
    }

    _renderEnemies(ctx, enemies) {
        for (const e of enemies) {
            ctx.save();
            const cx = e.x + e.w * 0.5;
            const cy = e.y + e.h * 0.5;
            const alerting = e.aiState === "chase" || e.aiState === "windup";

            // Ground-scan sight beam when active
            if (!e.frozen) {
                const beamLen = e.aiState === "chase" ? 78 : 54;
                const beamGrad = ctx.createLinearGradient(cx, cy, cx + e.direction * beamLen, cy);
                beamGrad.addColorStop(0, alerting ? "rgba(255, 78, 48, 0.30)" : "rgba(247, 178, 86, 0.16)");
                beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = beamGrad;
                ctx.beginPath();
                ctx.moveTo(cx + e.direction * 6, cy - 3);
                ctx.lineTo(cx + e.direction * beamLen, cy - 11);
                ctx.lineTo(cx + e.direction * beamLen, cy + 9);
                ctx.lineTo(cx + e.direction * 6, cy + 3);
                ctx.closePath();
                ctx.fill();
            }

            if (e.hover || e.kind === "wisp") {
                // Storm Wisp: trailing astral motes + counter-rotating Chronos-eclipse core
                if (!e.frozen) {
                    for (let m = 1; m <= 3; m++) {
                        const tx = cx - e.direction * m * 8.5;
                        const ty = cy + Math.sin(e.animPhase * 1.4 - m * 0.8) * 3.5;
                        ctx.globalAlpha = 0.45 / m;
                        ctx.fillStyle = alerting ? "#ff7a54" : "#8e7bff";
                        ctx.beginPath();
                        ctx.arc(tx, ty, 5.5 - m, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                }

                // Ethereal energy halo
                const wispHalo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 20);
                wispHalo.addColorStop(0, e.frozen ? "rgba(140, 255, 247, 0.72)" : (alerting ? "rgba(255, 112, 72, 0.65)" : "rgba(155, 118, 255, 0.56)"));
                wispHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = wispHalo;
                ctx.beginPath();
                ctx.arc(cx, cy, 20, 0, Math.PI * 2);
                ctx.fill();

                // Counter-rotating rune rings & sculpted wings
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(e.animPhase * 0.45);
                ctx.strokeStyle = e.frozen ? "#7dfaf2" : (alerting ? "#ffb466" : "#b89bff");
                ctx.lineWidth = 1.6;
                ctx.setLineDash([6, 4]);
                ctx.beginPath();
                ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();

                const flap = Math.sin(e.animPhase * 1.4) * 5.5;
                ctx.strokeStyle = e.frozen ? "#8bfef7" : "#d8b46e";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(cx - 6, cy - 2);
                ctx.quadraticCurveTo(e.x - 7, cy - 11 + flap, e.x - 4, cy + 5);
                ctx.moveTo(cx + 6, cy - 2);
                ctx.quadraticCurveTo(e.x + e.w + 7, cy - 11 - flap, e.x + e.w + 4, cy + 5);
                ctx.stroke();

                // Dark metallic eye orb
                const orb = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 10);
                orb.addColorStop(0, e.frozen ? "#9efffa" : "#62356d");
                orb.addColorStop(1, e.frozen ? "#245766" : "#22122b");
                ctx.fillStyle = orb;
                ctx.beginPath();
                ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = e.frozen ? "#a4fff9" : "#f5cf87";
                ctx.lineWidth = 1.4;
                ctx.stroke();
            } else {
                // Ground Sand Scarab: shadow, scuttling bronze legs, pincers & parting wing-shells
                ctx.fillStyle = "rgba(14, 7, 3, 0.36)";
                ctx.beginPath();
                ctx.ellipse(cx, e.y + e.h + 1, e.w * 0.48, 3.5, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = e.frozen ? "#7dfaf2" : "#b97f42";
                ctx.lineWidth = 2;
                for (let i = -1; i <= 1; i++) {
                    const stride = Math.sin(e.animPhase + i * 1.2) * 3.4;
                    ctx.beginPath();
                    ctx.moveTo(cx + i * 6, cy + 4);
                    ctx.lineTo(cx + i * 7 + stride, e.y + e.h + 1);
                    ctx.stroke();
                }

                // Front mandibles
                const pincerSnap = alerting ? Math.sin(e.animPhase * 2.2) * 2.4 : Math.sin(e.animPhase * 0.8) * 1.0;
                ctx.strokeStyle = e.frozen ? "#94fff8" : "#f2c678";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(cx + e.direction * 11, cy);
                ctx.lineTo(cx + e.direction * 16, cy - 3 - pincerSnap);
                ctx.moveTo(cx + e.direction * 11, cy + 3);
                ctx.lineTo(cx + e.direction * 16, cy + 5 + pincerSnap);
                ctx.stroke();

                // Metallic scarab carapace + glowing seam when alerting
                const shellGrad = ctx.createLinearGradient(e.x, e.y, e.x, e.y + e.h);
                shellGrad.addColorStop(0, e.frozen ? "#6cb9c4" : "#d9a259");
                shellGrad.addColorStop(0.55, e.frozen ? "#336778" : "#6f4421");
                shellGrad.addColorStop(1, "#2a160c");
                ctx.fillStyle = shellGrad;
                ctx.beginPath();
                ctx.ellipse(cx, cy, e.w * 0.48, e.h * 0.44, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = e.frozen ? "#9efff9" : "#f5cf87";
                ctx.lineWidth = 1.4;
                ctx.stroke();

                if (!e.frozen && alerting) {
                    ctx.strokeStyle = "rgba(255, 118, 64, 0.85)";
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(cx - e.direction * 10, cy - 1);
                    ctx.lineTo(cx + e.direction * 4, cy - 1);
                    ctx.stroke();
                }
            }

            // Glowing directional eye core + windup/chase aggro telegraph
            const eyeX = cx + e.direction * (e.hover ? 4.5 : 7);
            ctx.fillStyle = e.frozen ? "#8cfff7" : (alerting ? "#ff3e29" : "#ff7e42");
            ctx.beginPath();
            ctx.arc(eyeX, cy - 1, alerting ? 4.0 : 3.2, 0, Math.PI * 2);
            ctx.fill();

            if (!e.frozen && alerting) {
                ctx.fillStyle = e.aiState === "windup" ? "#ffe066" : "#ff7854";
                ctx.font = "bold 11px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("!", cx, e.y - 5);
            }

            if (e.frozen) {
                ctx.strokeStyle = "rgba(125, 252, 244, 0.72)";
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.arc(cx, cy, e.w * 0.68, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();
        }
    }

    _renderFloatingScores(ctx, popups) {
        for (const p of popups) {
            ctx.save();
            const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
            ctx.globalAlpha = alpha;
            ctx.textAlign = "center";
            ctx.font = "bold 12px system-ui, sans-serif";
            ctx.fillStyle = "rgba(18, 10, 6, 0.85)";
            ctx.fillText(p.text, p.x + 1, p.y + 1);
            ctx.fillStyle = "#9efffa";
            ctx.fillText(p.text, p.x, p.y);
            ctx.restore();
        }
    }

    _renderPlayer(ctx, player, chronosActive) {
        this.characterRenderer.render(ctx, player, chronosActive);
    }

    _renderAtmosphericVignette(ctx, chronosState) {
        ctx.save();
        if (chronosState.active) {
            ctx.strokeStyle = "rgba(92, 232, 222, 0.45)";
            ctx.lineWidth = 8;
            ctx.strokeRect(4, 4, this.width - 8, this.height - 8);
        }

        const vig = ctx.createRadialGradient(
            this.width * 0.5,
            this.height * 0.48,
            this.height * 0.38,
            this.width * 0.5,
            this.height * 0.5,
            this.width * 0.72
        );
        vig.addColorStop(0, "rgba(0, 0, 0, 0)");
        vig.addColorStop(1, "rgba(14, 7, 3, 0.48)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
    }

    _renderHUD(ctx, level, chronosState) {
        ctx.save();
        // Top-left Chamber Title Banner
        ctx.fillStyle = "rgba(20, 12, 7, 0.74)";
        ctx.beginPath();
        ctx.roundRect(16, 14, 360, 48, 10);
        ctx.fill();
        ctx.strokeStyle = "rgba(231, 184, 107, 0.35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#f7dfb5";
        ctx.font = "600 13.5px Georgia, serif";
        ctx.fillText(`Level ${level.roman}: ${level.name}`, 28, 34);

        const scoreVal = level.score || 0;
        ctx.save();
        ctx.textAlign = "right";
        ctx.fillStyle = "#8efbf4";
        ctx.font = "bold 11.5px system-ui, sans-serif";
        ctx.fillText(`Score: ${scoreVal}`, 364, 34);
        ctx.restore();

        ctx.fillStyle = "#cfb48d";
        ctx.font = "11px system-ui, sans-serif";
        const collected = level.shards.filter((s) => s.collected).length;
        const obelisks = level.obelisks && level.obelisks.length ? level.obelisks : [level.obelisk];
        const awakenedCount = obelisks.filter((o) => o.awakened).length;
        const allAwakened = awakenedCount >= obelisks.length;
        const relicsTotal = (level.relics || []).length;
        const relicsGot = (level.relics || []).filter((r) => r.collected).length;
        const statusText = allAwakened
            ? (obelisks.length > 1 ? `Obelisks ${awakenedCount}/${obelisks.length} — Exit` : "Obelisk Awakened — Exit")
            : obelisks.length > 1
                ? `Shards ${collected}/${level.shards.length} • Obelisks ${awakenedCount}/${obelisks.length}${relicsTotal ? ` • Relics ${relicsGot}/${relicsTotal}` : ""}`
                : `Shards: ${collected}/${level.shards.length}${relicsTotal ? ` • Relics: ${relicsGot}/${relicsTotal}` : ""}`;
        ctx.fillText(`${level.difficulty} • ${statusText}`, 28, 52, 336);

        // Top-right Chronos Pulse Gauge
        ctx.fillStyle = "rgba(20, 12, 7, 0.72)";
        ctx.beginPath();
        ctx.roundRect(this.width - 230, 14, 214, 46, 10);
        ctx.fill();
        ctx.strokeStyle = chronosState.active ? "rgba(92, 232, 222, 0.7)" : "rgba(231, 184, 107, 0.35)";
        ctx.stroke();

        ctx.fillStyle = "#d9f8f5";
        ctx.font = "600 11px system-ui, sans-serif";
        const label = chronosState.active
            ? "CHRONOS ACTIVE"
            : chronosState.cooldown > 0
                ? "RECHARGING..."
                : "CHRONOS READY (SHIFT / F)";
        ctx.fillText(label, this.width - 216, 31);

        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.beginPath();
        ctx.roundRect(this.width - 216, 40, 186, 8, 4);
        ctx.fill();

        const ratio = chronosState.active
            ? chronosState.remaining / chronosState.duration
            : chronosState.cooldown > 0
                ? 1 - chronosState.cooldown / chronosState.maxCooldown
                : 1;
        ctx.fillStyle = chronosState.active ? "#5ce8de" : "#e7b86b";
        ctx.beginPath();
        ctx.roundRect(this.width - 216, 40, Math.max(0, 186 * ratio), 8, 4);
        ctx.fill();

        // Top-center Dynamic Wind Direction & Intensity HUD Indicator
        this._renderWindHUD(ctx, level);

        // Centered chamber hint or contextual beginner tutorial pill beneath top HUD bar
        const bannerText = this._resolveTutorialText(level);
        ctx.font = "12px system-ui, sans-serif";
        const hintWidth = Math.min(820, ctx.measureText(bannerText).width + 32);
        ctx.fillStyle = "rgba(18, 10, 6, 0.72)";
        ctx.beginPath();
        ctx.roundRect((this.width - hintWidth) * 0.5, 68, hintWidth, 24, 12);
        ctx.fill();
        if (level.tutorials) {
            ctx.strokeStyle = "rgba(92, 232, 222, 0.35)";
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        ctx.fillStyle = "#f4e2c6";
        ctx.textAlign = "center";
        ctx.fillText(bannerText, this.width * 0.5, 84);
        ctx.restore();
    }

    _renderWindHUD(ctx, level) {
        if (!level.wind || !level.wind.enabled) return;
        const w = level.wind.getSummary();
        const boxX = 392;
        const boxY = 14;
        const boxW = 294;
        const boxH = 46;

        ctx.save();
        ctx.fillStyle = "rgba(20, 12, 7, 0.74)";
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 10);
        ctx.fill();
        ctx.strokeStyle = w.intensity > 0.5 ? w.badgeColor : "rgba(231, 184, 107, 0.35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Circular Wind Direction Vane
        const vaneCx = boxX + 24;
        const vaneCy = boxY + 23;
        ctx.fillStyle = "rgba(255, 232, 194, 0.08)";
        ctx.beginPath();
        ctx.arc(vaneCx, vaneCy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(231, 184, 107, 0.42)";
        ctx.stroke();

        ctx.save();
        ctx.translate(vaneCx, vaneCy);
        if (Math.abs(w.smoothedDirection) > 0.12) {
            const angle = w.smoothedDirection >= 0 ? 0 : Math.PI;
            ctx.rotate(angle);
            ctx.fillStyle = w.badgeColor;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-4, -5);
            ctx.lineTo(-1, 0);
            ctx.lineTo(-4, 5);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.fillStyle = w.badgeColor;
            ctx.beginPath();
            ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Intensity & Direction Labels
        const dirText = w.direction > 0 ? "EAST →" : w.direction < 0 ? "← WEST" : "STEADY";
        ctx.textAlign = "left";
        ctx.fillStyle = w.badgeColor;
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText(`WIND: ${w.label.toUpperCase()}`, boxX + 46, boxY + 20);

        ctx.textAlign = "right";
        ctx.fillStyle = "#f7dfb5";
        ctx.font = "600 10.5px system-ui, sans-serif";
        ctx.fillText(dirText, boxX + boxW - 14, boxY + 20);

        // Wind Intensity Meter Track (Gentle / Moderate / Strong)
        const barX = boxX + 46;
        const barY = boxY + 29;
        const barW = boxW - 60;
        const barH = 8;
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 4);
        ctx.fill();

        const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        barGrad.addColorStop(0, "#7de6da");
        barGrad.addColorStop(0.55, "#f0b95b");
        barGrad.addColorStop(1, "#f27844");
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(barX, barY, Math.max(4, barW * Math.min(1, w.intensity)), barH, 4);
        ctx.fill();

        // Threshold ticks at Gentle (34%) and Moderate (66%)
        ctx.fillStyle = "rgba(20, 12, 7, 0.55)";
        ctx.fillRect(barX + barW * 0.34, barY, 1.5, barH);
        ctx.fillRect(barX + barW * 0.66, barY, 1.5, barH);

        // Subtle wind phase timer bar along bottom of wind widget
        if (w.duration > 0 && w.duration < 100) {
            const phaseRatio = Math.max(0, Math.min(1, w.remaining / w.duration));
            ctx.fillStyle = "rgba(255, 232, 194, 0.25)";
            ctx.fillRect(barX, boxY + boxH - 5, barW * phaseRatio, 2);
        }
        ctx.restore();
    }

    _resolveTutorialText(level) {
        if (!level.tutorials || !level.player) return level.hint;
        const px = level.player.x;
        const anyGearLocked = (level.gearLocks || []).some((l) => l.active) || level.gears.some((g) => g.frozen && g.freezeTimer > 0);

        if (level.index === 1) {
            const mech1Done = level.levers[0] && level.levers[0].active;
            const mech2Done = level.levers[1] && level.levers[1].active;
            const gear1Frozen = level.gears[0] && level.gears[0].frozen;
            const gear2Frozen = level.gears[1] && level.gears[1].frozen;

            let key = "gear1";
            if (level.obelisk.awakened) {
                key = "exit";
            } else if (mech2Done) {
                key = "obelisk";
            } else if (px >= 710) {
                key = "mech2";
            } else if (mech1Done && gear2Frozen) {
                key = "gear2";
            } else if (px >= 420) {
                key = mech1Done ? "gear2" : "mech1";
            } else if (gear1Frozen) {
                key = "cross1";
            }
            const entry = level.tutorials.find((t) => t.when === key);
            return entry ? entry.text : level.hint;
        }

        if (level.index === 2) {
            const py = level.player.y;
            const allShards = level.shards.every((s) => s.collected);
            const gear1Frozen = level.gears[0] && level.gears[0].frozen;
            const gear2Frozen = level.gears[1] && level.gears[1].frozen;

            let key = "unstable";
            if (level.obelisk.awakened) {
                key = py < 260 ? "exit" : (gear2Frozen ? "exit" : "gear2");
            } else if (level.obelisk.discovered && allShards) {
                key = "awaken";
            } else if (px >= 700 && py > 370) {
                key = "hidden";
            } else if (px >= 450 && py > 280) {
                key = gear1Frozen ? "cross1" : "gear1";
            } else if (px >= 430) {
                key = "checkpoint";
            }
            const entry = level.tutorials.find((t) => t.when === key);
            return entry ? entry.text : level.hint;
        }

        if (level.index === 4) {
            const py = level.player.y;
            const liftActive = level.levers[0] && level.levers[0].active;
            const sealOpen = level.pressurePlates[0] && level.pressurePlates[0].active;
            const allShards = level.shards.every((s) => s.collected);

            let key = "stage1";
            if (level.obelisk.awakened) {
                key = "exit";
            } else if (allShards && px >= 700 && py < 260) {
                key = "awakenLast";
            } else if (liftActive && sealOpen) {
                key = "stage3Vault";
            } else if (liftActive && px < 220) {
                key = "chronosBridge";
            } else if (liftActive) {
                key = "stage2";
            }
            const entry = level.tutorials.find((t) => t.when === key);
            return entry ? entry.text : level.hint;
        }

        if (level.index === 3) {
            const py = level.player.y;
            const obelisks = level.obelisks || [level.obelisk];
            const ob1Done = obelisks[0] && obelisks[0].awakened;
            const ob2Done = obelisks[1] && obelisks[1].awakened;
            const sunOpen = level.pressurePlates[0] && level.pressurePlates[0].active;
            const liftActive = level.levers[0] && level.levers[0].active;
            const allShards = level.shards.every((s) => s.collected);

            let key = "windClimb";
            if (ob1Done && ob2Done) {
                key = "exit";
            } else if (ob1Done && py < 245 && allShards && px >= 700) {
                key = "obelisk2";
            } else if (ob1Done && py < 245 && px < 580) {
                key = "skyGears";
            } else if (ob1Done && px >= 640 && py > 350) {
                key = liftActive ? "gearLift" : "checkpointLever";
            } else if (!ob1Done && sunOpen && level.shards[0] && level.shards[0].collected) {
                key = "obelisk1";
            } else if (px < 360 && py > 360 && !ob1Done) {
                key = "windClimb";
            } else if (ob1Done) {
                key = "unstableSpikes";
            }
            const entry = level.tutorials.find((t) => t.when === key);
            return entry ? entry.text : level.hint;
        }

        let key = "move";
        if (level.obelisk.awakened) {
            key = "exit";
        } else if (px >= 650) {
            key = "obelisk";
        } else if (anyGearLocked) {
            key = "cross";
        } else if (px >= 325) {
            key = "freeze";
        } else if (px >= 100) {
            key = "jump";
        }

        const entry = level.tutorials.find((t) => t.when === key);
        return entry ? entry.text : level.hint;
    }

    getTitleStartRect() {
        const cardW = 540;
        const cardH = 304;
        const x = (this.width - cardW) * 0.5;
        const y = (this.height - cardH) * 0.5;
        return { x: x + (cardW - 260) * 0.5, y: y + 234, w: 260, h: 38 };
    }

    getVictoryButtonRects() {
        const cardW = 580;
        const cardH = 382;
        const cx = this.width * 0.5;
        const y = this.height * 0.5 - cardH * 0.5;
        const btnW = 176;
        const btnH = 38;
        const gap = 18;
        const startX = cx - (btnW * 2 + gap) * 0.5;
        const btnY = y + 286;
        return [
            { x: startX, y: btnY, w: btnW, h: btnH, id: "replay", label: "↻ Replay Campaign" },
            { x: startX + btnW + gap, y: btnY, w: btnW, h: btnH, id: "menu", label: "⌂ Main Menu" }
        ];
    }

    _renderTitleOverlay(ctx, options = {}) {
        ctx.save();
        ctx.fillStyle = "rgba(16, 9, 5, 0.64)";
        ctx.fillRect(0, 0, this.width, this.height);

        const cardW = 540;
        const cardH = 304;
        const x = (this.width - cardW) * 0.5;
        const y = (this.height - cardH) * 0.5;

        const panel = ctx.createLinearGradient(x, y, x, y + cardH);
        panel.addColorStop(0, "rgba(56, 34, 20, 0.95)");
        panel.addColorStop(1, "rgba(24, 14, 9, 0.96)");
        ctx.fillStyle = panel;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 18);
        ctx.fill();

        ctx.strokeStyle = "rgba(231, 184, 107, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = "#5ce8de";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillText("2D ILLUSTRATED PUZZLE PLATFORMER", this.width * 0.5, y + 44);

        ctx.fillStyle = "#fce7bf";
        ctx.font = "bold 40px Georgia, serif";
        ctx.fillText("OBELISK", this.width * 0.5, y + 92);

        ctx.fillStyle = "#e7b86b";
        ctx.font = "italic 22px Georgia, serif";
        ctx.fillText("Sands of Time", this.width * 0.5, y + 122);

        ctx.fillStyle = "#d9c2a3";
        ctx.font = "14px system-ui, sans-serif";
        ctx.fillText("Traverse five sunlit temple chambers, bend time with Chronos Pulse,", this.width * 0.5, y + 162);
        ctx.fillText("and awaken the ancient Obelisk.", this.width * 0.5, y + 184);

        const completedCount = options.completedCount || 0;
        const totalScore = options.totalScore || 0;
        if (completedCount > 0 || totalScore > 0) {
            ctx.fillStyle = "#e9ca93";
            ctx.font = "600 11.5px system-ui, sans-serif";
            ctx.fillText(`Expedition Record: ${completedCount} / ${options.totalLevels || 5} Chambers   •   Best Score: ${totalScore} pts`, this.width * 0.5, y + 214);
        }

        const btn = this.getTitleStartRect();
        const pulse = 0.88 + 0.12 * Math.sin(this.time * 4);
        ctx.fillStyle = `rgba(92, 232, 222, ${0.14 * pulse})`;
        ctx.beginPath();
        ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 19);
        ctx.fill();
        ctx.strokeStyle = `rgba(103, 247, 238, ${0.75 * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = "#9efffa";
        ctx.font = "bold 14.5px system-ui, sans-serif";
        ctx.fillText("Begin Expedition (Space / Enter)", this.width * 0.5, btn.y + 24);
        ctx.restore();
    }

    _renderShrineWisps(ctx, obelisk, chronosActive) {
        ctx.save();
        const cx = obelisk.x + obelisk.w * 0.5;
        const baseY = obelisk.y + obelisk.h - 10;
        const t = this.time * (chronosActive ? 0.35 : 1);
        for (let i = 0; i < 6; i++) {
            const phase = (t * 0.55 + i * 0.17) % 1;
            const wx = cx + Math.sin(t * 1.8 + i * 1.4) * 26;
            const wy = baseY - phase * 95;
            const alpha = Math.sin(phase * Math.PI) * (obelisk.awakened ? 0.72 : 0.42);
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.fillStyle = obelisk.awakened ? "#98fff8" : "#67e8df";
            ctx.beginPath();
            ctx.arc(wx, wy, 2 + (1 - phase) * 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _renderLevelCompleteOverlay(ctx, level, options) {
        ctx.save();
        const t = Math.min(1, (options.completeTimer ?? 0.5) / 0.38);
        const ease = 1 - Math.pow(1 - t, 3);

        ctx.fillStyle = `rgba(14, 8, 4, ${0.7 * ease})`;
        ctx.fillRect(0, 0, this.width, this.height);

        const cardW = 524;
        const cardH = 290;
        const cx = this.width * 0.5;
        const cy = this.height * 0.5;

        ctx.translate(cx, cy + (1 - ease) * 18);
        ctx.scale(0.92 + 0.08 * ease, 0.92 + 0.08 * ease);
        ctx.globalAlpha = Math.max(0.05, ease);

        const x = -cardW * 0.5;
        const y = -cardH * 0.5;

        const panel = ctx.createLinearGradient(x, y, x, y + cardH);
        panel.addColorStop(0, "rgba(58, 35, 20, 0.97)");
        panel.addColorStop(1, "rgba(22, 13, 8, 0.98)");
        ctx.fillStyle = panel;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 18);
        ctx.fill();

        ctx.strokeStyle = "rgba(231, 184, 107, 0.78)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.strokeStyle = "rgba(92, 232, 222, 0.3)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + 7, y + 7, cardW - 14, cardH - 14, 13);
        ctx.stroke();

        // Radiant diamond emblem
        ctx.fillStyle = "#67f7ee";
        ctx.beginPath();
        ctx.moveTo(0, y + 18);
        ctx.lineTo(9, y + 27);
        ctx.lineTo(0, y + 36);
        ctx.lineTo(-9, y + 27);
        ctx.closePath();
        ctx.fill();

        ctx.textAlign = "center";
        ctx.fillStyle = "#fce7bf";
        ctx.font = "bold 26px Georgia, serif";
        ctx.fillText(`Level ${level.roman} Complete`, 0, y + 66);

        ctx.fillStyle = "#dfc399";
        ctx.font = "13.5px system-ui, sans-serif";
        ctx.fillText(`"${level.name}" (${level.difficulty}) Conquered`, 0, y + 90);

        const stats = options.scoreStats;
        const collected = level.shards.filter((s) => s.collected).length;
        const obelisks = level.obelisks && level.obelisks.length ? level.obelisks : [level.obelisk];
        const awakened = obelisks.filter((o) => o.awakened).length;
        const sec = Math.max(0, Math.round(level.elapsedTime || 0));
        const timeStr = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

        // Stat summary boxes (3 for standard levels, 4 when Sun Relics are present)
        const relicsTotal = (level.relics || []).length;
        const relicsGot = (level.relics || []).filter((r) => r.collected).length;
        const pillData = [
            { label: "SHARDS", val: `${collected} / ${level.shards.length}` },
            { label: "OBELISKS", val: `${awakened} / ${obelisks.length}` },
            ...(relicsTotal > 0 ? [{ label: "RELICS", val: `${relicsGot} / ${relicsTotal}` }] : []),
            { label: "TIME", val: timeStr }
        ];
        const boxW = pillData.length === 4 ? 104 : 124;
        const gap = 14;
        const totalRowW = pillData.length * boxW + (pillData.length - 1) * gap;
        const rowStartX = -totalRowW * 0.5;
        pillData.forEach((p, i) => {
            const boxX = rowStartX + i * (boxW + gap);
            const px = boxX + boxW * 0.5;
            ctx.fillStyle = "rgba(18, 10, 6, 0.68)";
            ctx.beginPath();
            ctx.roundRect(boxX, y + 106, boxW, 42, 8);
            ctx.fill();
            ctx.strokeStyle = "rgba(231, 184, 107, 0.32)";
            ctx.stroke();

            ctx.fillStyle = "#c4a782";
            ctx.font = "600 9.5px system-ui, sans-serif";
            ctx.fillText(p.label, px, y + 122);
            ctx.fillStyle = "#fff1cf";
            ctx.font = "bold 14px system-ui, sans-serif";
            ctx.fillText(p.val, px, y + 140);
        });

        // Score & next-level unlock summary
        if (stats) {
            ctx.fillStyle = "#9efffa";
            ctx.font = "bold 14.5px system-ui, sans-serif";
            ctx.fillText(`Chamber Score: ${stats.levelScore} pts   •   Campaign Best: ${stats.totalScore} pts`, 0, y + 174);
            ctx.fillStyle = "#cfb48d";
            ctx.font = "11.5px system-ui, sans-serif";
            ctx.fillText(`Bonuses — Speed: +${stats.timeBonus}  •  Clean Run: +${stats.cleanBonus}`, 0, y + 194);
        }

        const nextLvl = options.nextLevelSummary;
        if (nextLvl) {
            ctx.fillStyle = "rgba(92, 232, 222, 0.14)";
            ctx.beginPath();
            ctx.roundRect(-190, y + 208, 380, 28, 14);
            ctx.fill();
            ctx.strokeStyle = "rgba(92, 232, 222, 0.45)";
            ctx.stroke();
            ctx.fillStyle = "#7cfcf4";
            ctx.font = "600 12px system-ui, sans-serif";
            ctx.fillText(`Unlocked Level ${nextLvl.roman}: ${nextLvl.name} (${nextLvl.difficulty})`, 0, y + 226);
        } else {
            ctx.fillStyle = "rgba(255, 205, 112, 0.16)";
            ctx.beginPath();
            ctx.roundRect(-195, y + 208, 390, 28, 14);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 205, 112, 0.52)";
            ctx.stroke();
            ctx.fillStyle = "#ffe5a8";
            ctx.font = "600 12px system-ui, sans-serif";
            ctx.fillText("The Last Obelisk Awakened — Expedition Complete!", 0, y + 226);
        }

        const pulse = 0.8 + 0.2 * Math.sin(this.time * 4.5);
        ctx.globalAlpha = pulse * ease;
        ctx.fillStyle = "#fce7bf";
        ctx.font = "bold 13.5px system-ui, sans-serif";
        ctx.fillText("Press SPACE or ENTER to Continue", 0, y + 266);
        ctx.restore();
    }

    _renderVictoryOverlay(ctx, level, options) {
        const t = Math.min(1, (options.completeTimer || 0) / 0.42);
        const ease = 1 - Math.pow(1 - t, 3);

        ctx.save();
        ctx.fillStyle = `rgba(10, 8, 16, ${0.8 * ease})`;
        ctx.fillRect(0, 0, this.width, this.height);

        // Radiant solar-eclipse halo behind card
        const haloPulse = 1 + Math.sin(this.time * 2.1) * 0.04;
        const halo = ctx.createRadialGradient(this.width * 0.5, this.height * 0.5, 40, this.width * 0.5, this.height * 0.5, 360 * haloPulse);
        halo.addColorStop(0, `rgba(103, 247, 238, ${0.22 * ease})`);
        halo.addColorStop(0.5, `rgba(255, 198, 102, ${0.15 * ease})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.translate(this.width * 0.5, this.height * 0.5);
        const scale = 0.88 + 0.12 * ease;
        ctx.scale(scale, scale);
        ctx.globalAlpha = ease;

        const cardW = 580;
        const cardH = 382;
        const x = -cardW * 0.5;
        const y = -cardH * 0.5;

        const panel = ctx.createLinearGradient(x, y, x, y + cardH);
        panel.addColorStop(0, "rgba(44, 28, 48, 0.97)");
        panel.addColorStop(0.55, "rgba(38, 22, 20, 0.98)");
        panel.addColorStop(1, "rgba(18, 11, 9, 0.99)");
        ctx.fillStyle = panel;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 18);
        ctx.fill();

        ctx.strokeStyle = "rgba(244, 201, 118, 0.86)";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.strokeStyle = "rgba(103, 247, 238, 0.36)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + 7, y + 7, cardW - 14, cardH - 14, 13);
        ctx.stroke();

        // Eclipse & Obelisk crown emblem with animated orbital shimmer
        ctx.save();
        ctx.translate(0, y + 28);
        ctx.fillStyle = "#ffe09b";
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(this.time * 0.6);
        ctx.strokeStyle = "rgba(103, 247, 238, 0.65)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        ctx.fillStyle = "#67f7ee";
        ctx.beginPath();
        ctx.moveTo(0, y + 16);
        ctx.lineTo(6, y + 28);
        ctx.lineTo(0, y + 40);
        ctx.lineTo(-6, y + 28);
        ctx.closePath();
        ctx.fill();

        ctx.textAlign = "center";
        ctx.fillStyle = "#fce7bf";
        ctx.font = "bold 26px Georgia, serif";
        ctx.fillText("MASTER OF THE SANDS", 0, y + 66);

        // Completion Status Badge
        const completedCount = options.completedCount || 5;
        const totalLevels = options.totalLevels || 5;
        ctx.fillStyle = "rgba(103, 247, 238, 0.14)";
        ctx.beginPath();
        ctx.roundRect(-200, y + 78, 400, 24, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(103, 247, 238, 0.44)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#9efffa";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText(`GAME COMPLETE  •  ${completedCount} / ${totalLevels} CHAMBERS CONQUERED  •  ALL OBELISKS AWAKENED`, 0, y + 94);

        // Final Level V summary pills
        if (level) {
            const collected = level.shards.filter((s) => s.collected).length;
            const relicsGot = (level.relics || []).filter((r) => r.collected).length;
            const relicsTotal = (level.relics || []).length;
            const sec = Math.max(0, Math.round(level.elapsedTime || 0));
            const timeStr = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
            const cleanText = (level.deaths || 0) === 0 ? "FLAWLESS" : `${level.deaths} FALLS`;
            const finalPills = [
                { label: "LEVEL V SHARDS", val: `${collected} / ${level.shards.length}` },
                { label: "SUN RELICS", val: `${relicsGot} / ${relicsTotal}` },
                { label: "SUMMIT TIME", val: timeStr },
                { label: "FINAL RUN", val: cleanText }
            ];
            const pw = 120;
            const pGap = 12;
            const startX = -(finalPills.length * pw + (finalPills.length - 1) * pGap) * 0.5;
            finalPills.forEach((p, idx) => {
                const bx = startX + idx * (pw + pGap);
                ctx.fillStyle = "rgba(14, 9, 10, 0.72)";
                ctx.beginPath();
                ctx.roundRect(bx, y + 114, pw, 40, 8);
                ctx.fill();
                ctx.strokeStyle = "rgba(231, 184, 107, 0.3)";
                ctx.stroke();
                ctx.fillStyle = "#c4a782";
                ctx.font = "600 9px system-ui, sans-serif";
                ctx.fillText(p.label, bx + pw * 0.5, y + 129);
                ctx.fillStyle = "#fff1cf";
                ctx.font = "bold 13px system-ui, sans-serif";
                ctx.fillText(p.val, bx + pw * 0.5, y + 146);
            });
        }

        // Five-Level Campaign Score Ledger (I - V)
        const romans = ["I", "II", "III", "IV", "V"];
        const bestScores = Array.isArray(options.bestScores) ? options.bestScores : [];
        const cellW = 94;
        const cellGap = 10;
        const rowStart = -(5 * cellW + 4 * cellGap) * 0.5;
        romans.forEach((rom, i) => {
            const cx = rowStart + i * (cellW + cellGap);
            const cleared = (bestScores[i] || 0) > 0 || i === 4;
            ctx.fillStyle = i === 4 ? "rgba(103, 247, 238, 0.12)" : "rgba(20, 12, 8, 0.74)";
            ctx.beginPath();
            ctx.roundRect(cx, y + 166, cellW, 46, 8);
            ctx.fill();
            ctx.strokeStyle = i === 4 ? "rgba(103, 247, 238, 0.5)" : "rgba(231, 184, 107, 0.28)";
            ctx.stroke();

            ctx.fillStyle = i === 4 ? "#8bfef7" : "#d8bb8f";
            ctx.font = "bold 10px system-ui, sans-serif";
            ctx.fillText(cleared ? `LVL ${rom}  ✓` : `LVL ${rom}`, cx + cellW * 0.5, y + 183);

            ctx.fillStyle = "#fff3d6";
            ctx.font = "bold 13px system-ui, sans-serif";
            const sc = bestScores[i] || 0;
            ctx.fillText(`${sc} pts`, cx + cellW * 0.5, y + 202);
        });

        // Final Campaign Score banner
        const total = options.totalScore || 0;
        ctx.fillStyle = "rgba(255, 206, 114, 0.14)";
        ctx.beginPath();
        ctx.roundRect(-200, y + 226, 400, 36, 18);
        ctx.fill();
        ctx.strokeStyle = "rgba(247, 204, 118, 0.58)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = "#ffe8b2";
        ctx.font = "bold 16.5px system-ui, sans-serif";
        ctx.fillText(`Final Expedition Score: ${total} pts`, 0, y + 249);

        // Interactive Replay & Main Menu buttons
        const rects = this.getVictoryButtonRects();
        const selectedIdx = typeof options.victorySelectedOption === "number" ? options.victorySelectedOption : 0;
        const hoveredIdx = typeof options.victoryHoveredOption === "number" ? options.victoryHoveredOption : -1;
        const halfW = this.width * 0.5;
        const halfH = this.height * 0.5;

        rects.forEach((btn, idx) => {
            const bx = btn.x - halfW;
            const by = btn.y - halfH;
            const isSelected = idx === selectedIdx || idx === hoveredIdx;
            const primary = idx === 0;

            const btnGrad = ctx.createLinearGradient(bx, by, bx, by + btn.h);
            if (primary) {
                btnGrad.addColorStop(0, isSelected ? "rgba(62, 168, 162, 0.92)" : "rgba(42, 114, 112, 0.85)");
                btnGrad.addColorStop(1, isSelected ? "rgba(28, 92, 92, 0.96)" : "rgba(21, 64, 66, 0.92)");
            } else {
                btnGrad.addColorStop(0, isSelected ? "rgba(116, 74, 38, 0.94)" : "rgba(74, 46, 24, 0.88)");
                btnGrad.addColorStop(1, isSelected ? "rgba(68, 40, 18, 0.98)" : "rgba(42, 25, 13, 0.94)");
            }
            ctx.fillStyle = btnGrad;
            ctx.beginPath();
            ctx.roundRect(bx, by, btn.w, btn.h, 11);
            ctx.fill();

            ctx.strokeStyle = isSelected
                ? (primary ? "#9efffa" : "#ffe19e")
                : (primary ? "rgba(103, 247, 238, 0.5)" : "rgba(231, 184, 107, 0.45)");
            ctx.lineWidth = isSelected ? 2 : 1.3;
            ctx.stroke();

            ctx.fillStyle = isSelected ? "#ffffff" : "#f7e7c8";
            ctx.font = "bold 13.5px system-ui, sans-serif";
            ctx.fillText(btn.label, bx + btn.w * 0.5, by + 24);
        });

        ctx.fillStyle = "#c8ac84";
        ctx.font = "11px system-ui, sans-serif";
        ctx.fillText("Click a button or use  ← →  +  Enter / Space  •  R Quick Replay", 0, y + 354);
        ctx.restore();
    }

    _renderModalOverlay(ctx, title, subtitle, lines) {
        ctx.save();
        ctx.fillStyle = "rgba(14, 8, 4, 0.66)";
        ctx.fillRect(0, 0, this.width, this.height);

        const cardW = 460;
        const cardH = 210;
        const x = (this.width - cardW) * 0.5;
        const y = (this.height - cardH) * 0.5;

        const panel = ctx.createLinearGradient(x, y, x, y + cardH);
        panel.addColorStop(0, "rgba(56, 34, 20, 0.95)");
        panel.addColorStop(1, "rgba(24, 14, 9, 0.96)");
        ctx.fillStyle = panel;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 16);
        ctx.fill();

        ctx.strokeStyle = "rgba(231, 184, 107, 0.6)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = "#fce7bf";
        ctx.font = "bold 28px Georgia, serif";
        ctx.fillText(title, this.width * 0.5, y + 60);

        ctx.fillStyle = "#d9c2a3";
        ctx.font = "14px system-ui, sans-serif";
        ctx.fillText(subtitle, this.width * 0.5, y + 94);

        ctx.fillStyle = "#7cfcf4";
        ctx.font = "600 14px system-ui, sans-serif";
        lines.forEach((line, idx) => {
            ctx.fillText(line, this.width * 0.5, y + 140 + idx * 24);
        });
        ctx.restore();
    }
}

window.ParticleSystem = ParticleSystem;
window.IllustratedRenderer = IllustratedRenderer;
