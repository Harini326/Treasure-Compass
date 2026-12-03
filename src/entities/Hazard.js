/**
 * Dynamic environmental hazards: timed SpikeTraps with telegraphing warnings
 * and patrolling RollingBoulders / Dart hazards.
 */

export const SPIKE_STATES = Object.freeze({
  SAFE: 'SAFE',
  WARNING: 'WARNING',
  ACTIVE: 'ACTIVE',
});

export class SpikeTrap {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {number} options.x - Center X
   * @param {number} options.y - Center Y
   * @param {number} [options.size]
   * @param {number} [options.cycleDuration] - Full cycle length in seconds
   * @param {number} [options.phaseOffset] - Initial phase offset in seconds
   */
  constructor({
    id,
    x,
    y,
    size = 34,
    cycleDuration = 3.2,
    phaseOffset = 0,
  }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.size = size;
    this.cycleDuration = cycleDuration;
    this.timer = phaseOffset % cycleDuration;
    this.state = SPIKE_STATES.SAFE;
  }

  /**
   * Advances trap cycle state.
   * 0.0..0.55 = SAFE, 0.55..0.75 = WARNING (telegraph), 0.75..1.0 = ACTIVE.
   * @param {number} dt
   */
  update(dt) {
    this.timer = (this.timer + dt) % this.cycleDuration;
    const ratio = this.timer / this.cycleDuration;
    if (ratio < 0.55) {
      this.state = SPIKE_STATES.SAFE;
    } else if (ratio < 0.75) {
      this.state = SPIKE_STATES.WARNING;
    } else {
      this.state = SPIKE_STATES.ACTIVE;
    }
  }

  /**
   * Returns true if the trap is active and overlapping `(px, py, pw, ph)`.
   * @param {number} px
   * @param {number} py
   * @param {number} [pw]
   * @param {number} [ph]
   * @returns {boolean}
   */
  hitsPlayer(px, py, pw = 28, ph = 28) {
    if (this.state !== SPIKE_STATES.ACTIVE) return false;
    return (
      Math.abs(px - this.x) < (this.size + pw) * 0.45 &&
      Math.abs(py - this.y) < (this.size + ph) * 0.45
    );
  }

  /**
   * Renders the stone pressure plate, warning glow, and steel spikes.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Base plate
    ctx.fillStyle = '#3d4450';
    ctx.strokeStyle = this.state === SPIKE_STATES.WARNING ? '#f9c74f' : '#232830';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-17, -17, 34, 34, 4);
    ctx.fill();
    ctx.stroke();

    // 4 spike holes / tips
    const offsets = [
      [-8, -8],
      [8, -8],
      [-8, 8],
      [8, 8],
    ];
    for (const [ox, oy] of offsets) {
      ctx.fillStyle = '#181c22';
      ctx.beginPath();
      ctx.arc(ox, oy, 3.5, 0, Math.PI * 2);
      ctx.fill();

      if (this.state === SPIKE_STATES.WARNING) {
        ctx.fillStyle = '#f9c74f';
        ctx.beginPath();
        ctx.arc(ox, oy, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.state === SPIKE_STATES.ACTIVE) {
        ctx.fillStyle = '#e5e9f0';
        ctx.beginPath();
        ctx.moveTo(ox, oy - 9);
        ctx.lineTo(ox + 4, oy + 2);
        ctx.lineTo(ox - 4, oy + 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

/**
 * Patrolling rolling hazard boulder that bounces cleanly off solid TileMap walls.
 */
export class RollingHazard {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {number} options.x
   * @param {number} options.y
   * @param {number} [options.vx]
   * @param {number} [options.vy]
   * @param {number} [options.radius]
   */
  constructor({ id, x, y, vx = 110, vy = 0, radius = 14 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.spin = 0;
  }

  /**
   * Moves the hazard and bounces off solid tiles.
   * @param {number} dt
   * @param {import('../world/TileMap.js').TileMap | null} tileMap
   */
  update(dt, tileMap = null) {
    const nextX = this.x + this.vx * dt;
    const nextY = this.y + this.vy * dt;

    if (tileMap) {
      const probeX = tileMap.worldToTile(
        nextX + Math.sign(this.vx) * this.radius,
        this.y
      );
      if (tileMap.isSolidTile(probeX.col, probeX.row)) {
        this.vx = -this.vx;
      } else {
        this.x = nextX;
      }

      const probeY = tileMap.worldToTile(
        this.x,
        nextY + Math.sign(this.vy) * this.radius
      );
      if (tileMap.isSolidTile(probeY.col, probeY.row)) {
        this.vy = -this.vy;
      } else {
        this.y = nextY;
      }
    } else {
      this.x = nextX;
      this.y = nextY;
    }

    this.spin += dt * 5;
  }

  /**
   * Checks overlap with the player's position.
   * @param {number} px
   * @param {number} py
   * @param {number} [playerRadius]
   * @returns {boolean}
   */
  hitsPlayer(px, py, playerRadius = 15) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius + playerRadius;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spin);

    ctx.fillStyle = '#6c757d';
    ctx.strokeStyle = '#343a40';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#adb5bd';
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(5, 5);
    ctx.moveTo(4, -7);
    ctx.lineTo(-4, 6);
    ctx.stroke();

    ctx.restore();
  }
}
