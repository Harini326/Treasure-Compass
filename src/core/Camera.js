/**
 * Smooth 2D viewport camera with exponential lerp following,
 * world-bounds clamping, coordinate transforms, and trauma-based screen shake.
 */
export class Camera {
  /**
   * @param {Object} options
   * @param {number} options.viewportWidth - Visible gameplay viewport width in px.
   * @param {number} options.viewportHeight - Visible gameplay viewport height in px.
   * @param {number} [options.worldWidth] - Total world width in px.
   * @param {number} [options.worldHeight] - Total world height in px.
   * @param {number} [options.smoothSpeed] - Exponential follow smoothing factor.
   */
  constructor({
    viewportWidth,
    viewportHeight,
    worldWidth = viewportWidth,
    worldHeight = viewportHeight,
    smoothSpeed = 8.5,
  }) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.smoothSpeed = smoothSpeed;

    this.x = 0;
    this.y = 0;

    // Screen shake state (trauma in 0..1 decays over time)
    this.trauma = 0;
    this.traumaDecay = 2.4;
    this.maxShakeOffset = 14;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this._shakePhase = 0;
  }

  /**
   * Updates the world dimensions (e.g. when loading a new level) and clamps camera.
   * @param {number} worldWidth
   * @param {number} worldHeight
   */
  setWorldSize(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this._clamp();
  }

  /**
   * Immediately centers the camera on `(targetX, targetY)` without smoothing.
   * @param {number} targetX
   * @param {number} targetY
   */
  snapTo(targetX, targetY) {
    this.x = targetX - this.viewportWidth / 2;
    this.y = targetY - this.viewportHeight / 2;
    this._clamp();
  }

  /**
   * Adds screen-shake trauma (`0..1`, additive and clamped to `1`).
   * @param {number} amount
   */
  addShake(amount) {
    this.trauma = Math.min(1, Math.max(0, this.trauma + amount));
  }

  /**
   * Smoothly follows `(targetX, targetY)` and updates screen shake offsets.
   * @param {number} dt
   * @param {number} targetX
   * @param {number} targetY
   */
  update(dt, targetX, targetY) {
    const desiredX = targetX - this.viewportWidth / 2;
    const desiredY = targetY - this.viewportHeight / 2;

    const factor = 1 - Math.exp(-this.smoothSpeed * dt);
    this.x += (desiredX - this.x) * factor;
    this.y += (desiredY - this.y) * factor;
    this._clamp();

    if (this.trauma > 0) {
      this._shakePhase += dt * 45;
      const intensity = this.trauma * this.trauma * this.maxShakeOffset;
      this.shakeOffsetX = Math.sin(this._shakePhase * 1.13) * intensity;
      this.shakeOffsetY = Math.cos(this._shakePhase * 1.47) * intensity;
      this.trauma = Math.max(0, this.trauma - this.traumaDecay * dt);
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }

  /**
   * Clamps camera origin inside world bounds (centering if world < viewport).
   */
  _clamp() {
    if (this.worldWidth <= this.viewportWidth) {
      this.x = (this.worldWidth - this.viewportWidth) / 2;
    } else {
      this.x = Math.max(0, Math.min(this.x, this.worldWidth - this.viewportWidth));
    }

    if (this.worldHeight <= this.viewportHeight) {
      this.y = (this.worldHeight - this.viewportHeight) / 2;
    } else {
      this.y = Math.max(0, Math.min(this.y, this.worldHeight - this.viewportHeight));
    }
  }

  /**
   * Returns the visible world rectangle (for tile/entity culling).
   * @returns {{ x: number, y: number, width: number, height: number }}
   */
  getViewRect() {
    return {
      x: this.x,
      y: this.y,
      width: this.viewportWidth,
      height: this.viewportHeight,
    };
  }

  /**
   * Returns the pixel-snapped render translation including active shake.
   * @returns {{ x: number, y: number }}
   */
  getRenderOffset() {
    return {
      x: Math.round(-this.x + this.shakeOffsetX),
      y: Math.round(-this.y + this.shakeOffsetY),
    };
  }

  /**
   * Converts world coordinates into viewport-local screen coordinates.
   * @param {number} worldX
   * @param {number} worldY
   * @returns {{ x: number, y: number }}
   */
  worldToScreen(worldX, worldY) {
    return {
      x: worldX - this.x + this.shakeOffsetX,
      y: worldY - this.y + this.shakeOffsetY,
    };
  }

  /**
   * Converts viewport-local screen coordinates into world coordinates.
   * @param {number} screenX
   * @param {number} screenY
   * @returns {{ x: number, y: number }}
   */
  screenToWorld(screenX, screenY) {
    return {
      x: screenX + this.x,
      y: screenY + this.y,
    };
  }
}
