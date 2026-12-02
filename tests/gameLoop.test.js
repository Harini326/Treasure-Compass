import { describe, expect, it, vi } from 'vitest';
import { GameLoop } from '../src/core/GameLoop.js';

describe('Phase 2: GameLoop', () => {
  it('advances fixed simulation steps accurately across 60Hz frames', () => {
    const updates = [];
    const renders = [];
    const step = 1 / 60;

    const loop = new GameLoop({
      fixedStep: step,
      onUpdate: (dt) => updates.push(dt),
      onRender: (alpha, metrics) => renders.push({ alpha, metrics }),
      requestFrame: () => 1,
      cancelFrame: () => {},
    });

    // First frame establishes baseline timestamp
    const first = loop.step(1000);
    expect(first.steps).toBe(0);
    expect(updates).toHaveLength(0);
    expect(renders).toHaveLength(1);

    // 16.7ms later -> 1 fixed simulation step
    const second = loop.step(1017);
    expect(second.steps).toBe(1);
    expect(updates).toHaveLength(1);
    expect(updates[0]).toBeCloseTo(step, 6);

    // 33.4ms later -> 2 fixed simulation steps
    const third = loop.step(1050.4);
    expect(third.steps).toBe(2);
    expect(updates).toHaveLength(3);
  });

  it('clamps huge frame deltas (e.g. tab switch) and caps steps per frame', () => {
    const onUpdate = vi.fn();
    const onRender = vi.fn();

    const loop = new GameLoop({
      fixedStep: 1 / 60,
      maxDelta: 0.1,
      maxStepsPerFrame: 5,
      onUpdate,
      onRender,
      requestFrame: () => 1,
      cancelFrame: () => {},
    });

    loop.step(0);
    // Simulate a 5-second pause; maxDelta (0.1s) / (1/60) = 6, capped at 5 steps
    const result = loop.step(5000);

    expect(result.deltaSeconds).toBe(0.1);
    expect(result.steps).toBe(5);
    expect(onUpdate).toHaveBeenCalledTimes(5);
  });

  it('manages start/stop lifecycle cleanly without duplicate rAF registrations', () => {
    const requestFrame = vi.fn(() => 42);
    const cancelFrame = vi.fn();

    const loop = new GameLoop({
      onUpdate: () => {},
      onRender: () => {},
      requestFrame,
      cancelFrame,
    });

    expect(loop.isRunning()).toBe(false);
    loop.start();
    loop.start(); // duplicate start should be ignored
    expect(loop.isRunning()).toBe(true);
    expect(requestFrame).toHaveBeenCalledTimes(1);

    loop.stop();
    expect(loop.isRunning()).toBe(false);
    expect(cancelFrame).toHaveBeenCalledWith(42);
  });
});
