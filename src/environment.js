/**
 * Reusable 2D Illustrated Environment Rendering System for "Obelisk: Sands of Time"
 *
 * Renders five distinct, cohesive multi-layered temple/desert environments:
 *   Layer 1: Distant desert mountains & atmospheric sky
 *   Layer 2: Ancient temple walls, massive sandstone monoliths, staircases,
 *            broken stone structures, decorative inscriptions & mechanicals
 *   Layer 3: Middle-ground carved stone pillars & golden volumetric sunlight
 *   Layer 4: Foreground desert rocks, sand drifts & atmospheric framing
 *   Layer 5: Interactive gameplay platforms with sand-covered ground & masonry
 *
 * All layers use smooth Canvas 2D gradients, hand-painted sandstone textures,
 * crisp illustrated outlines, and realistic soft shadows (no pixel art, no 3D).
 */
class EnvironmentRenderer {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.layerCache = new Map();
        this.sandstonePattern = this._createHandPaintedSandstonePattern();
    }

    _createHandPaintedSandstonePattern() {
        const off = document.createElement("canvas");
        off.width = 192;
        off.height = 192;
        const ctx = off.getContext("2d");

        const base = ctx.createLinearGradient(0, 0, 0, 192);
        base.addColorStop(0, "#dfaa68");
        base.addColorStop(0.5, "#c5894b");
        base.addColorStop(1, "#9b6431");
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, 192, 192);

        // Hand-painted sedimentary strata bands
        for (let y = 12; y < 192; y += 22) {
            ctx.strokeStyle = y % 44 === 12 ? "rgba(255, 228, 174, 0.16)" : "rgba(82, 43, 16, 0.16)";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(55, y - 4, 130, y + 4, 192, y);
            ctx.stroke();
        }

        // Soft painterly mineral speckles
        for (let i = 0; i < 220; i++) {
            const x = (i * 67) % 192;
            const y = (i * 113) % 192;
            const r = 0.7 + (i % 3) * 0.65;
            ctx.fillStyle = i % 3 === 0 ? "rgba(255, 236, 196, 0.12)" : "rgba(64, 34, 13, 0.11)";
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        return off;
    }

    _getOrBakeLevelLayers(level) {
        const key = `${level.index}_${level.name}`;
        if (this.layerCache.has(key)) {
            return this.layerCache.get(key);
        }

        const makeLayer = () => {
            const canvas = document.createElement("canvas");
            canvas.width = this.width;
            canvas.height = this.height;
            return canvas;
        };

        const backCanvas = makeLayer();
        const backCtx = backCanvas.getContext("2d");
        backCtx.imageSmoothingEnabled = true;

        // Layer 1: Distant Desert Mountains & Sky
        this._paintLayer1Mountains(backCtx, level.palette, level.environment);

        // Layer 2: Ancient Temple Structures, Monoliths, Staircases, Inscriptions & Mechanicals
        this._paintLayer2Structures(backCtx, level.environment);

        // Layer 3: Middle-ground Carved Pillars
        const midCanvas = makeLayer();
        const midCtx = midCanvas.getContext("2d");
        midCtx.imageSmoothingEnabled = true;
        this._paintLayer3MiddlePillars(midCtx, level.environment, level.pillars);

        // Layer 4: Foreground Rocks, Sand Drifts & Decorations
        const foreCanvas = makeLayer();
        const foreCtx = foreCanvas.getContext("2d");
        foreCtx.imageSmoothingEnabled = true;
        this._paintLayer4Foreground(foreCtx, level.environment);

        const baked = { backCanvas, midCanvas, foreCanvas };
        this.layerCache.set(key, baked);
        return baked;
    }

    renderBackgroundLayers(ctx, level, time, chronosActive) {
        const baked = this._getOrBakeLevelLayers(level);

        // Layers 1 + 2
        ctx.drawImage(baked.backCanvas, 0, 0);

        // Level 5 twilight eclipse sky & animated background mechanisms
        if (level.index === 4) {
            this._renderLevel5EclipseSky(ctx, level.environment, time, chronosActive);
        }

        // Animated solar / astral bloom behind middle pillars
        this._renderSunBloom(ctx, level.environment, time, chronosActive);

        if (level.index === 4) {
            this._renderLevel5AnimatedDecor(ctx, level.environment, time, chronosActive);
        }

        // Layer 3 (Middle-ground pillars)
        ctx.drawImage(baked.midCanvas, 0, 0);

        // Soft animated golden sunlight shafts passing across pillars
        this._renderVolumetricSunbeams(ctx, level.palette, level.environment, time, chronosActive);
    }

    renderForegroundLayer(ctx, level) {
        const baked = this._getOrBakeLevelLayers(level);
        ctx.drawImage(baked.foreCanvas, 0, 0);
    }

    // -------------------------------------------------------------------------
    // LAYER 1: DISTANT DESERT MOUNTAINS & SKY
    // -------------------------------------------------------------------------
    _paintLayer1Mountains(ctx, palette, env) {
        const sky = ctx.createLinearGradient(0, 0, 0, this.height);
        sky.addColorStop(0, palette.skyTop);
        sky.addColorStop(0.52, palette.skyMid);
        sky.addColorStop(1, palette.skyLow);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, this.width, this.height);

        const sun = env.sun || { x: 700, y: 120, r: 44 };
        // Distant sunlit atmospheric halo
        const halo = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.3, sun.x, sun.y, sun.r * 4.2);
        halo.addColorStop(0, "rgba(255, 240, 198, 0.72)");
        halo.addColorStop(0.35, "rgba(248, 195, 114, 0.25)");
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, this.width, this.height);

        // Painted distant mountain ranges (back -> front with atmospheric perspective)
        const ranges = env.mountainRanges || [];
        ranges.forEach((range, idx) => {
            const mGrad = ctx.createLinearGradient(0, range.minY, 0, this.height);
            mGrad.addColorStop(0, range.topColor);
            mGrad.addColorStop(0.6, range.midColor);
            mGrad.addColorStop(1, range.baseColor);

            ctx.save();
            ctx.fillStyle = mGrad;
            ctx.beginPath();
            ctx.moveTo(0, this.height);
            const pts = range.points;
            ctx.lineTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) {
                const prev = pts[i - 1];
                const curr = pts[i];
                const cx = (prev[0] + curr[0]) * 0.5;
                const cy = (prev[1] + curr[1]) * 0.5;
                ctx.quadraticCurveTo(prev[0], prev[1], cx, cy);
            }
            const last = pts[pts.length - 1];
            ctx.lineTo(last[0], last[1]);
            ctx.lineTo(this.width, this.height);
            ctx.closePath();
            ctx.fill();

            // Sunlit ridge highlights & cliff facet shading
            ctx.strokeStyle = range.ridgeHighlight || "rgba(255, 224, 166, 0.22)";
            ctx.lineWidth = idx === 0 ? 1.4 : 2;
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) {
                ctx.lineTo(pts[i][0], pts[i][1]);
            }
            ctx.stroke();

            // Soft ridge shadow facets
            ctx.fillStyle = "rgba(38, 19, 10, 0.18)";
            for (let i = 1; i < pts.length - 1; i += 2) {
                const peak = pts[i];
                const next = pts[i + 1];
                if (peak[1] < next[1]) {
                    ctx.beginPath();
                    ctx.moveTo(peak[0], peak[1]);
                    ctx.lineTo(next[0], next[1]);
                    ctx.lineTo(peak[0] + (next[0] - peak[0]) * 0.3, next[1] + 55);
                    ctx.closePath();
                    ctx.fill();
                }
            }
            ctx.restore();
        });

        // Atmospheric horizon mist separating mountains from temple ruins
        const haze = ctx.createLinearGradient(0, 260, 0, 440);
        haze.addColorStop(0, "rgba(235, 182, 114, 0)");
        haze.addColorStop(0.7, "rgba(222, 165, 96, 0.16)");
        haze.addColorStop(1, "rgba(52, 29, 15, 0.28)");
        ctx.fillStyle = haze;
        ctx.fillRect(0, 260, this.width, 180);
    }

    // -------------------------------------------------------------------------
    // LAYER 2: TEMPLE WALLS, MONOLITHS, STAIRCASES, BROKEN RUINS & MECHANICALS
    // -------------------------------------------------------------------------
    _paintLayer2Structures(ctx, env) {
        // 2a. Ancient Temple Walls & Recessed Archways
        for (const wall of env.templeWalls || []) {
            this._drawTempleWall(ctx, wall);
        }

        // 2b. Massive Sandstone Monoliths
        for (const mono of env.monoliths || []) {
            this._drawMonolith(ctx, mono);
        }

        // 2c. Ancient Staircases
        for (const stair of env.staircases || []) {
            this._drawStaircase(ctx, stair);
        }

        // 2d. Broken Stone Structures (lintels, fallen arch segments, cracked blocks)
        for (const ruin of env.brokenStructures || []) {
            this._drawBrokenStructure(ctx, ruin);
        }

        // 2e. Mechanical Decorations (wall astrolabes, counterweight chains, conduits)
        for (const mech of env.mechanicals || []) {
            this._drawMechanicalDecor(ctx, mech);
        }

        // 2f. Decorative Wall Inscriptions & Relief Carvings
        for (const ins of env.inscriptions || []) {
            this._drawInscription(ctx, ins);
        }
    }

    _drawTempleWall(ctx, wall) {
        ctx.save();
        const grad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
        grad.addColorStop(0, wall.topColor || "#966137");
        grad.addColorStop(1, wall.bottomColor || "#4f2e17");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(wall.x, wall.y, wall.w, wall.h, 4);
        ctx.fill();

        // Coursetted stone block lines
        ctx.strokeStyle = "rgba(42, 22, 10, 0.34)";
        ctx.lineWidth = 1.4;
        const rowH = 34;
        for (let row = 0; row * rowH < wall.h; row++) {
            const ry = wall.y + row * rowH;
            ctx.beginPath();
            ctx.moveTo(wall.x, ry);
            ctx.lineTo(wall.x + wall.w, ry);
            ctx.stroke();

            const offset = (row % 2) * 32;
            for (let bx = wall.x + 28 + offset; bx < wall.x + wall.w - 12; bx += 64) {
                ctx.beginPath();
                ctx.moveTo(bx, ry);
                ctx.lineTo(bx, Math.min(wall.y + wall.h, ry + rowH));
                ctx.stroke();
            }
        }

        // Recessed Temple Archway Niche (if specified)
        if (wall.archCount) {
            const spacing = wall.w / (wall.archCount + 1);
            for (let i = 1; i <= wall.archCount; i++) {
                const ax = wall.x + spacing * i;
                const archW = Math.min(82, spacing * 0.62);
                const archTop = wall.y + 42;
                const archBottom = wall.y + wall.h - 14;

                const nicheGrad = ctx.createLinearGradient(ax, archTop, ax, archBottom);
                nicheGrad.addColorStop(0, "rgba(26, 14, 7, 0.72)");
                nicheGrad.addColorStop(1, "rgba(58, 32, 15, 0.38)");
                ctx.fillStyle = nicheGrad;
                ctx.beginPath();
                ctx.moveTo(ax - archW * 0.5, archBottom);
                ctx.lineTo(ax - archW * 0.5, archTop + archW * 0.5);
                ctx.arc(ax, archTop + archW * 0.5, archW * 0.5, Math.PI, 0, false);
                ctx.lineTo(ax + archW * 0.5, archBottom);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = "rgba(235, 186, 114, 0.25)";
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        }

        // Top sunlit cornice & detailed outline
        ctx.fillStyle = "rgba(250, 212, 148, 0.26)";
        ctx.fillRect(wall.x, wall.y, wall.w, 6);
        ctx.strokeStyle = "rgba(38, 19, 8, 0.65)";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
        ctx.restore();
    }

    _drawMonolith(ctx, m) {
        ctx.save();
        const topW = m.w * (m.taper || 0.78);
        const inset = (m.w - topW) * 0.5;
        const x1 = m.x + inset;
        const x2 = m.x + inset + topW;
        const x3 = m.x + m.w;
        const x4 = m.x;
        const yTop = m.y;
        const yBot = m.y + m.h;

        // Atmospheric cast shadow
        ctx.fillStyle = "rgba(20, 10, 4, 0.34)";
        ctx.beginPath();
        ctx.moveTo(x2, yTop + 10);
        ctx.lineTo(x2 + 18, yTop + 20);
        ctx.lineTo(x3 + 22, yBot);
        ctx.lineTo(x3, yBot);
        ctx.closePath();
        ctx.fill();

        // Main sandstone monolith body
        const grad = ctx.createLinearGradient(m.x, yTop, x3, yBot);
        grad.addColorStop(0, "#d89f5c");
        grad.addColorStop(0.45, "#a9713b");
        grad.addColorStop(1, "#623b1c");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x1, yTop);
        ctx.lineTo(x2, yTop);
        ctx.lineTo(x3, yBot);
        ctx.lineTo(x4, yBot);
        ctx.closePath();
        ctx.fill();

        // Sunlit left bevel facet
        ctx.fillStyle = "rgba(255, 224, 166, 0.22)";
        ctx.beginPath();
        ctx.moveTo(x1, yTop);
        ctx.lineTo(x1 + topW * 0.22, yTop);
        ctx.lineTo(x4 + m.w * 0.22, yBot);
        ctx.lineTo(x4, yBot);
        ctx.closePath();
        ctx.fill();

        // Weathered cracks
        ctx.strokeStyle = "rgba(52, 27, 11, 0.45)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x4 + m.w * 0.14, yTop + m.h * 0.28);
        ctx.lineTo(x4 + m.w * 0.32, yTop + m.h * 0.34);
        ctx.lineTo(x4 + m.w * 0.26, yTop + m.h * 0.42);
        ctx.stroke();

        // Engraved rune emblem
        const cx = m.x + m.w * 0.5;
        const cy = m.y + m.h * 0.42;
        ctx.strokeStyle = m.runeColor || "rgba(92, 232, 222, 0.42)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 18);
        ctx.lineTo(cx + 12, cy);
        ctx.lineTo(cx, cy + 18);
        ctx.lineTo(cx - 12, cy);
        ctx.closePath();
        ctx.stroke();

        // Detailed outer outline
        ctx.strokeStyle = "rgba(38, 19, 8, 0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, yTop);
        ctx.lineTo(x2, yTop);
        ctx.lineTo(x3, yBot);
        ctx.lineTo(x4, yBot);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }

    _drawStaircase(ctx, s) {
        ctx.save();
        const steps = s.steps || 7;
        const stepH = s.h / steps;
        const stepW = s.w / steps;
        const dir = s.dir === "left" ? -1 : 1;

        for (let i = 0; i < steps; i++) {
            const w = s.w - i * stepW * 0.85;
            const sy = s.y + s.h - (i + 1) * stepH;
            const sx = dir === 1 ? s.x + (s.w - w) : s.x;

            const grad = ctx.createLinearGradient(sx, sy, sx, sy + stepH);
            grad.addColorStop(0, "#cf9656");
            grad.addColorStop(1, "#7c4c24");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(sx, sy, w, stepH + 2, 2);
            ctx.fill();

            // Sunlit step lip
            ctx.fillStyle = "rgba(255, 229, 178, 0.38)";
            ctx.fillRect(sx, sy, w, 3);

            // Step shadow & outline
            ctx.strokeStyle = "rgba(44, 22, 10, 0.55)";
            ctx.lineWidth = 1.2;
            ctx.strokeRect(sx, sy, w, stepH + 1);
        }
        ctx.restore();
    }

    _drawBrokenStructure(ctx, r) {
        ctx.save();
        ctx.translate(r.x, r.y);
        if (r.angle) ctx.rotate(r.angle);

        const grad = ctx.createLinearGradient(0, 0, r.w, r.h);
        grad.addColorStop(0, "#d69c5b");
        grad.addColorStop(0.6, "#a26a37");
        grad.addColorStop(1, "#5c3619");
        ctx.fillStyle = grad;

        // Jagged fractured stone block silhouette
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(r.w * 0.35, 0);
        ctx.lineTo(r.w * 0.58, 9);
        ctx.lineTo(r.w, 3);
        ctx.lineTo(r.w - 4, r.h);
        ctx.lineTo(4, r.h);
        ctx.closePath();
        ctx.fill();

        // Sunlit top bevel
        ctx.strokeStyle = "rgba(255, 224, 168, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(2, 6);
        ctx.lineTo(r.w * 0.35, 1);
        ctx.lineTo(r.w * 0.58, 9);
        ctx.lineTo(r.w - 1, 4);
        ctx.stroke();

        // Cracks & outline
        ctx.strokeStyle = "rgba(40, 20, 8, 0.72)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(r.w * 0.35, 0);
        ctx.lineTo(r.w * 0.58, 9);
        ctx.lineTo(r.w, 3);
        ctx.lineTo(r.w - 4, r.h);
        ctx.lineTo(4, r.h);
        ctx.closePath();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(r.w * 0.58, 9);
        ctx.lineTo(r.w * 0.52, r.h * 0.55);
        ctx.lineTo(r.w * 0.64, r.h * 0.78);
        ctx.stroke();
        ctx.restore();
    }

    _drawMechanicalDecor(ctx, m) {
        ctx.save();
        if (m.kind === "chain") {
            ctx.strokeStyle = "#7a5228";
            ctx.lineWidth = 3;
            for (let cy = m.y; cy < m.y + m.h; cy += 12) {
                ctx.beginPath();
                ctx.ellipse(m.x, cy + 5, 3.5, 5.5, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = "rgba(248, 206, 130, 0.35)";
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.strokeStyle = "#7a5228";
                ctx.lineWidth = 3;
            }
        } else if (m.kind === "astrolabe") {
            ctx.translate(m.x, m.y);
            ctx.strokeStyle = "rgba(218, 166, 86, 0.45)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, m.r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = "rgba(92, 232, 222, 0.32)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, m.r * 0.72, 0, Math.PI * 2);
            ctx.stroke();

            // Crossbars & radial ticks
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * m.r * 0.78, Math.sin(a) * m.r * 0.78);
                ctx.lineTo(Math.cos(a) * m.r, Math.sin(a) * m.r);
                ctx.stroke();
            }
        } else if (m.kind === "conduit") {
            const grad = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h);
            grad.addColorStop(0, "#b87e34");
            grad.addColorStop(0.5, "#74491b");
            grad.addColorStop(1, "#4c2e10");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(m.x, m.y, m.w, m.h, 4);
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 214, 146, 0.35)";
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawInscription(ctx, ins) {
        ctx.save();
        ctx.translate(ins.x, ins.y);
        ctx.strokeStyle = ins.glow ? "rgba(112, 248, 240, 0.55)" : "rgba(244, 198, 126, 0.34)";
        ctx.fillStyle = ins.glow ? "rgba(112, 248, 240, 0.16)" : "rgba(244, 198, 126, 0.1)";
        ctx.lineWidth = 1.8;

        if (ins.kind === "sundial") {
            ctx.beginPath();
            ctx.arc(0, 0, ins.r || 42, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
                ctx.lineTo(Math.cos(a) * (ins.r || 42), Math.sin(a) * (ins.r || 42));
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            // Hieroglyph tablet frieze
            const count = ins.count || 5;
            const step = 28;
            for (let i = 0; i < count; i++) {
                const gx = i * step;
                if (i % 3 === 0) {
                    ctx.beginPath();
                    ctx.arc(gx, 0, 7, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(gx, 0, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (i % 3 === 1) {
                    ctx.beginPath();
                    ctx.moveTo(gx, -8);
                    ctx.lineTo(gx + 7, 0);
                    ctx.lineTo(gx, 8);
                    ctx.lineTo(gx - 7, 0);
                    ctx.closePath();
                    ctx.stroke();
                } else {
                    ctx.beginPath();
                    ctx.moveTo(gx - 6, 7);
                    ctx.lineTo(gx, -7);
                    ctx.lineTo(gx + 6, 7);
                    ctx.moveTo(gx - 5, 2);
                    ctx.lineTo(gx + 5, 2);
                    ctx.stroke();
                }
            }
        }
        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 3: MIDDLE-GROUND CARVED PILLARS & VOLUMETRIC LIGHTING
    // -------------------------------------------------------------------------
    _paintLayer3MiddlePillars(ctx, env, gameplayPillars) {
        const allPillars = [...(env.midPillars || []), ...(gameplayPillars || []).map((p) => ({ ...p, w: 34 }))];
        for (const p of allPillars) {
            this._drawCarvedPillar(ctx, p);
        }
    }

    _drawCarvedPillar(ctx, p) {
        ctx.save();
        const w = p.w || 34;
        const broken = Boolean(p.broken);

        // Cast shadow to the right
        ctx.fillStyle = "rgba(18, 9, 4, 0.34)";
        ctx.fillRect(p.x + 8, p.y + 10, w + 4, p.h - 10);

        // Fluted sandstone shaft gradient
        const bodyGrad = ctx.createLinearGradient(p.x, 0, p.x + w, 0);
        bodyGrad.addColorStop(0, "#ebbf80");
        bodyGrad.addColorStop(0.32, "#cc9354");
        bodyGrad.addColorStop(0.76, "#935f30");
        bodyGrad.addColorStop(1, "#5a3518");
        ctx.fillStyle = bodyGrad;

        if (broken) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y + 12);
            ctx.lineTo(p.x + w * 0.42, p.y);
            ctx.lineTo(p.x + w * 0.72, p.y + 16);
            ctx.lineTo(p.x + w, p.y + 6);
            ctx.lineTo(p.x + w, p.y + p.h);
            ctx.lineTo(p.x, p.y + p.h);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.fillRect(p.x, p.y + 16, w, p.h - 28);
        }

        // Fluting lines
        ctx.strokeStyle = "rgba(70, 38, 16, 0.32)";
        ctx.lineWidth = 1.4;
        for (let fx = p.x + w * 0.28; fx < p.x + w * 0.85; fx += w * 0.24) {
            ctx.beginPath();
            ctx.moveTo(fx, p.y + 22);
            ctx.lineTo(fx, p.y + p.h - 14);
            ctx.stroke();
        }

        // Carved middle band inscription
        if (p.h > 130) {
            const bandY = p.y + p.h * 0.45;
            ctx.fillStyle = "rgba(92, 54, 22, 0.55)";
            ctx.fillRect(p.x - 1, bandY, w + 2, 18);
            ctx.strokeStyle = "rgba(248, 206, 128, 0.5)";
            ctx.lineWidth = 1.2;
            ctx.strokeRect(p.x - 1, bandY, w + 2, 18);

            ctx.fillStyle = "rgba(92, 232, 222, 0.65)";
            ctx.beginPath();
            ctx.moveTo(p.x + w * 0.5, bandY + 3);
            ctx.lineTo(p.x + w * 0.5 + 5, bandY + 9);
            ctx.lineTo(p.x + w * 0.5, bandY + 15);
            ctx.lineTo(p.x + w * 0.5 - 5, bandY + 9);
            ctx.closePath();
            ctx.fill();
        }

        // Base plinth
        ctx.fillStyle = "#8a572c";
        ctx.beginPath();
        ctx.roundRect(p.x - 6, p.y + p.h - 14, w + 12, 14, 3);
        ctx.fill();
        ctx.strokeStyle = "rgba(38, 19, 8, 0.7)";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Top lotus capital (unless broken)
        if (!broken) {
            const capGrad = ctx.createLinearGradient(p.x - 6, p.y, p.x + w + 6, p.y + 18);
            capGrad.addColorStop(0, "#f4ce8f");
            capGrad.addColorStop(1, "#855226");
            ctx.fillStyle = capGrad;
            ctx.beginPath();
            ctx.moveTo(p.x - 8, p.y);
            ctx.lineTo(p.x + w + 8, p.y);
            ctx.lineTo(p.x + w + 2, p.y + 18);
            ctx.lineTo(p.x - 2, p.y + 18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }

    _renderSunBloom(ctx, env, time, chronosActive) {
        const sun = env.sun || { x: 700, y: 120, r: 44 };
        const pulse = 1 + Math.sin(time * 0.9) * 0.06;
        const g = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, sun.r * 2.6 * pulse);
        g.addColorStop(0, chronosActive ? "rgba(182, 255, 250, 0.42)" : "rgba(255, 236, 186, 0.46)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sun.x, sun.y, sun.r * 2.6 * pulse, 0, Math.PI * 2);
        ctx.fill();
    }

    _renderLevel5EclipseSky(ctx, env, time, chronosActive) {
        const t = time * (chronosActive ? 0.35 : 1);
        const sun = env.sun || { x: 480, y: 108, r: 52 };

        ctx.save();
        // Twinkling twilight stars in the upper eclipse sky
        for (let i = 0; i < 28; i++) {
            const sx = ((i * 173 + 41) % (this.width - 40)) + 20;
            const sy = ((i * 89 + 19) % 190) + 14;
            if (Math.hypot(sx - sun.x, sy - sun.y) < sun.r * 1.45) continue;
            const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * (1.2 + (i % 4) * 0.45) + i * 1.7));
            ctx.globalAlpha = twinkle;
            ctx.fillStyle = i % 5 === 0 ? "#8efbf4" : "#ffe7bd";
            ctx.beginPath();
            ctx.arc(sx, sy, (i % 3 === 0 ? 1.6 : 1.0), 0, Math.PI * 2);
            ctx.fill();
        }

        // Rotating celestial eclipse corona & counter-rotating Chronos ring
        ctx.globalAlpha = 1;
        ctx.translate(sun.x, sun.y);

        // Dark eclipse core occluding center of sun
        const coreGrad = ctx.createRadialGradient(0, 0, sun.r * 0.2, 0, 0, sun.r * 0.92);
        coreGrad.addColorStop(0, "#121022");
        coreGrad.addColorStop(0.76, "#241932");
        coreGrad.addColorStop(1, "rgba(255, 198, 108, 0.85)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, sun.r * 0.78, 0, Math.PI * 2);
        ctx.fill();

        // Outer golden corona ring
        ctx.save();
        ctx.rotate(t * 0.14);
        ctx.strokeStyle = chronosActive ? "rgba(126, 252, 244, 0.55)" : "rgba(255, 212, 132, 0.48)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([12, 9]);
        ctx.beginPath();
        ctx.arc(0, 0, sun.r * 1.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let k = 0; k < 6; k++) {
            const ang = (Math.PI * 2 * k) / 6;
            const rx = Math.cos(ang) * (sun.r * 1.08);
            const ry = Math.sin(ang) * (sun.r * 1.08);
            ctx.fillStyle = k % 2 === 0 ? "#9efffa" : "#ffd88b";
            ctx.beginPath();
            ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Inner counter-rotating teal astral ring
        ctx.save();
        ctx.rotate(-t * 0.24);
        ctx.strokeStyle = "rgba(108, 245, 238, 0.38)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, sun.r * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
    }

    _renderLevel5AnimatedDecor(ctx, env, time, chronosActive) {
        const t = time * (chronosActive ? 0.35 : 1);
        ctx.save();

        // Live rotating astrolabe arm & glyph pulse over Level 5 center chamber
        for (const mech of env.mechanicals || []) {
            if (mech.kind === "astrolabe") {
                ctx.save();
                ctx.translate(mech.x, mech.y);
                ctx.rotate(t * 0.22);
                ctx.strokeStyle = chronosActive ? "rgba(126, 255, 248, 0.48)" : "rgba(255, 206, 118, 0.35)";
                ctx.lineWidth = 1.6;
                ctx.setLineDash([8, 10]);
                ctx.beginPath();
                ctx.arc(0, 0, mech.r * 0.86, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                for (let i = 0; i < 4; i++) {
                    const a = (Math.PI * 0.5) * i;
                    ctx.fillStyle = chronosActive ? "#8efffa" : "#ffcf76";
                    ctx.beginPath();
                    ctx.arc(Math.cos(a) * mech.r * 0.86, Math.sin(a) * mech.r * 0.86, 2.3, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        }

        // Pulsing turquoise runes on the central monolith
        for (const m of env.monoliths || []) {
            const cx = m.x + m.w * 0.5;
            const cy = m.y + m.h * 0.42;
            const pulse = 0.35 + 0.35 * Math.sin(t * 2.2);
            const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
            glow.addColorStop(0, `rgba(104, 248, 240, ${pulse * 0.48})`);
            glow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, 34, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _renderVolumetricSunbeams(ctx, palette, env, time, chronosActive) {
        ctx.save();
        ctx.fillStyle = chronosActive ? "rgba(110, 246, 238, 0.11)" : palette.beamColor;
        const beamOffsets = env.beamOffsets || [150, 420, 690];
        beamOffsets.forEach((bx, i) => {
            const sway = Math.sin(time * 0.35 + i * 1.4) * 14;
            ctx.beginPath();
            ctx.moveTo(bx + sway, 0);
            ctx.lineTo(bx + 92 + sway, 0);
            ctx.lineTo(bx + 245 + sway, this.height);
            ctx.lineTo(bx + 110 + sway, this.height);
            ctx.closePath();
            ctx.fill();
        });
        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 4: FOREGROUND DESERT ROCKS, SAND DRIFTS & DECORATIONS
    // -------------------------------------------------------------------------
    _paintLayer4Foreground(ctx, env) {
        // Sand drifts hugging floor corners & lower structures
        for (const drift of env.sandDrifts || []) {
            ctx.save();
            const g = ctx.createLinearGradient(drift.x, drift.y - drift.h, drift.x, drift.y + 8);
            g.addColorStop(0, "#f2c985");
            g.addColorStop(0.55, "#cf9652");
            g.addColorStop(1, "#8d5828");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(drift.x, drift.y);
            ctx.bezierCurveTo(
                drift.x + drift.w * 0.32,
                drift.y - drift.h * 1.15,
                drift.x + drift.w * 0.68,
                drift.y - drift.h * 0.85,
                drift.x + drift.w,
                drift.y
            );
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "rgba(255, 236, 194, 0.45)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(drift.x + 4, drift.y - 1);
            ctx.bezierCurveTo(
                drift.x + drift.w * 0.32,
                drift.y - drift.h * 1.12,
                drift.x + drift.w * 0.68,
                drift.y - drift.h * 0.82,
                drift.x + drift.w - 4,
                drift.y - 1
            );
            ctx.stroke();
            ctx.restore();
        }

        // Foreground desert rocks & weathered stone clusters
        for (const rock of env.foregroundRocks || []) {
            this._drawDesertRock(ctx, rock);
        }
    }

    _drawDesertRock(ctx, rock) {
        ctx.save();
        const { x, y, w, h } = rock;

        // Ground shadow
        ctx.fillStyle = "rgba(18, 8, 4, 0.45)";
        ctx.beginPath();
        ctx.ellipse(x + w * 0.52, y + h, w * 0.56, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        const grad = ctx.createLinearGradient(x, y, x + w, y + h);
        grad.addColorStop(0, "#d89e5d");
        grad.addColorStop(0.5, "#9a6332");
        grad.addColorStop(1, "#4d2c14");
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.bezierCurveTo(x + w * 0.08, y + h * 0.25, x + w * 0.28, y, x + w * 0.48, y + h * 0.08);
        ctx.bezierCurveTo(x + w * 0.72, y + h * 0.16, x + w * 0.94, y + h * 0.42, x + w, y + h);
        ctx.closePath();
        ctx.fill();

        // Warm rim light on upper-left ridge
        ctx.strokeStyle = "rgba(255, 224, 168, 0.45)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + h * 0.85);
        ctx.bezierCurveTo(x + w * 0.1, y + h * 0.26, x + w * 0.28, y + 2, x + w * 0.48, y + h * 0.09);
        ctx.stroke();

        // Crisp dark outline
        ctx.strokeStyle = "rgba(34, 16, 6, 0.78)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.bezierCurveTo(x + w * 0.08, y + h * 0.25, x + w * 0.28, y, x + w * 0.48, y + h * 0.08);
        ctx.bezierCurveTo(x + w * 0.72, y + h * 0.16, x + w * 0.94, y + h * 0.42, x + w, y + h);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }
}

window.EnvironmentRenderer = EnvironmentRenderer;
