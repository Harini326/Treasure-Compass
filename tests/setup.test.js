import { describe, expect, it } from 'vitest';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FIXED_TIME_STEP,
  GAME_TITLE,
  GAME_VERSION,
  TARGET_FPS,
  TILE_SIZE,
} from '../src/config/constants.js';

describe('Phase 1: Project Configuration & Constants', () => {
  it('defines valid game metadata', () => {
    expect(GAME_TITLE).toBe('Treasure Compass');
    expect(GAME_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('uses a standard 16:9 logical canvas resolution aligned to tile multiples', () => {
    expect(CANVAS_WIDTH).toBe(960);
    expect(CANVAS_HEIGHT).toBe(540);
    expect(CANVAS_WIDTH / CANVAS_HEIGHT).toBeCloseTo(16 / 9, 5);
    expect(TILE_SIZE).toBeGreaterThan(0);
    expect(CANVAS_WIDTH % TILE_SIZE).toBe(0);
  });

  it('computes a positive fixed timestep matching target FPS', () => {
    expect(TARGET_FPS).toBe(60);
    expect(FIXED_TIME_STEP).toBeCloseTo(1 / 60, 6);
  });
});
