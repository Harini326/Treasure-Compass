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

function createExplorerAnim() {
  return new AnimationController(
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
 * Playable explorer character with smooth movement, terrain modifiers,
 * stamina-gated dodge dash, health hearts, knockback, and i-frames.
 */
export class Player {
  /**
   * @param {Object} [options]
   * @param {number} [options.x]
   * @param {number} [options.y]
   * @param {number} [options.size]
   * @param {number} [options.speed]
   * @param {number} [options.acceleration]
   * @param {number} [options.friction]
   * @param {number} [options.maxHp]
   * @param {number} [options.maxStamina]
   */
  constructor({
    x = CANVAS_WIDTH / 2,
    y = CANVAS_HEIGHT / 2,
    size = PLAYER_SIZE,
    speed = PLAYER_SPEED,
    acceleration = PLAYER_ACCELERATION,
    friction = PLAYER_FRICTION,
    maxHp = 5,
    maxStamina = 100,
  } = {}) {
    this.x = x;
    this.y = y;
    this.width = size;
    this.height = size;
    this.speed = speed;
    this.acceleration = acceleration;
    this.friction = friction;
    this.maxHp = maxHp;
    this.maxStamina = maxStamina;

    this.dashSpeed = 520;
    this.dashDuration = 0.16;
    this.dashCost = 35;
    this.dashCooldownDuration = 0.4;
    this.staminaRegenRate = 28;
    this.iFrameDuration = 1.05;

    this.reset(x, y);
  }

  /**
   * Resets position, velocity, health, stamina, keys, and timers.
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

    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.keys = 0;
    this.iFrameTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hurtTimer = 0;
    this.anim = createExplorerAnim();
  }

  /**
   * Returns true if the player has remaining health.
   * @returns {boolean}
   */
  isAlive() {
    return this.hp > 0;
  }

  /**
   * Returns true while immune to damage (post-hit i-frames or active dash).
   * @returns {boolean}
   */
  isInvulnerable() {
    return this.iFrameTimer > 0 || this.dashTimer > 0;
  }

  /**
   * Triggers a quick stamina-powered dodge dash in the movement or facing direction.
   * @param {{ x: number, y: number }} [moveInput]
   * @returns {boolean}
   */
  tryDash(moveInput = { x: 0, y: 0 }) {
    if (this.dashTimer > 0 || this.dashCooldown > 0 || this.stamina < this.dashCost) {
      return false;
    }

    const inputLen = Math.hypot(moveInput.x, moveInput.y);
    const dirX = inputLen > 0.01 ? moveInput.x / inputLen : this.facingX;
    const dirY = inputLen > 0.01 ? moveInput.y / inputLen : this.facingY;

    this.stamina = Math.max(0, this.stamina - this.dashCost);
    this.dashTimer = this.dashDuration;
    this.dashCooldown = this.dashCooldownDuration;
    this.vx = dirX * this.dashSpeed;
    this.vy = dirY * this.dashSpeed;
    this.facingX = dirX;
    this.facingY = dirY;
    this.facingAngle = Math.atan2(dirY, dirX);
    this.anim.play('dash', true);
    return true;
  }

  /**
   * Applies damage and knockback unless the player is currently invulnerable.
   * @param {number} [amount]
   * @param {number} [knockbackX]
   * @param {number} [knockbackY]
   * @returns {boolean} True if damage was applied.
   */
  takeDamage(amount = 1, knockbackX = 0, knockbackY = 0) {
    if (!this.isAlive() || this.isInvulnerable() || amount <= 0) {
      return false;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.iFrameTimer = this.iFrameDuration;
    this.hurtTimer = 0.22;
    this.vx = knockbackX;
    this.vy = knockbackY;
    this.anim.play('hurt', true);
    return true;
  }

  /**
   * Restores health up to `maxHp`.
   * @param {number} [amount]
   * @returns {number} Actual HP restored.
   */
  heal(amount = 1) {
    if (!this.isAlive() || amount <= 0) return 0;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    return this.hp - before;
  }

  /**
   * Advances player simulation for `dt` seconds.
   *
   * @param {number} dt
   * @param {{ x: number, y: number }} [moveInput]
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} [bounds]
   * @param {import('../world/TileMap.js').TileMap | null} [tileMap]
   * @param {boolean} [isDigging]
   * @returns {{ collidedX: boolean, collidedY: boolean }}
   */
  update(
    dt,
    moveInput = { x: 0, y: 0 },
    bounds = { minX: 0, minY: 0, maxX: CANVAS_WIDTH, maxY: CANVAS_HEIGHT },
    tileMap = null,
    isDigging = false,
    extraSolids = []
  ) {
    this.isDigging = isDigging && this.dashTimer <= 0;

    if (this.iFrameTimer > 0) this.iFrameTimer = Math.max(0, this.iFrameTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegenRate * dt);
    }

    this.terrainSpeedMultiplier = tileMap
      ? tileMap.getSpeedMultiplierAt(this.x, this.y)
      : 1.0;

    if (this.dashTimer <= 0 && this.hurtTimer <= 0) {
      const effectiveMaxSpeed =
        this.speed * this.terrainSpeedMultiplier * (this.isDigging ? 0.25 : 1);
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
    }

    const collision = moveAndResolve(
      this,
      this.vx * dt,
      this.vy * dt,
      tileMap,
      bounds,
      extraSolids
    );

    const activeSpeed = Math.hypot(this.vx, this.vy);
    this.isMoving = activeSpeed > 4;

    if (this.hurtTimer > 0) {
      this.anim.play('hurt');
    } else if (this.dashTimer > 0) {
      this.anim.play('dash');
    } else if (this.isDigging) {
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
   * Renders the explorer sprite with i-frame blink feedback.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.iFrameTimer > 0 && Math.floor(this.iFrameTimer * 14) % 2 === 1) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      drawExplorerSprite(ctx, this, this.anim.getCyclePhase(), this.anim.currentState);
      ctx.restore();
      return;
    }
    drawExplorerSprite(ctx, this, this.anim.getCyclePhase(), this.anim.currentState);
  }
}

function moveToward(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}
