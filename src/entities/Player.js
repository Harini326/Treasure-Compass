import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PLAYER_ACCELERATION,
  PLAYER_FRICTION,
  PLAYER_SIZE,
  PLAYER_SPEED,
} from '../config/constants.js';
import { AnimationController } from '../graphics/AnimationController.js';
import { drawExplorerSprite } from '../graphics/SpritePainter.js';
import { clampEntityToBounds, moveAndResolve } from '../world/CollisionSystem.js';

/**
 * Represents the playable explorer character in Treasure Compass.
 * Uses smooth acceleration/deceleration, terrain speed modifiers,
 * axis-separated tilemap collision resolution, and procedural 2D rendering.
 */
export class Player {
  /**
   * @param {Object} [options]
   * @param {number} [options.x] - Starting center X in world pixels.
   * @param {number} [options.y] - Starting center Y in world pixels.
   * @param {number} [options.size] - Bounding square width & height.
   * @param {number} [options.speed] - Maximum movement speed in px/sec.
   * @param {number} [options.acceleration] - Acceleration in px/sec^2.
   * @param {number} [options.friction] - Deceleration in px/sec^2 when idle.
   */
  constructor({
    x = CANVAS_WIDTH / 2,
    y = CANVAS_HEIGHT / 2,
    size = PLAYER_SIZE,
    speed = PLAYER_SPEED,
    acceleration = PLAYER_ACCELERATION,
    friction = PLAYER_FRICTION,
  } = {}) {
    this.x = x;
    this.y = y;
    this.width = size;
    this.height = size;
    this.speed = speed;
    this.acceleration = acceleration;
    this.friction = friction;

    this.vx = 0;
    this.vy = 0;
    this.facingX = 0;
    this.facingY = 1;
    this.facingAngle = Math.PI / 2;
    this.walkCycle = 0;
    this.isMoving = false;
    this.isDigging = false;
    this.terrainSpeedMultiplier = 1.0;

    this.anim = new AnimationController(
      {
        idle: { frames: 4, frameDuration: 0.25, loop: true },
        walk: { frames: 4, frameDuration: 0.11, loop: true },
        dig: { frames: 4, frameDuration: 0.1, loop: true },
        dash: { frames: 2, frameDuration: 0.08, loop: true },
        hurt: { frames: 2, frameDuration: 0.1, loop: false },
      },
      'idle'
    );
  }

  /**
   * Resets position, velocity, and facing state.
   * @param {number} x
   * @param {number} y
   */
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facingX = 0;
    this.facingY = 1;
    this.facingAngle = Math.PI / 2;
    this.walkCycle = 0;
    this.isMoving = false;
    this.isDigging = false;
    this.terrainSpeedMultiplier = 1.0;

    this.anim = new AnimationController(
      {
        idle: { frames: 4, frameDuration: 0.25, loop: true },
        walk: { frames: 4, frameDuration: 0.11, loop: true },
        dig: { frames: 4, frameDuration: 0.1, loop: true },
        dash: { frames: 2, frameDuration: 0.08, loop: true },
        hurt: { frames: 2, frameDuration: 0.1, loop: false },
      },
      'idle'
    );
  }

  /**
   * Advances player velocity and position for `dt` seconds using normalized
   * input direction `{ x, y }`, clamping to `bounds` and resolving collisions
   * against any solid tiles in `tileMap`.
   *
   * @param {number} dt - Fixed timestep in seconds.
   * @param {{ x: number, y: number }} [moveInput] - Normalized movement vector.
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} [bounds]
   * @param {import('../world/TileMap.js').TileMap | null} [tileMap]
   * @returns {{ collidedX: boolean, collidedY: boolean }}
   */
  update(
    dt,
    moveInput = { x: 0, y: 0 },
    bounds = { minX: 0, minY: 0, maxX: CANVAS_WIDTH, maxY: CANVAS_HEIGHT },
    tileMap = null,
    isDigging = false
  ) {
    this.isDigging = isDigging;
    this.terrainSpeedMultiplier = tileMap
      ? tileMap.getSpeedMultiplierAt(this.x, this.y)
      : 1.0;

    const effectiveMaxSpeed =
      this.speed * this.terrainSpeedMultiplier * (isDigging ? 0.25 : 1);
    const inputLength = Math.hypot(moveInput.x, moveInput.y);
    const hasInput = inputLength > 0.001;

    if (hasInput) {
      const dirX = moveInput.x / inputLength;
      const dirY = moveInput.y / inputLength;
      const targetVx = dirX * effectiveMaxSpeed;
      const targetVy = dirY * effectiveMaxSpeed;

      this.vx = moveToward(this.vx, targetVx, this.acceleration * dt);
      this.vy = moveToward(this.vy, targetVy, this.acceleration * dt);

      const currentSpeed = Math.hypot(this.vx, this.vy);
      if (currentSpeed > effectiveMaxSpeed) {
        const scale = effectiveMaxSpeed / currentSpeed;
        this.vx *= scale;
        this.vy *= scale;
      }

      this.facingX = dirX;
      this.facingY = dirY;
      this.facingAngle = Math.atan2(dirY, dirX);
    } else {
      const currentSpeed = Math.hypot(this.vx, this.vy);
      if (currentSpeed > 0) {
        const nextSpeed = Math.max(0, currentSpeed - this.friction * dt);
        const ratio = nextSpeed / currentSpeed;
        this.vx *= ratio;
        this.vy *= ratio;
      }
    }

    const collision = moveAndResolve(
      this,
      this.vx * dt,
      this.vy * dt,
      tileMap,
      bounds
    );

    const activeSpeed = Math.hypot(this.vx, this.vy);
    this.isMoving = activeSpeed > 4;
    if (this.isDigging) {
      this.anim.play('dig');
    } else if (this.isMoving) {
      this.walkCycle += dt * 10 * (activeSpeed / Math.max(1, this.speed));
      this.anim.play('walk');
    } else {
      this.walkCycle = 0;
      this.anim.play('idle');
    }
    this.anim.update(dt);

    return collision;
  }

  /**
   * Constrains the player's bounding box inside `bounds`.
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} bounds
   */
  clampToBounds(bounds) {
    clampEntityToBounds(this, bounds);
  }

  /**
   * Renders the animated explorer sprite onto the 2D canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    drawExplorerSprite(ctx, this, this.anim.getCyclePhase(), this.anim.currentState);
  }
}

/**
 * Moves `current` toward `target` by at most `maxDelta`.
 * @param {number} current
 * @param {number} target
 * @param {number} maxDelta
 * @returns {number}
 */
function moveToward(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}
