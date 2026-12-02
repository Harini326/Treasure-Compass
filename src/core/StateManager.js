import { GAME_STATES } from '../config/constants.js';

/**
 * Allowed finite-state transitions for the game flow.
 * Explicit transition rules prevent invalid UI or gameplay states.
 */
export const VALID_TRANSITIONS = Object.freeze({
  [GAME_STATES.TITLE]: [GAME_STATES.PLAYING],
  [GAME_STATES.PLAYING]: [
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_COMPLETE,
    GAME_STATES.GAME_OVER,
    GAME_STATES.VICTORY,
    GAME_STATES.TITLE,
  ],
  [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.TITLE],
  [GAME_STATES.LEVEL_COMPLETE]: [
    GAME_STATES.PLAYING,
    GAME_STATES.VICTORY,
    GAME_STATES.TITLE,
  ],
  [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.TITLE],
  [GAME_STATES.VICTORY]: [GAME_STATES.PLAYING, GAME_STATES.TITLE],
});

/**
 * Manages active screen state, lifecycle hooks (onEnter/onExit/onUpdate/onRender),
 * transition validation, and state change subscriptions.
 */
export class StateManager {
  /**
   * @param {string} [initialState] - Initial state key from GAME_STATES.
   * @param {Record<string, string[]>} [transitionTable] - Allowed transitions map.
   */
  constructor(
    initialState = GAME_STATES.TITLE,
    transitionTable = VALID_TRANSITIONS
  ) {
    if (!transitionTable[initialState]) {
      throw new Error(`Unknown initial state: "${initialState}"`);
    }

    this.transitionTable = transitionTable;
    this.currentState = initialState;
    this.previousState = null;
    this.stateTime = 0;
    this.payload = null;
    this.handlers = new Map();
    this.listeners = new Set();
  }

  /**
   * Registers lifecycle callbacks for a specific game state.
   *
   * @param {string} state
   * @param {Object} callbacks
   * @param {(payload: any, fromState: string | null) => void} [callbacks.onEnter]
   * @param {(toState: string) => void} [callbacks.onExit]
   * @param {(dt: number, stateTime: number) => void} [callbacks.onUpdate]
   * @param {(ctx: CanvasRenderingContext2D, alpha: number, stateTime: number, meta?: any) => void} [callbacks.onRender]
   */
  register(state, callbacks) {
    if (!this.transitionTable[state]) {
      throw new Error(`Cannot register unknown state: "${state}"`);
    }
    this.handlers.set(state, callbacks);
  }

  /**
   * Checks whether transitioning to `nextState` is valid from the current state.
   *
   * @param {string} nextState
   * @returns {boolean}
   */
  canTransition(nextState) {
    const allowed = this.transitionTable[this.currentState] || [];
    return allowed.includes(nextState);
  }

  /**
   * Transitions to `nextState` if allowed, firing `onExit`, `onEnter`,
   * and any subscribed listeners.
   *
   * @param {string} nextState
   * @param {any} [payload] - Optional context passed to the entering state.
   * @returns {boolean} True if the transition occurred.
   */
  transition(nextState, payload = null) {
    if (nextState === this.currentState || !this.canTransition(nextState)) {
      return false;
    }

    const fromState = this.currentState;
    const prevHandler = this.handlers.get(fromState);
    prevHandler?.onExit?.(nextState);

    this.previousState = fromState;
    this.currentState = nextState;
    this.stateTime = 0;
    this.payload = payload;

    const nextHandler = this.handlers.get(nextState);
    nextHandler?.onEnter?.(payload, fromState);

    for (const listener of this.listeners) {
      listener({ from: fromState, to: nextState, payload });
    }

    return true;
  }

  /**
   * Updates the active state by `dt` seconds.
   * @param {number} dt
   */
  update(dt) {
    this.stateTime += dt;
    const handler = this.handlers.get(this.currentState);
    handler?.onUpdate?.(dt, this.stateTime);
  }

  /**
   * Renders the active state onto a 2D canvas context.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} alpha
   * @param {any} [meta]
   */
  render(ctx, alpha, meta) {
    const handler = this.handlers.get(this.currentState);
    handler?.onRender?.(ctx, alpha, this.stateTime, meta);
  }

  /**
   * Subscribes to state transitions. Returns an unsubscribe function.
   *
   * @param {(event: {from: string, to: string, payload: any}) => void} listener
   * @returns {() => void}
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
