/**
 * Buried treasure chest entity with proximity discovery, hold-to-dig progress,
 * and procedural 2D ground clues / open-chest rendering.
 */

export const CHEST_STATES = Object.freeze({
  BURIED: 'BURIED',
  DIGGING: 'DIGGING',
  OPENED: 'OPENED',
});

export class TreasureChest {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {number} options.x - World center X.
   * @param {number} options.y - World center Y.
   * @param {string} [options.name]
   * @param {number} [options.value]
   * @param {number} [options.digDuration] - Seconds required to unearth.
   * @param {number} [options.interactRadius]
   */
  constructor({
    id,
    x,
    y,
    name = 'Sunken Chest',
    value = 250,
    digDuration = 0.85,
    interactRadius = 56,
  }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.name = name;
    this.value = value;
    this.digDuration = digDuration;
    this.interactRadius = interactRadius;

    this.state = CHEST_STATES.BURIED;
    this.digProgress = 0;
    this.openAnim = 0;
  }

  /**
   * Returns true if the chest has already been unearthed and opened.
   * @returns {boolean}
   */
  isOpened() {
    return this.state === CHEST_STATES.OPENED;
  }

  /**
   * Checks whether `(px, py)` is within digging interaction range.
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  isInRange(px, py) {
    return Math.hypot(px - this.x, py - this.y) <= this.interactRadius;
  }

  /**
   * Updates dig progress and open lid animation.
   *
   * @param {number} dt
   * @param {boolean} isPlayerNearby
   * @param {boolean} isDiggingHeld
   * @returns {boolean} True on the exact frame the chest transitions to OPENED.
   */
  update(dt, isPlayerNearby, isDiggingHeld) {
    if (this.state === CHEST_STATES.OPENED) {
      this.openAnim = Math.min(1, this.openAnim + dt * 3.5);
      return false;
    }

    if (isPlayerNearby && isDiggingHeld) {
      this.state = CHEST_STATES.DIGGING;
      this.digProgress = Math.min(1, this.digProgress + dt / this.digDuration);
      if (this.digProgress >= 1) {
        this.state = CHEST_STATES.OPENED;
        this.openAnim = 0.05;
        return true;
      }
      return false;
    }

    // Gently settle disturbed sand if player stops digging early
    if (this.digProgress > 0) {
      this.digProgress = Math.max(0, this.digProgress - dt * 0.45);
    }
    this.state = CHEST_STATES.BURIED;
    return false;
  }

  /**
   * Renders the buried X clue, dig progress ring, or opened treasure chest.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   * @param {boolean} isNearby
   */
  render(ctx, time, isNearby) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.state !== CHEST_STATES.OPENED) {
      const shimmer = 0.45 + 0.35 * Math.sin(time * 4 + this.x * 0.05);

      // Soft sandy mound & subtle X mark
      ctx.fillStyle = 'rgba(139, 90, 43, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isNearby
        ? `rgba(255, 215, 102, ${(0.7 + shimmer * 0.3).toFixed(2)})`
        : `rgba(176, 102, 54, ${(0.55 + shimmer * 0.35).toFixed(2)})`;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -7);
      ctx.lineTo(9, 7);
      ctx.moveTo(9, -7);
      ctx.lineTo(-9, 7);
      ctx.stroke();

      // Golden glint spark
      if (shimmer > 0.68 || isNearby) {
        ctx.fillStyle = 'rgba(255, 232, 140, 0.9)';
        ctx.beginPath();
        ctx.arc(10, -10, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dig progress ring or prompt
      if (this.digProgress > 0) {
        ctx.strokeStyle = 'rgba(13, 27, 42, 0.65)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          24,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * this.digProgress
        );
        ctx.stroke();
      } else if (isNearby) {
        ctx.fillStyle = 'rgba(13, 27, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(-48, -36, 96, 20, 6);
        ctx.fill();
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.fillText('Hold E / Space', 0, -22);
      }

      ctx.restore();
      return;
    }

    // Opened treasure chest with golden glow
    const glowScale = 0.85 + 0.15 * Math.sin(time * 3);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 24 * glowScale, 0, Math.PI * 2);
    ctx.fill();

    // Chest base
    ctx.fillStyle = '#7c4d25';
    ctx.strokeStyle = '#3e2310';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -2, 28, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Gold pile inside
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(0, -2, 11, 5, 0, Math.PI, 0);
    ctx.fill();

    // Open lid tilted up
    const lidLift = this.openAnim * 9;
    ctx.fillStyle = '#9b6230';
    ctx.beginPath();
    ctx.roundRect(-15, -12 - lidLift * 0.4, 30, 10, 4);
    ctx.fill();
    ctx.stroke();

    // Golden clasp
    ctx.fillStyle = '#e2b857';
    ctx.fillRect(-3, 2, 6, 5);

    ctx.restore();
  }
}
