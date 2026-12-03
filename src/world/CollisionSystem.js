/**
 * Axis-Aligned Bounding Box (AABB) collision detection and resolution system.
 *
 * Uses axis-separated resolution (resolve X first, then Y) against solid
 * TileMap tiles and world boundaries so entities slide smoothly along walls
 * and obstacles without snagging on corners.
 */

/**
 * Converts a center-positioned entity `{ x, y, width, height }` into a
 * top-left AABB rectangle `{ x, y, width, height }`.
 *
 * @param {{ x: number, y: number, width: number, height: number }} entity
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function getEntityRect(entity) {
  return {
    x: entity.x - entity.width / 2,
    y: entity.y - entity.height / 2,
    width: entity.width,
    height: entity.height,
  };
}

/**
 * Checks whether two top-left AABB rectangles intersect (strict overlap).
 * Touching edges without penetration returns `false`.
 *
 * @param {{ x: number, y: number, width: number, height: number }} a
 * @param {{ x: number, y: number, width: number, height: number }} b
 * @returns {boolean}
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Clamps a center-positioned entity inside `{ minX, minY, maxX, maxY }`
 * and zeroes velocity along any blocked edge.
 *
 * @param {{ x: number, y: number, width: number, height: number, vx?: number, vy?: number }} entity
 * @param {{ minX: number, minY: number, maxX: number, maxY: number }} bounds
 * @returns {{ hitX: boolean, hitY: boolean }}
 */
export function clampEntityToBounds(entity, bounds) {
  const halfW = entity.width / 2;
  const halfH = entity.height / 2;
  let hitX = false;
  let hitY = false;

  if (entity.x < bounds.minX + halfW) {
    entity.x = bounds.minX + halfW;
    if (entity.vx !== undefined && entity.vx < 0) entity.vx = 0;
    hitX = true;
  } else if (entity.x > bounds.maxX - halfW) {
    entity.x = bounds.maxX - halfW;
    if (entity.vx !== undefined && entity.vx > 0) entity.vx = 0;
    hitX = true;
  }

  if (entity.y < bounds.minY + halfH) {
    entity.y = bounds.minY + halfH;
    if (entity.vy !== undefined && entity.vy < 0) entity.vy = 0;
    hitY = true;
  } else if (entity.y > bounds.maxY - halfH) {
    entity.y = bounds.maxY - halfH;
    if (entity.vy !== undefined && entity.vy > 0) entity.vy = 0;
    hitY = true;
  }

  return { hitX, hitY };
}

/**
 * Moves a center-positioned entity by `(dx, dy)` and resolves collisions
 * against `tileMap` solid tiles and `bounds` using axis separation.
 *
 * @param {{ x: number, y: number, width: number, height: number, vx?: number, vy?: number }} entity
 * @param {number} dx - Desired horizontal displacement in world pixels.
 * @param {number} dy - Desired vertical displacement in world pixels.
 * @param {import('./TileMap.js').TileMap | null} tileMap
 * @param {{ minX: number, minY: number, maxX: number, maxY: number } | null} [bounds]
 * @returns {{ collidedX: boolean, collidedY: boolean }}
 */
export function moveAndResolve(
  entity,
  dx,
  dy,
  tileMap = null,
  bounds = null,
  extraSolids = []
) {
  let collidedX = false;
  let collidedY = false;
  const halfW = entity.width / 2;
  const halfH = entity.height / 2;

  const getObstacles = () => {
    const solids = tileMap ? tileMap.getSolidRectsInBounds(getEntityRect(entity)) : [];
    return extraSolids.length > 0 ? solids.concat(extraSolids) : solids;
  };

  // 1. Resolve horizontal axis
  if (dx !== 0) {
    entity.x += dx;

    if (bounds) {
      const boundHit = clampEntityToBounds(entity, bounds);
      if (boundHit.hitX) collidedX = true;
    }

    if (tileMap || extraSolids.length > 0) {
      const solids = getObstacles();
      for (const solid of solids) {
        if (!rectsOverlap(getEntityRect(entity), solid)) continue;

        if (dx > 0) {
          entity.x = solid.x - halfW;
        } else {
          entity.x = solid.x + solid.width + halfW;
        }
        if (entity.vx !== undefined) entity.vx = 0;
        collidedX = true;
      }
    }
  }

  // 2. Resolve vertical axis
  if (dy !== 0) {
    entity.y += dy;

    if (bounds) {
      const boundHit = clampEntityToBounds(entity, bounds);
      if (boundHit.hitY) collidedY = true;
    }

    if (tileMap || extraSolids.length > 0) {
      const solids = getObstacles();
      for (const solid of solids) {
        if (!rectsOverlap(getEntityRect(entity), solid)) continue;

        if (dy > 0) {
          entity.y = solid.y - halfH;
        } else {
          entity.y = solid.y + solid.height + halfH;
        }
        if (entity.vy !== undefined) entity.vy = 0;
        collidedY = true;
      }
    }
  }

  // Ensure stationary entities are still kept inside bounds
  if (dx === 0 && dy === 0 && bounds) {
    const boundHit = clampEntityToBounds(entity, bounds);
    collidedX = boundHit.hitX;
    collidedY = boundHit.hitY;
  }

  return { collidedX, collidedY };
}
