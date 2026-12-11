/**
 * Complete 2D Bounding-Box Collision System (Logic Only — Zero Rendering)
 *
 * Implements:
 *   - AABB intersection & inset hazard detection
 *   - Axis-separated horizontal & vertical resolution
 *   - Ground, landing, and falling detection
 *   - Moving platform carry interaction
 *   - Screen boundary enforcement
 *   - Parabolic jump gap reachability helper
 */
class CollisionSystem {
    static intersects(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    static intersectsInset(a, b, insetX = 0, insetY = 0) {
        const bx = b.x + insetX;
        const by = b.y + insetY;
        const bw = Math.max(1, b.w - insetX * 2);
        const bh = Math.max(1, b.h - insetY * 2);
        return (
            a.x < bx + bw &&
            a.x + a.w > bx &&
            a.y < by + bh &&
            a.y + a.h > by
        );
    }

    static detectGround(entity, solids) {
        const footProbe = {
            x: entity.x + 2,
            y: entity.y + entity.h,
            w: Math.max(1, entity.w - 4),
            h: 2
        };

        for (const solid of solids) {
            if (!solid.solid) continue;
            if (solid.oneWay && entity.y + entity.h > solid.y + 6) continue;
            if (CollisionSystem.intersects(footProbe, solid)) {
                return solid;
            }
        }
        return null;
    }

    static applyMovingPlatformCarry(entity) {
        if (!entity.onGround || !entity.groundPlatform) return;
        const plat = entity.groundPlatform;
        if (plat.dx) entity.x += plat.dx;
        if (plat.dy) entity.y += plat.dy;
    }

    static resolveHorizontal(entity, solids) {
        for (const solid of solids) {
            if (!solid.solid || solid.oneWay) continue;
            if (!CollisionSystem.intersects(entity, solid)) continue;

            if (entity.vx > 0) {
                entity.x = solid.x - entity.w;
                entity.vx = 0;
            } else if (entity.vx < 0) {
                entity.x = solid.x + solid.w;
                entity.vx = 0;
            } else {
                const eCx = entity.x + entity.w * 0.5;
                const sCx = solid.x + solid.w * 0.5;
                if (eCx < sCx) {
                    entity.x = solid.x - entity.w;
                } else {
                    entity.x = solid.x + solid.w;
                }
            }
        }
    }

    static resolveVertical(entity, solids, prevBottom) {
        entity.onGround = false;
        entity.groundPlatform = null;

        for (const solid of solids) {
            if (!solid.solid) continue;
            if (!CollisionSystem.intersects(entity, solid)) continue;

            if (solid.oneWay) {
                const carryTol = Math.abs(solid.dy || 0);
                if (entity.vy >= 0 && prevBottom <= solid.y + 8 + carryTol) {
                    entity.y = solid.y - entity.h;
                    entity.vy = 0;
                    entity.onGround = true;
                    entity.groundPlatform = solid;
                }
                continue;
            }

            if (entity.vy > 0) {
                entity.y = solid.y - entity.h;
                entity.vy = 0;
                entity.onGround = true;
                entity.groundPlatform = solid;
            } else if (entity.vy < 0) {
                // Subtle corner-correction nudge when head clips a solid edge by <= 5px
                const leftOverlap = (entity.x + entity.w) - solid.x;
                const rightOverlap = (solid.x + solid.w) - entity.x;
                if (leftOverlap > 0 && leftOverlap <= 5 && entity.x < solid.x) {
                    const testBox = { x: solid.x - entity.w, y: entity.y, w: entity.w, h: entity.h };
                    const blocked = solids.some((other) => other !== solid && other.solid && !other.oneWay && CollisionSystem.intersects(testBox, other));
                    if (!blocked) {
                        entity.x = solid.x - entity.w;
                        continue;
                    }
                } else if (rightOverlap > 0 && rightOverlap <= 5 && entity.x + entity.w > solid.x + solid.w) {
                    const testBox = { x: solid.x + solid.w, y: entity.y, w: entity.w, h: entity.h };
                    const blocked = solids.some((other) => other !== solid && other.solid && !other.oneWay && CollisionSystem.intersects(testBox, other));
                    if (!blocked) {
                        entity.x = solid.x + solid.w;
                        continue;
                    }
                }
                entity.y = solid.y + solid.h;
                entity.vy = 0;
            }
        }
    }

    static detectLanding(wasOnGround, onGround, preImpactVy, minImpactSpeed = 95) {
        if (!wasOnGround && onGround) {
            return { landed: true, hardImpact: preImpactVy >= minImpactSpeed };
        }
        return { landed: false, hardImpact: false };
    }

    static detectFalling(onGround, vy) {
        return !onGround && vy > 15;
    }

    static intersectsCircle(rect, cx, cy, r) {
        const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
        const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
        const dx = cx - nearestX;
        const dy = cy - nearestY;
        return dx * dx + dy * dy <= r * r;
    }

    static detectHazard(entity, hazards) {
        for (const hazard of hazards) {
            if (hazard.kind === "blade") {
                const cx = hazard.x + hazard.w * 0.5;
                const cy = hazard.y + hazard.h * 0.5;
                const r = Math.max(4, Math.min(hazard.w, hazard.h) * 0.42);
                if (CollisionSystem.intersectsCircle(entity, cx, cy, r)) {
                    return hazard;
                }
                continue;
            }
            const insetX = hazard.kind === "spikes" ? 5 : 4;
            const insetY = hazard.kind === "spikes" ? 3 : 4;
            if (CollisionSystem.intersectsInset(entity, hazard, insetX, insetY)) {
                return hazard;
            }
        }
        return null;
    }

    static resolveScreenBounds(entity, bounds) {
        const width = bounds && typeof bounds.width === "number" ? bounds.width : 960;
        const height = bounds && typeof bounds.height === "number" ? bounds.height : 540;
        const maxX = Math.max(0, width - entity.w);

        if (entity.x < 0) {
            entity.x = 0;
            if (entity.vx < 0) entity.vx = 0;
        } else if (entity.x > maxX) {
            entity.x = maxX;
            if (entity.vx > 0) entity.vx = 0;
        }

        if (entity.y < 0) {
            entity.y = 0;
            if (entity.vy < 0) entity.vy = 0;
        }

        return entity.y > height + 36;
    }

    static clampToBounds(entity, width, height) {
        return CollisionSystem.resolveScreenBounds(entity, { width, height });
    }

    /**
     * Computes safe jump capability for a PlayerController config and verifies
     * whether a jump from `fromPlat` to `toPlat` is physically achievable.
     */
    static canSafelyJumpGap(config, fromPlat, toPlat) {
        const v0 = Math.abs(config.jumpVelocity);
        const g = config.gravity;
        const maxJumpHeight = (v0 * v0) / (2 * g);
        const verticalDelta = fromPlat.y - toPlat.y; // positive if jumping up

        if (verticalDelta > maxJumpHeight * 0.92) {
            return false;
        }

        // Solve time to reach target height on descending arc
        const tApex = v0 / g;
        const apexY = maxJumpHeight;
        const fallDist = Math.max(0, apexY - verticalDelta);
        const tFall = Math.sqrt((2 * fallDist) / (g * (config.fallGravityMultiplier || 1)));
        const totalAirTime = tApex + tFall;
        const maxHorizontalReach = config.maxSpeed * totalAirTime * 0.9;

        const gapX = Math.max(0, Math.max(toPlat.x - (fromPlat.x + fromPlat.w), fromPlat.x - (toPlat.x + toPlat.w)));
        return gapX <= maxHorizontalReach;
    }
}

window.CollisionSystem = CollisionSystem;
