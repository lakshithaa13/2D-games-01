/**
 * Illustrated 2D Platform Renderer (Rendering Only — Zero Collision Logic)
 *
 * Renders all 6 platform types with hand-painted sandstone textures,
 * smooth gradients, carved masonry, bevel highlights, and cast shadows:
 *   1. permanent       - Grounded sandstone masonry & sand-covered crest
 *   2. elevated        - Raised temple ledges with stone corbel brackets & drop shadow
 *   3. narrow          - Compact beveled sandstone plinths with rune mark
 *   4. unstable        - Cracked weathered slabs that tremble & reform
 *   5. moving          - Oscillating sandstone-and-brass ferries along track rails
 *   6. gear_controlled - Counterweight lifts with bronze gear hubs & power indicator
 */
class PlatformRenderer {
    constructor(sandstonePattern) {
        this.sandstonePattern = sandstonePattern;
    }

    renderStaticPlatforms(ctx, platforms) {
        const pattern = ctx.createPattern(this.sandstonePattern, "repeat");
        for (const plat of platforms) {
            switch (plat.kind) {
                case "narrow":
                    this._drawNarrowPlatform(ctx, plat, pattern);
                    break;
                case "elevated":
                    this._drawElevatedPlatform(ctx, plat, pattern);
                    break;
                case "permanent":
                default:
                    this._drawPermanentPlatform(ctx, plat, pattern);
                    break;
            }
        }
    }

    renderUnstablePlatforms(ctx, unstablePlatforms) {
        const pattern = ctx.createPattern(this.sandstonePattern, "repeat");
        for (const plat of unstablePlatforms) {
            ctx.save();
            ctx.globalAlpha = plat.alpha;
            const rx = plat.x + plat.shakeOffsetX;
            const ry = plat.y + plat.shakeOffsetY;

            if (plat.state === "collapsed") {
                ctx.strokeStyle = "rgba(235, 190, 120, 0.55)";
                ctx.lineWidth = 1.6;
                ctx.setLineDash([6, 5]);
                ctx.beginPath();
                ctx.roundRect(plat.baseX, plat.baseY, plat.w, plat.h, 5);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
                continue;
            }

            // Drop shadow
            this._drawDropShadow(ctx, rx, ry, plat.w, plat.h, 16);

            // Cracked sandstone slab
            ctx.beginPath();
            ctx.roundRect(rx, ry, plat.w, plat.h, 5);
            ctx.clip();

            ctx.fillStyle = pattern || "#b67b40";
            ctx.fillRect(rx, ry, plat.w, plat.h);

            // Warm weathered amber tint when shaking
            if (plat.state === "shaking") {
                ctx.fillStyle = "rgba(255, 148, 72, 0.25)";
                ctx.fillRect(rx, ry, plat.w, plat.h);
            }

            this._drawSandCrest(ctx, rx, ry, plat.w);

            // Prominent fracture lines
            ctx.strokeStyle = "rgba(42, 20, 8, 0.72)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(rx + plat.w * 0.28, ry + 2);
            ctx.lineTo(rx + plat.w * 0.34, ry + plat.h * 0.55);
            ctx.lineTo(rx + plat.w * 0.26, ry + plat.h);
            ctx.moveTo(rx + plat.w * 0.68, ry + 2);
            ctx.lineTo(rx + plat.w * 0.62, ry + plat.h * 0.6);
            ctx.lineTo(rx + plat.w * 0.72, ry + plat.h);
            ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.globalAlpha = plat.alpha;
            ctx.strokeStyle = plat.state === "shaking" ? "#ffb870" : "rgba(52, 27, 11, 0.78)";
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.roundRect(rx, ry, plat.w, plat.h, 5);
            ctx.stroke();
            ctx.restore();
        }
    }

