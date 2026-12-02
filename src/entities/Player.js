import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PLAYER_ACCELERATION,
  PLAYER_FRICTION,
  PLAYER_SIZE,
  PLAYER_SPEED,
} from '../config/constants.js';

/**
 * Represents the playable explorer character in Treasure Compass.
 * Uses smooth acceleration/deceleration, capped diagonal speed,
 * boundary clamping, and procedural 2D canvas rendering.
 */
export class Player {
  /**
   * @param {Object} [options]
   * @param {number} [options.x] - Starting center X in logical pixels.
   * @param {number} [options.y] - Starting center Y in logical pixels.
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
  }

  /**
   * Advances player velocity and position for `dt` seconds using normalized
   * input direction `{ x, y }` and clamps within the given bounds.
   *
   * @param {number} dt - Fixed timestep in seconds.
   * @param {{ x: number, y: number }} moveInput - Normalized movement vector.
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} [bounds]
   */
  update(
    dt,
    moveInput = { x: 0, y: 0 },
    bounds = { minX: 0, minY: 0, maxX: CANVAS_WIDTH, maxY: CANVAS_HEIGHT }
  ) {
    const inputLength = Math.hypot(moveInput.x, moveInput.y);
    const hasInput = inputLength > 0.001;

    if (hasInput) {
      const dirX = moveInput.x / inputLength;
      const dirY = moveInput.y / inputLength;
      const targetVx = dirX * this.speed;
      const targetVy = dirY * this.speed;

      this.vx = moveToward(this.vx, targetVx, this.acceleration * dt);
      this.vy = moveToward(this.vy, targetVy, this.acceleration * dt);

      // Ensure combined speed never exceeds max speed during direction changes
      const currentSpeed = Math.hypot(this.vx, this.vy);
      if (currentSpeed > this.speed) {
        const scale = this.speed / currentSpeed;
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

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.clampToBounds(bounds);

    const activeSpeed = Math.hypot(this.vx, this.vy);
    this.isMoving = activeSpeed > 4;
    if (this.isMoving) {
      this.walkCycle += dt * 10 * (activeSpeed / this.speed);
    } else {
      this.walkCycle = 0;
    }
  }

  /**
   * Constrains the player's bounding box inside `bounds` and cancels velocity
   * into any blocked edge so wall sliding remains crisp.
   *
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} bounds
   */
  clampToBounds(bounds) {
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    const leftLimit = bounds.minX + halfW;
    const rightLimit = bounds.maxX - halfW;
    const topLimit = bounds.minY + halfH;
    const bottomLimit = bounds.maxY - halfH;

    if (this.x < leftLimit) {
      this.x = leftLimit;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > rightLimit) {
      this.x = rightLimit;
      if (this.vx > 0) this.vx = 0;
    }

    if (this.y < topLimit) {
      this.y = topLimit;
      if (this.vy < 0) this.vy = 0;
    } else if (this.y > bottomLimit) {
      this.y = bottomLimit;
      if (this.vy > 0) this.vy = 0;
    }
  }

  /**
   * Renders the explorer sprite onto the 2D canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const bobOffset = this.isMoving ? Math.sin(this.walkCycle) * 2.2 : 0;
    const footSwing = this.isMoving ? Math.sin(this.walkCycle) * 4 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(6, 12, 20, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Facing indicator ring/pointer on the ground
    ctx.save();
    ctx.rotate(this.facingAngle);
    ctx.fillStyle = 'rgba(226, 184, 87, 0.85)';
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(14, -4.5);
    ctx.lineTo(14, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Boots (animate alternately while walking)
    ctx.fillStyle = '#4a3222';
    ctx.beginPath();
    ctx.roundRect(-9, 8 + footSwing * 0.4, 7, 6, 2);
    ctx.roundRect(2, 8 - footSwing * 0.4, 7, 6, 2);
    ctx.fill();

    // Explorer cloak / body
    ctx.fillStyle = '#2d7a78';
    ctx.strokeStyle = '#143c3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -6 + bobOffset, 22, 17, 7);
    ctx.fill();
    ctx.stroke();

    // Golden compass strap
    ctx.strokeStyle = '#e2b857';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -4 + bobOffset);
    ctx.lineTo(7, 9 + bobOffset);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(0, -10 + bobOffset, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Explorer hat brim + crown
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -14 + bobOffset, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a66d38';
    ctx.beginPath();
    ctx.arc(0, -16 + bobOffset, 7.5, Math.PI, 0);
    ctx.fill();

    // Eyes subtly shifted toward facing direction
    const eyeShiftX = this.facingX * 2.4;
    const eyeShiftY = this.facingY * 1.4;
    ctx.fillStyle = '#1b263b';
    ctx.beginPath();
    ctx.arc(-2.6 + eyeShiftX, -9.5 + bobOffset + eyeShiftY, 1.3, 0, Math.PI * 2);
    ctx.arc(2.6 + eyeShiftX, -9.5 + bobOffset + eyeShiftY, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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
