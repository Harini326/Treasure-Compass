/**
 * Ancient locked ruin gate that blocks passage until unlocked with a Key.
 */
export class Gate {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {number} options.x - Center X in world pixels.
   * @param {number} options.y - Center Y in world pixels.
   * @param {number} [options.size]
   */
  constructor({ id, x, y, size = 48 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.size = size;
    this.locked = true;
    this.unlockRadius = 52;
  }

  /**
   * Returns top-left AABB rectangle while locked, or null once opened.
   * @returns {{ x: number, y: number, width: number, height: number } | null}
   */
  getSolidRect() {
    if (!this.locked) return null;
    return {
      x: this.x - this.size / 2,
      y: this.y - this.size / 2,
      width: this.size,
      height: this.size,
    };
  }

  /**
   * Attempts to unlock the gate if the player is nearby and holds at least 1 key.
   * @param {{ x: number, y: number, keys: number }} player
   * @returns {boolean} True if unlocked on this call.
   */
  tryUnlock(player) {
    if (!this.locked || player.keys <= 0) {
      return false;
    }
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    if (dist <= this.unlockRadius) {
      player.keys -= 1;
      this.locked = false;
      return true;
    }
    return false;
  }

  /**
   * Renders the iron-and-gold locked gate or opened archway.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const half = this.size / 2;
    ctx.save();
    ctx.translate(this.x, this.y);

    if (!this.locked) {
      ctx.fillStyle = 'rgba(249, 199, 79, 0.16)';
      ctx.fillRect(-half + 4, -half + 4, this.size - 8, this.size - 8);
      ctx.strokeStyle = 'rgba(249, 199, 79, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-half + 4, -half + 4, this.size - 8, this.size - 8);
      ctx.restore();
      return;
    }

    ctx.fillStyle = '#3b332b';
    ctx.fillRect(-half + 2, -half + 2, this.size - 4, this.size - 4);

    // Iron bars
    ctx.strokeStyle = '#9aa5b1';
    ctx.lineWidth = 4;
    for (let bx = -14; bx <= 14; bx += 14) {
      ctx.beginPath();
      ctx.moveTo(bx, -half + 4);
      ctx.lineTo(bx, half - 4);
      ctx.stroke();
    }

    // Golden padlock emblem
    ctx.fillStyle = '#f9c74f';
    ctx.beginPath();
    ctx.roundRect(-8, -5, 16, 13, 3);
    ctx.fill();
    ctx.strokeStyle = '#f9c74f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -6, 5, Math.PI, 0);
    ctx.stroke();

    ctx.restore();
  }
}