    renderMovingPlatforms(ctx, movingPlatforms) {
        for (const mp of movingPlatforms) {
            ctx.save();

            // Guide rail trace
            ctx.strokeStyle = mp.kind === "gear_controlled"
                ? (mp.powered ? "rgba(92, 232, 222, 0.28)" : "rgba(235, 180, 96, 0.16)")
                : "rgba(235, 190, 120, 0.24)";
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(mp.startX + mp.w * 0.5, mp.startY + mp.h * 0.5);
            ctx.lineTo(mp.endX + mp.w * 0.5, mp.endY + mp.h * 0.5);
            ctx.stroke();
            ctx.setLineDash([]);

            // Drop shadow
            this._drawDropShadow(ctx, mp.x, mp.y, mp.w, mp.h, 16);

            // Body gradient
            const g = ctx.createLinearGradient(mp.x, mp.y, mp.x, mp.y + mp.h);
            if (mp.kind === "gear_controlled") {
                g.addColorStop(0, mp.frozen ? "#7ee8e0" : (mp.powered ? "#ffd78e" : "#9c7246"));
                g.addColorStop(0.45, "#b77a35");
                g.addColorStop(1, "#5c3614");
            } else {
                g.addColorStop(0, mp.frozen ? "#7de8e0" : "#f4cb84");
                g.addColorStop(0.4, "#c6893e");
                g.addColorStop(1, "#6d421a");
            }
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 6);
            ctx.fill();

            ctx.strokeStyle = mp.frozen ? "#9ffff9" : "#ffe6ad";
            ctx.lineWidth = 1.8;
            ctx.stroke();

            if (mp.kind === "gear_controlled") {
                // Brass side cog brackets & glowing power core
                ctx.fillStyle = "#6c421a";
                ctx.strokeStyle = "#f2c678";
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.arc(mp.x + 12, mp.y + mp.h * 0.5, 5, 0, Math.PI * 2);
                ctx.arc(mp.x + mp.w - 12, mp.y + mp.h * 0.5, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = mp.powered ? "#5ce8de" : "#d47348";
                ctx.beginPath();
                ctx.arc(mp.x + mp.w * 0.5, mp.y + mp.h * 0.5, 4.5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = mp.frozen ? "#a6fff9" : "#5ce8de";
                ctx.beginPath();
                ctx.arc(mp.x + mp.w * 0.5, mp.y + mp.h * 0.5, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    _drawPermanentPlatform(ctx, plat, pattern) {
        ctx.save();
        const isFloor = plat.style === "floor";
        if (!isFloor) {
            this._drawDropShadow(ctx, plat.x, plat.y, plat.w, plat.h, 20);
        }

        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, isFloor ? 0 : 6);
        ctx.clip();

        ctx.fillStyle = pattern || "#b97e43";
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        this._drawMasonryJoints(ctx, plat.x, plat.y, plat.w, plat.h, 56);
        this._drawSandCrest(ctx, plat.x, plat.y, plat.w);
        ctx.restore();

        this._drawOutline(ctx, plat.x, plat.y, plat.w, plat.h, isFloor ? 0 : 6);
    }

    _drawElevatedPlatform(ctx, plat, pattern) {
        ctx.save();
        this._drawDropShadow(ctx, plat.x, plat.y, plat.w, plat.h, 20);

        // Decorative carved stone underside corbels
        ctx.fillStyle = "#6e421e";
        ctx.strokeStyle = "rgba(40, 20, 8, 0.72)";
        ctx.lineWidth = 1.4;
        for (const cx of [plat.x + 16, plat.x + plat.w - 28]) {
            ctx.beginPath();
            ctx.moveTo(cx, plat.y + plat.h - 1);
            ctx.lineTo(cx + 12, plat.y + plat.h - 1);
            ctx.lineTo(cx + 6, plat.y + plat.h + 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 7);
        ctx.clip();

        ctx.fillStyle = pattern || "#c28648";
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        this._drawMasonryJoints(ctx, plat.x, plat.y, plat.w, plat.h, 48);
        this._drawSandCrest(ctx, plat.x, plat.y, plat.w);

        if (plat.oneWay) {
            ctx.fillStyle = "rgba(255, 228, 166, 0.45)";
            ctx.fillRect(plat.x, plat.y, plat.w, 2.5);
        }
        ctx.restore();

        this._drawOutline(ctx, plat.x, plat.y, plat.w, plat.h, 7);
    }

    _drawNarrowPlatform(ctx, plat, pattern) {
        ctx.save();
        this._drawDropShadow(ctx, plat.x, plat.y, plat.w, plat.h, 18);

        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 8);
        ctx.clip();

        ctx.fillStyle = pattern || "#c68b4b";
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        // Beveled bronze end-caps distinguishing narrow stepping plinths
        ctx.fillStyle = "rgba(116, 72, 28, 0.55)";
        ctx.fillRect(plat.x, plat.y, 10, plat.h);
        ctx.fillRect(plat.x + plat.w - 10, plat.y, 10, plat.h);

        this._drawSandCrest(ctx, plat.x, plat.y, plat.w);

        // Center diamond glyph
        const cx = plat.x + plat.w * 0.5;
        const cy = plat.y + plat.h * 0.58;
        ctx.fillStyle = "rgba(255, 224, 152, 0.55)";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 3.5);
        ctx.lineTo(cx + 4, cy);
        ctx.lineTo(cx, cy + 3.5);
        ctx.lineTo(cx - 4, cy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        this._drawOutline(ctx, plat.x, plat.y, plat.w, plat.h, 8);
    }

    _drawDropShadow(ctx, x, y, w, h, depth) {
        const sh = ctx.createLinearGradient(0, y + h, 0, y + h + depth);
        sh.addColorStop(0, "rgba(16, 8, 3, 0.48)");
        sh.addColorStop(1, "rgba(16, 8, 3, 0)");
        ctx.fillStyle = sh;
        ctx.fillRect(x + 4, y + h, Math.max(0, w - 4), depth);
    }

    _drawMasonryJoints(ctx, x, y, w, h, step) {
        ctx.strokeStyle = "rgba(68, 36, 14, 0.36)";
        ctx.lineWidth = 1.5;
        for (let bx = x + step * 0.85; bx < x + w - 10; bx += step) {
            ctx.beginPath();
            ctx.moveTo(bx, y + 4);
            ctx.lineTo(bx, y + h);
            ctx.stroke();
        }
    }

    _drawSandCrest(ctx, x, y, w) {
        const sandGrad = ctx.createLinearGradient(0, y, 0, y + 11);
        sandGrad.addColorStop(0, "#fae0a8");
        sandGrad.addColorStop(0.55, "#e0aa60");
        sandGrad.addColorStop(1, "rgba(196, 134, 65, 0)");
        ctx.fillStyle = sandGrad;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + 8);
        for (let sx = x + w; sx >= x; sx -= 24) {
            const wave = Math.sin(sx * 0.09 + y) * 2.3;
            ctx.lineTo(sx, y + 8 + wave);
        }
        ctx.closePath();
        ctx.fill();
    }

    _drawOutline(ctx, x, y, w, h, radius) {
        ctx.save();
        ctx.strokeStyle = "rgba(52, 27, 11, 0.74)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, radius);
        ctx.stroke();
        ctx.restore();
    }
}

window.PlatformRenderer = PlatformRenderer;
