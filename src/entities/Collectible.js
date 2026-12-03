/**
 * Collectible items scattered across Treasure Compass stages:
 * coins, ancient gems, compass shards, healing potions, and ruin keys.
 */

export const COLLECTIBLE_TYPES = Object.freeze({
  COIN: 'COIN',
  GEM: 'GEM',
  SHARD: 'SHARD',
  POTION: 'POTION',
  KEY: 'KEY',
});

export const COLLECTIBLE_DEFS = Object.freeze({
  [COLLECTIBLE_TYPES.COIN]: Object.freeze({ points: 50, color: '#ffd166', label: '+50' }),
  [COLLECTIBLE_TYPES.GEM]: Object.freeze({ points: 150, color: '#4cc9f0', label: '+150' }),
  [COLLECTIBLE_TYPES.SHARD]: Object.freeze({ points: 100, color: '#c77dff', label: 'Compass Boost!' }),
  [COLLECTIBLE_TYPES.POTION]: Object.freeze({ points: 40, color: '#ef476f', label: '+1 HP' }),
  [COLLECTIBLE_TYPES.KEY]: Object.freeze({ points: 120, color: '#f9c74f', label: '+Key' }),
});

export class Collectible {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {string} options.type
   * @param {number} options.x
   * @param {number} options.y
   */
  constructor({ id, type = COLLECTIBLE_TYPES.COIN, x, y }) {
    this.id = id;
    this.type = type;
    this.x = x;
    this.y = y;
    this.collected = false;
    this.pickupRadius = 24;
    this.magnetRadius = 64;
    this.bobOffsetSeed = (x * 0.03 + y * 0.05) % (Math.PI * 2);
  }

  /**
   * Applies gentle magnetic pull toward `(px, py)` and returns `true` when picked up.
   *
   * @param {number} dt
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  update(dt, px, py) {
    if (this.collected) return false;

    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= this.pickupRadius) {
      this.collected = true;
      return true;
    }

    if (dist <= this.magnetRadius && dist > 0.001) {
      const pullSpeed = 160 * (1 - dist / this.magnetRadius) + 50;
      this.x += (dx / dist) * pullSpeed * dt;
      this.y += (dy / dist) * pullSpeed * dt;
    }

    return false;
  }

  /**
   * Renders the collectible item with a subtle hover bob.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   */
  render(ctx, time) {
    if (this.collected) return;

    const bob = Math.sin(time * 4 + this.bobOffsetSeed) * 3;
    const def = COLLECTIBLE_DEFS[this.type] ?? COLLECTIBLE_DEFS[COLLECTIBLE_TYPES.COIN];

    ctx.save();
    ctx.translate(this.x, this.y + bob);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10 - bob * 0.6, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.type === COLLECTIBLE_TYPES.COIN) {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#b5830b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(-1.5, -4, 3, 8);
    } else if (this.type === COLLECTIBLE_TYPES.GEM) {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#1d6f8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.type === COLLECTIBLE_TYPES.SHARD) {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#5a189a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(7, -2);
      ctx.lineTo(4, 10);
      ctx.lineTo(-5, 8);
      ctx.lineTo(-8, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.type === COLLECTIBLE_TYPES.POTION) {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2b857';
      ctx.fillRect(-3, -9, 6, 4);
    } else if (this.type === COLLECTIBLE_TYPES.KEY) {
      ctx.strokeStyle = '#f9c74f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-4, 0, 5, 0, Math.PI * 2);
      ctx.moveTo(1, 0);
      ctx.lineTo(11, 0);
      ctx.moveTo(8, 0);
      ctx.lineTo(8, 4);
      ctx.moveTo(11, 0);
      ctx.lineTo(11, 4);
      ctx.stroke();
    }

    ctx.restore();
  }
}
