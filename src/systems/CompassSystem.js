/**
 * Signature Treasure Compass navigation system.
 *
 * Tracks the nearest unopened treasure chest, drives a spring-damped compass
 * needle with realistic inertia, computes proximity temperature tiers
 * (COLD -> WARM -> HOT -> FOUND), and supports magnetic interference near
 * cursed zones or enemies.
 */

export const COMPASS_TIERS = Object.freeze({
  CLEAR: 'CLEAR',
  FOUND: 'FOUND',
  HOT: 'HOT',
  WARM: 'WARM',
  COLD: 'COLD',
});

/**
 * Wraps an angle in radians into `[-PI, PI]`.
 * @param {number} angle
 * @returns {number}
 */
export function wrapAngle(angle) {
  let a = (angle + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

export class CompassSystem {
  /**
   * @param {Object} [options]
   * @param {number} [options.stiffness] - Spring constant toward target angle.
   * @param {number} [options.damping] - Angular velocity damping.
   * @param {number} [options.maxRange] - Max range for proximity scaling.
   */
  constructor({ stiffness = 68, damping = 10, maxRange = 700 } = {}) {
    this.stiffness = stiffness;
    this.damping = damping;
    this.maxRange = maxRange;

    this.angle = 0;
    this.angularVelocity = 0;
    this.target = null;
    this.distance = Infinity;
    this.proximity = 0;
    this.temperature = COMPASS_TIERS.CLEAR;
    this.interference = 0;
    this.boostTimer = 0;
    this._wobbleClock = 0;
  }

  /**
   * Temporarily boosts compass stability and clears interference.
   * @param {number} durationSeconds
   */
  activateBoost(durationSeconds = 8) {
    this.boostTimer = Math.max(this.boostTimer, durationSeconds);
  }

  /**
   * Finds the nearest unopened chest to `(px, py)`.
   * @param {number} px
   * @param {number} py
   * @param {Array<{ x: number, y: number, isOpened: () => boolean }>} treasures
   */
  findNearestTreasure(px, py, treasures) {
    let best = null;
    let bestDist = Infinity;

    for (const chest of treasures) {
      if (chest.isOpened()) continue;
      const dist = Math.hypot(chest.x - px, chest.y - py);
      if (dist < bestDist) {
        bestDist = dist;
        best = chest;
      }
    }

    return { chest: best, distance: bestDist };
  }

  /**
   * Updates compass needle physics, proximity heat, and magnetic interference.
   *
   * @param {number} dt
   * @param {number} playerX
   * @param {number} playerY
   * @param {Array<{ x: number, y: number, isOpened: () => boolean }>} treasures
   * @param {number} [interferenceLevel] - Raw interference 0..1 from nearby curses.
   */
  update(dt, playerX, playerY, treasures, interferenceLevel = 0) {
    this._wobbleClock += dt;
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
    }

    const effectiveInterference =
      this.boostTimer > 0
        ? Math.max(0, interferenceLevel * 0.25)
        : Math.min(1, Math.max(0, interferenceLevel));
    this.interference = effectiveInterference;

    const { chest, distance } = this.findNearestTreasure(
      playerX,
      playerY,
      treasures
    );
    this.target = chest;
    this.distance = distance;

    if (!chest) {
      this.proximity = 1;
      this.temperature = COMPASS_TIERS.CLEAR;
      // Gentle idle spin when all treasures are recovered
      this.angle = wrapAngle(this.angle + dt * 0.8);
      this.angularVelocity = 0;
      return;
    }

    this.proximity = Math.max(0, Math.min(1, 1 - distance / this.maxRange));
    if (distance <= 64) {
      this.temperature = COMPASS_TIERS.FOUND;
    } else if (distance <= 190) {
      this.temperature = COMPASS_TIERS.HOT;
    } else if (distance <= 400) {
      this.temperature = COMPASS_TIERS.WARM;
    } else {
      this.temperature = COMPASS_TIERS.COLD;
    }

    // 0 radians points straight UP (North), so add +PI/2 to atan2(dy, dx)
    const rawTargetAngle =
      Math.atan2(chest.y - playerY, chest.x - playerX) + Math.PI / 2;
    const wobble =
      effectiveInterference > 0
        ? Math.sin(this._wobbleClock * 20) * effectiveInterference * 0.55
        : 0;

    const error = wrapAngle(rawTargetAngle + wobble - this.angle);
    const accel = error * this.stiffness - this.angularVelocity * this.damping;
    this.angularVelocity += accel * dt;
    this.angle = wrapAngle(this.angle + this.angularVelocity * dt);
  }

  /**
   * Returns accent color corresponding to the current proximity temperature.
   * @returns {string}
   */
  getTemperatureColor() {
    switch (this.temperature) {
      case COMPASS_TIERS.FOUND:
      case COMPASS_TIERS.CLEAR:
        return '#ffd166';
      case COMPASS_TIERS.HOT:
        return '#ef476f';
      case COMPASS_TIERS.WARM:
        return '#f78c6b';
      default:
        return '#4cc9f0';
    }
  }
}
