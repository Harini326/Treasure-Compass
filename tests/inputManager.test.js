import { describe, expect, it } from 'vitest';
import { InputManager } from '../src/core/InputManager.js';

describe('Phase 3: InputManager', () => {
  it('maps WASD and Arrow keys to cardinal movement vectors', () => {
    const input = new InputManager();

    input.setKey('w', true);
    expect(input.getMovementVector()).toEqual({ x: 0, y: -1 });
    input.clear();

    input.setKey('ArrowDown', true);
    expect(input.getMovementVector()).toEqual({ x: 0, y: 1 });
    input.clear();

    input.setKey('A', true); // uppercase normalization
    expect(input.getMovementVector()).toEqual({ x: -1, y: 0 });
    input.clear();

    input.setKey('ArrowRight', true);
    expect(input.getMovementVector()).toEqual({ x: 1, y: 0 });
  });

  it('normalizes diagonal movement vectors to unit length (1.0)', () => {
    const input = new InputManager();
    input.setKey('w', true);
    input.setKey('d', true);

    const vec = input.getMovementVector();
    const magnitude = Math.hypot(vec.x, vec.y);

    expect(vec.x).toBeCloseTo(Math.SQRT1_2, 5);
    expect(vec.y).toBeCloseTo(-Math.SQRT1_2, 5);
    expect(magnitude).toBeCloseTo(1, 5);
  });

  it('cancels opposing directional keys cleanly', () => {
    const input = new InputManager();
    input.setKey('a', true);
    input.setKey('d', true);
    input.setKey('ArrowUp', true);
    input.setKey('ArrowDown', true);

    expect(input.getMovementVector()).toEqual({ x: 0, y: 0 });
  });

  it('clears all active keys on clear()', () => {
    const input = new InputManager();
    input.setKey('w', true);
    input.setKey('d', true);
    expect(input.isAnyDown('w')).toBe(true);

    input.clear();
    expect(input.isAnyDown('w', 'd')).toBe(false);
    expect(input.getMovementVector()).toEqual({ x: 0, y: 0 });
  });
});
