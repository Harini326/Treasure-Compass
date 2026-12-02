import { describe, expect, it } from 'vitest';
import { ASPECT_RATIO, CANVAS_HEIGHT, CANVAS_WIDTH } from '../src/config/constants.js';
import { computeScaledViewport } from '../src/core/CanvasScaler.js';

describe('Phase 2: CanvasScaler', () => {
  it('preserves 16:9 aspect ratio inside a wider (ultrawide) container', () => {
    const vp = computeScaledViewport({
      containerWidth: 1600,
      containerHeight: 540,
      devicePixelRatio: 1,
    });

    expect(vp.displayWidth).toBe(960);
    expect(vp.displayHeight).toBe(540);
    expect(vp.displayWidth / vp.displayHeight).toBeCloseTo(ASPECT_RATIO, 3);
  });

  it('preserves 16:9 aspect ratio inside a taller (portrait) container', () => {
    const vp = computeScaledViewport({
      containerWidth: 480,
      containerHeight: 900,
      devicePixelRatio: 1,
    });

    expect(vp.displayWidth).toBe(480);
    expect(vp.displayHeight).toBe(270);
    expect(vp.displayWidth / vp.displayHeight).toBeCloseTo(ASPECT_RATIO, 3);
  });

  it('scales backing pixel buffer by clamped DPR while keeping logical dimensions', () => {
    const vp = computeScaledViewport({
      containerWidth: 1920,
      containerHeight: 1080,
      devicePixelRatio: 3, // should clamp to maxDpr = 2
    });

    expect(vp.dpr).toBe(2);
    expect(vp.bufferWidth).toBe(CANVAS_WIDTH * 2);
    expect(vp.bufferHeight).toBe(CANVAS_HEIGHT * 2);
  });

  it('clamps non-positive container sizes safely to at least 1px', () => {
    const vp = computeScaledViewport({
      containerWidth: 0,
      containerHeight: -50,
    });

    expect(vp.displayWidth).toBeGreaterThanOrEqual(1);
    expect(vp.displayHeight).toBeGreaterThanOrEqual(1);
  });
});
