/**
 * Keyboard input tracker for player movement and action keys.
 *
 * Tracks held keys in a Set so multiple keys (e.g. W + D for diagonal motion)
 * combine cleanly, normalizes diagonal movement vectors to unit length, and
 * clears state on window blur so keys never get stuck.
 */

const PREVENT_DEFAULT_KEYS = new Set([
  'w',
  'a',
  's',
  'd',
  ' ',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
]);

export class InputManager {
  constructor() {
    /** @type {Set<string>} */
    this.pressedKeys = new Set();
    this._target = null;
    this._onKeyDown = null;
    this._onKeyUp = null;
    this._onBlur = null;
  }

  /**
   * Normalizes a KeyboardEvent.key value into a consistent lowercase token.
   * @param {string} key
   * @returns {string}
   */
  static normalizeKey(key) {
    return typeof key === 'string' ? key.toLowerCase() : '';
  }

  /**
   * Sets a key's pressed state programmatically (used by DOM listeners and tests).
   * @param {string} key
   * @param {boolean} isDown
   */
  setKey(key, isDown) {
    const normalized = InputManager.normalizeKey(key);
    if (!normalized) {
      return;
    }
    if (isDown) {
      this.pressedKeys.add(normalized);
    } else {
      this.pressedKeys.delete(normalized);
    }
  }

  /**
   * Checks whether any of the provided key names is currently held down.
   * @param {...string} keys
   * @returns {boolean}
   */
  isAnyDown(...keys) {
    return keys.some((key) =>
      this.pressedKeys.has(InputManager.normalizeKey(key))
    );
  }

  /**
   * Returns a normalized 2D movement vector `{ x, y }` from WASD and Arrow keys.
   * Opposing keys cancel out, and diagonal vectors are normalized to length 1
   * so diagonal movement is never faster than cardinal movement.
   *
   * @returns {{ x: number, y: number }}
   */
  getMovementVector() {
    const left = this.isAnyDown('a', 'arrowleft') ? -1 : 0;
    const right = this.isAnyDown('d', 'arrowright') ? 1 : 0;
    const up = this.isAnyDown('w', 'arrowup') ? -1 : 0;
    const down = this.isAnyDown('s', 'arrowdown') ? 1 : 0;

    let x = left + right;
    let y = up + down;

    if (x !== 0 && y !== 0) {
      const magnitude = Math.hypot(x, y);
      x /= magnitude;
      y /= magnitude;
    }

    return { x, y };
  }

  /**
   * Clears all held keys (for example when pausing or losing window focus).
   */
  clear() {
    this.pressedKeys.clear();
  }

  /**
   * Attaches keyboard and blur event listeners to a browser target (e.g. `window`).
   * @param {EventTarget} [target]
   */
  attach(target = globalThis.window) {
    if (!target || typeof target.addEventListener !== 'function') {
      return;
    }
    this.destroy();
    this._target = target;

    this._onKeyDown = (event) => {
      const normalized = InputManager.normalizeKey(event.key);
      if (PREVENT_DEFAULT_KEYS.has(normalized) && typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
      this.setKey(normalized, true);
    };

    this._onKeyUp = (event) => {
      this.setKey(event.key, false);
    };

    this._onBlur = () => {
      this.clear();
    };

    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('blur', this._onBlur);
  }

  /**
   * Detaches all listeners and clears pressed keys.
   */
  destroy() {
    if (this._target && typeof this._target.removeEventListener === 'function') {
      this._target.removeEventListener('keydown', this._onKeyDown);
      this._target.removeEventListener('keyup', this._onKeyUp);
      this._target.removeEventListener('blur', this._onBlur);
    }
    this._target = null;
    this._onKeyDown = null;
    this._onKeyUp = null;
    this._onBlur = null;
    this.clear();
  }
}
