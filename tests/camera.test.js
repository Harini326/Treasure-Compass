import { describe, expect, it } from 'vitest';
import { Camera } from '../src/core/Camera.js';

describe('Phase 5: Camera Follow, Bounds Clamping & Screen Shake', () => {
  it('snaps and clamps within world bounds without showing out-of-bounds void', () => {
    const cam = new Camera({
      viewportWidth: 960,
      viewportHeight: 480,
      worldWidth: 1536,
      worldHeight: 864,
    });

    // Near top-left corner -> clamps to (0, 0)
    cam.snapTo(100, 80);
    expect(cam.x).toBe(0);
    expect(cam.y).toBe(0);

    // Near bottom-right corner -> clamps to (1536 - 960, 864 - 480)
    cam.snapTo(1500, 840);
    expect(cam.x).toBe(576);
    expect(cam.y).toBe(384);
  });

  it('smoothly lerps toward target over time', () => {
    const cam = new Camera({
      viewportWidth: 960,
      viewportHeight: 480,
      worldWidth: 1536,
      worldHeight: 864,
      smoothSpeed: 8,
    });

    cam.snapTo(480, 240);
    expect(cam.x).toBe(0);

    // Move target to center-right; camera approaches smoothly rather than teleporting
    cam.update(1 / 60, 900, 450);
    expect(cam.x).toBeGreaterThan(0);
    expect(cam.x).toBeLessThan(900 - 480);
    expect(cam.y).toBeGreaterThan(0);
  });

  it('centers viewport if world is smaller than viewport', () => {
    const cam = new Camera({
      viewportWidth: 960,
      viewportHeight: 480,
      worldWidth: 640,
      worldHeight: 360,
    });

    cam.snapTo(100, 100);
    expect(cam.x).toBe((640 - 960) / 2);
    expect(cam.y).toBe((360 - 480) / 2);
  });

  it('produces shake offsets when trauma is added and decays back to zero', () => {
    const cam = new Camera({
      viewportWidth: 960,
      viewportHeight: 480,
      worldWidth: 1536,
      worldHeight: 864,
    });

    cam.addShake(0.8);
    cam.update(1 / 60, 700, 400);
    expect(cam.trauma).toBeGreaterThan(0);
    expect(Math.hypot(cam.shakeOffsetX, cam.shakeOffsetY)).toBeGreaterThan(0);

    // After 1 second of decay, trauma reaches 0 and offsets reset
    for (let i = 0; i < 60; i += 1) {
      cam.update(1 / 60, 700, 400);
    }
    expect(cam.trauma).toBe(0);
    expect(cam.shakeOffsetX).toBe(0);
    expect(cam.shakeOffsetY).toBe(0);
  });

  it('converts accurately between world and screen coordinates', () => {
    const cam = new Camera({
      viewportWidth: 960,
      viewportHeight: 480,
      worldWidth: 1536,
      worldHeight: 864,
    });
    cam.snapTo(700, 400); // x = 220, y = 160

    const screen = cam.worldToScreen(500, 300);
    expect(screen).toEqual({ x: 280, y: 140 });
    expect(cam.screenToWorld(screen.x, screen.y)).toEqual({ x: 500, y: 300 });
  });
});
