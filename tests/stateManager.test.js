import { describe, expect, it, vi } from 'vitest';
import { GAME_STATES } from '../src/config/constants.js';
import { StateManager } from '../src/core/StateManager.js';

describe('Phase 2: StateManager', () => {
  it('starts in TITLE and allows valid transitions', () => {
    const sm = new StateManager(GAME_STATES.TITLE);
    expect(sm.currentState).toBe(GAME_STATES.TITLE);

    expect(sm.transition(GAME_STATES.PLAYING)).toBe(true);
    expect(sm.currentState).toBe(GAME_STATES.PLAYING);
    expect(sm.previousState).toBe(GAME_STATES.TITLE);

    expect(sm.transition(GAME_STATES.PAUSED)).toBe(true);
    expect(sm.currentState).toBe(GAME_STATES.PAUSED);
  });

  it('rejects invalid state transitions without mutating state', () => {
    const sm = new StateManager(GAME_STATES.TITLE);

    expect(sm.canTransition(GAME_STATES.VICTORY)).toBe(false);
    expect(sm.transition(GAME_STATES.VICTORY)).toBe(false);
    expect(sm.currentState).toBe(GAME_STATES.TITLE);

    // Self-transition is also a no-op
    expect(sm.transition(GAME_STATES.TITLE)).toBe(false);
  });

  it('invokes lifecycle hooks, tracks stateTime, and notifies subscribers', () => {
    const sm = new StateManager(GAME_STATES.TITLE);
    const events = [];
    const onEnter = vi.fn();
    const onExit = vi.fn();
    const onUpdate = vi.fn();

    sm.register(GAME_STATES.TITLE, { onExit });
    sm.register(GAME_STATES.PLAYING, { onEnter, onUpdate });
    const unsubscribe = sm.subscribe((evt) => events.push(evt));

    sm.transition(GAME_STATES.PLAYING, { level: 1 });
    expect(onExit).toHaveBeenCalledWith(GAME_STATES.PLAYING);
    expect(onEnter).toHaveBeenCalledWith({ level: 1 }, GAME_STATES.TITLE);
    expect(events).toEqual([
      { from: GAME_STATES.TITLE, to: GAME_STATES.PLAYING, payload: { level: 1 } },
    ]);

    sm.update(0.25);
    sm.update(0.25);
    expect(sm.stateTime).toBeCloseTo(0.5, 5);
    expect(onUpdate).toHaveBeenCalledTimes(2);

    unsubscribe();
    sm.transition(GAME_STATES.PAUSED);
    expect(events).toHaveLength(1);
  });
});
