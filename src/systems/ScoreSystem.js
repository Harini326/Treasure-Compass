/**
 * Scoring, combo streak multiplier, floating text popups, and high-score persistence.
 */

const HIGH_SCORE_STORAGE_KEY = 'treasure_compass_high_score';

export class ScoreSystem {
  /**
   * @param {Object} [options]
   * @param {Storage | null} [options.storage] - Optional Storage backend (defaults to localStorage if present).
   * @param {number} [options.comboWindow] - Seconds before active combo resets.
   * @param {number} [options.maxCombo] - Maximum streak multiplier.
   */
  constructor({
    storage = typeof globalThis.localStorage !== 'undefined'
      ? globalThis.localStorage
      : null,
    comboWindow = 4.5,
    maxCombo = 4,
  } = {}) {
    this.storage = storage;
    this.comboWindow = comboWindow;
    this.maxCombo = maxCombo;

    this.score = 0;
    this.highScore = this._loadHighScore();
    this.combo = 1;
    this.comboTimer = 0;
    this.floatingPopups = [];
  }

  /**
   * Resets current run score and combo while keeping highScore intact.
   */
  resetRun() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.floatingPopups = [];
  }

  /**
   * Adds base points scaled by the active combo multiplier, bumps the streak,
   * updates high score, and spawns a floating score popup.
   *
   * @param {number} basePoints
   * @param {number} [worldX]
   * @param {number} [worldY]
   * @param {string} [customText]
   * @param {string} [color]
   * @returns {number} Actual points awarded after multiplier.
   */
  addPoints(
    basePoints,
    worldX = null,
    worldY = null,
    customText = null,
    color = '#ffd166'
  ) {
    if (this.comboTimer > 0) {
      this.combo = Math.min(this.maxCombo, this.combo + 1);
    }
    this.comboTimer = this.comboWindow;

    const awarded = Math.round(basePoints * this.combo);
    this.score += awarded;

    if (this.score > this.highScore) {
      this.highScore = this.score;
      this._saveHighScore(this.highScore);
    }

    if (worldX !== null && worldY !== null) {
      const label = customText
        ? `${customText} (+${awarded})`
        : this.combo > 1
          ? `+${awarded} x${this.combo}`
          : `+${awarded}`;
      this.spawnPopup(label, worldX, worldY - 14, color);
    }

    return awarded;
  }

  /**
   * Spawns a floating text notification at `(x, y)`.
   * @param {string} text
   * @param {number} x
   * @param {number} y
   * @param {string} [color]
   */
  spawnPopup(text, x, y, color = '#ffd166') {
    this.floatingPopups.push({
      text,
      x,
      y,
      color,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  /**
   * Updates combo decay and floating popup lifetimes.
   * @param {number} dt
   */
  update(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.combo = 1;
      }
    }

    for (let i = this.floatingPopups.length - 1; i >= 0; i -= 1) {
      const p = this.floatingPopups[i];
      p.life -= dt;
      p.y -= 28 * dt;
      if (p.life <= 0) {
        this.floatingPopups.splice(i, 1);
      }
    }
  }

  /**
   * Renders active floating score/status popups in world coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderPopups(ctx) {
    if (this.floatingPopups.length === 0) return;

    ctx.save();
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';

    for (const p of this.floatingPopups) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#09111e';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }

    ctx.restore();
  }

  _loadHighScore() {
    try {
      const raw = this.storage?.getItem(HIGH_SCORE_STORAGE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  _saveHighScore(value) {
    try {
      this.storage?.setItem(HIGH_SCORE_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage quota or restricted context errors
    }
  }
}
