/**
 * Frame-and-state animation controller for 2D procedural sprites.
 * Supports looping states (idle, walk) and one-shot action states (dig, attack, hurt, dash).
 */
export class AnimationController {
  /**
   * @param {Record<string, { frames: number, frameDuration: number, loop?: boolean }>} states
   * @param {string} [initialState]
   */
  constructor(states, initialState = 'idle') {
    this.states = states;
    this.currentState = initialState;
    this.frameIndex = 0;
    this.timer = 0;
    this.finished = false;
  }

  /**
   * Switches to `nextState` if different (or if `forceReset` is true).
   * @param {string} nextState
   * @param {boolean} [forceReset]
   */
  play(nextState, forceReset = false) {
    if (!this.states[nextState]) {
      return;
    }
    if (this.currentState === nextState && !forceReset) {
      return;
    }
    this.currentState = nextState;
    this.frameIndex = 0;
    this.timer = 0;
    this.finished = false;
  }

  /**
   * Advances animation playback by `dt` seconds.
   * @param {number} dt
   */
  update(dt) {
    const def = this.states[this.currentState];
    if (!def || def.frames <= 1 || this.finished) {
      return;
    }

    this.timer += dt;
    while (this.timer >= def.frameDuration) {
      this.timer -= def.frameDuration;
      if (this.frameIndex + 1 < def.frames) {
        this.frameIndex += 1;
      } else if (def.loop !== false) {
        this.frameIndex = 0;
      } else {
        this.finished = true;
        this.timer = 0;
        break;
      }
    }
  }

  /**
   * Returns a smooth `0..1` cycle phase useful for procedural sine/cosine motion.
   * @returns {number}
   */
  getCyclePhase() {
    const def = this.states[this.currentState];
    if (!def || def.frames <= 0) {
      return 0;
    }
    const total = def.frames * def.frameDuration;
    if (total <= 0) return 0;
    const elapsed = this.frameIndex * def.frameDuration + this.timer;
    return (elapsed / total) % 1;
  }
}
