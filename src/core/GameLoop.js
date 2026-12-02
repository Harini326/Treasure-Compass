import {
  FIXED_TIME_STEP,
  MAX_FRAME_DELTA,
  MAX_STEPS_PER_FRAME,
} from '../config/constants.js';

/**
 * Fixed-timestep game loop built on requestAnimationFrame.
 *
 * Uses an accumulator so physics and movement always advance in consistent
 * fixed slices regardless of monitor refresh rate (60Hz, 120Hz, 144Hz, etc.),
 * while rendering smoothly every display frame.
 */
export class GameLoop {
  /**
   * @param {Object} options
   * @param {(dt: number) => void} options.onUpdate - Fixed-step simulation callback.
   * @param {(alpha: number, metrics: {fps: number, stepCount: number, elapsedTime: number}) => void} options.onRender - Frame render callback.
   * @param {number} [options.fixedStep] - Simulation step size in seconds.
   * @param {number} [options.maxDelta] - Maximum clamped frame delta in seconds.
   * @param {number} [options.maxStepsPerFrame] - Cap on simulation catch-up steps per frame.
   * @param {(cb: FrameRequestCallback) => number} [options.requestFrame] - Injectable rAF for tests.
   * @param {(id: number) => void} [options.cancelFrame] - Injectable cancelAnimationFrame for tests.
   */
  constructor({
    onUpdate,
    onRender,
    fixedStep = FIXED_TIME_STEP,
    maxDelta = MAX_FRAME_DELTA,
    maxStepsPerFrame = MAX_STEPS_PER_FRAME,
    requestFrame = (cb) => globalThis.requestAnimationFrame(cb),
    cancelFrame = (id) => globalThis.cancelAnimationFrame(id),
  }) {
    if (typeof onUpdate !== 'function' || typeof onRender !== 'function') {
      throw new TypeError('GameLoop requires onUpdate and onRender callbacks.');
    }
    if (fixedStep <= 0) {
      throw new RangeError('fixedStep must be positive.');
    }

    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.fixedStep = fixedStep;
    this.maxDelta = maxDelta;
    this.maxStepsPerFrame = maxStepsPerFrame;
    this.requestFrame = requestFrame;
    this.cancelFrame = cancelFrame;

    this.running = false;
    this.rafId = null;
    this.lastTimestamp = null;
    this.accumulator = 0;
    this.elapsedTime = 0;

    // Smoothed FPS tracking over 0.5s windows
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsWindow = 0;
  }

  /**
   * Starts the animation loop. Safe to call if already running (no-op).
   */
  start() {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestamp = null;
    this.accumulator = 0;
    this.rafId = this.requestFrame((ts) => this._tick(ts));
  }

  /**
   * Stops the animation loop and cancels any pending animation frame.
   */
  stop() {
    if (!this.running) {
      return;
    }
    this.running = false;
    if (this.rafId !== null) {
      this.cancelFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTimestamp = null;
  }

  /**
   * Indicates whether the loop is currently active.
   * @returns {boolean}
   */
  isRunning() {
    return this.running;
  }

  /**
   * Processes a single frame at the given high-resolution timestamp (in ms).
   * Public so tests can drive deterministic frame sequences directly.
   *
   * @param {number} timestampMs
   * @returns {{ steps: number, alpha: number, deltaSeconds: number }}
   */
  step(timestampMs) {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestampMs;
      this.onRender(0, {
        fps: this.fps,
        stepCount: 0,
        elapsedTime: this.elapsedTime,
      });
      return { steps: 0, alpha: 0, deltaSeconds: 0 };
    }

    const rawDelta = Math.max(0, (timestampMs - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestampMs;

    // Clamp huge deltas (e.g., browser tab backgrounded) to protect physics
    const deltaSeconds = Math.min(rawDelta, this.maxDelta);
    this.accumulator += deltaSeconds;

    // Update FPS measurement
    this._fpsFrames += 1;
    this._fpsWindow += rawDelta;
    if (this._fpsWindow >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsWindow);
      this._fpsFrames = 0;
      this._fpsWindow = 0;
    }

    let steps = 0;
    while (this.accumulator >= this.fixedStep && steps < this.maxStepsPerFrame) {
      this.onUpdate(this.fixedStep);
      this.accumulator -= this.fixedStep;
      this.elapsedTime += this.fixedStep;
      steps += 1;
    }

    // Discard excess backlog if we hit maxStepsPerFrame (spiral-of-death guard)
    if (steps === this.maxStepsPerFrame && this.accumulator >= this.fixedStep) {
      this.accumulator = 0;
    }

    const alpha = this.accumulator / this.fixedStep;
    this.onRender(alpha, {
      fps: this.fps,
      stepCount: steps,
      elapsedTime: this.elapsedTime,
    });

    return { steps, alpha, deltaSeconds };
  }

  /**
   * Internal requestAnimationFrame callback.
   * @param {number} timestampMs
   */
  _tick(timestampMs) {
    if (!this.running) {
      return;
    }
    this.step(timestampMs);
    if (this.running) {
      this.rafId = this.requestFrame((ts) => this._tick(ts));
    }
  }
}
