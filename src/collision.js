/**
 * Collision Management System
 * Handles AABB overlap checks and axis-separated solid resolution.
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

    static resolveHorizontal(entity, solids) {
        for (const solid of solids) {
            if (!solid.solid) continue;
            if (!CollisionSystem.intersects(entity, solid)) continue;

            if (entity.vx > 0) {
                entity.x = solid.x - entity.w;
                entity.vx = 0;
            } else if (entity.vx < 0) {
                entity.x = solid.x + solid.w;
                entity.vx = 0;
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
                if (entity.vy >= 0 && prevBottom <= solid.y + 6) {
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
                entity.y = solid.y + solid.h;
                entity.vy = 0;
            }
        }
    }

    static clampToBounds(entity, width, height) {
        if (entity.x < 0) {
            entity.x = 0;
            entity.vx = 0;
        } else if (entity.x + entity.w > width) {
            entity.x = width - entity.w;
            entity.vx = 0;
        }

        if (entity.y < 0) {
            entity.y = 0;
            entity.vy = 0;
        }
        return entity.y > height + 40;
    }
}

window.CollisionSystem = CollisionSystem;
