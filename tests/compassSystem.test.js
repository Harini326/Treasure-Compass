import { describe, expect, it } from 'vitest';
import { TreasureChest } from '../src/entities/TreasureChest.js';
import { COMPASS_TIERS, CompassSystem, wrapAngle } from '../src/systems/CompassSystem.js';

describe('Phase 8: CompassSystem Navigation', () => {
  it('wraps angles cleanly into [-PI, PI]', () => {
    expect(wrapAngle(Math.PI * 2)).toBeCloseTo(0, 5);
    expect(wrapAngle(-Math.PI * 1.5)).toBeCloseTo(Math.PI * 0.5, 5);
  });

  it('targets the nearest unopened treasure and settles the spring needle toward it', () => {
    const compass = new CompassSystem({ stiffness: 90, damping: 12, maxRange: 600 });
    const farChest = new TreasureChest({ id: 'far', x: 600, y: 100 });
    const nearChest = new TreasureChest({ id: 'near', x: 300, y: 100 });

    // Player at (100, 100) -> nearChest is due East (angle = +PI/2)
    for (let i = 0; i < 90; i += 1) {
      compass.update(1 / 60, 100, 100, [farChest, nearChest]);
    }

    expect(compass.target).toBe(nearChest);
    expect(compass.distance).toBeCloseTo(200, 3);
    expect(compass.angle).toBeCloseTo(Math.PI / 2, 1);
    expect(compass.temperature).toBe(COMPASS_TIERS.WARM);
  });

  it('transitions temperature tiers from COLD -> WARM -> HOT -> FOUND -> CLEAR', () => {
    const compass = new CompassSystem();
    const chest = new TreasureChest({ id: 'c1', x: 500, y: 0 });

    compass.update(1 / 60, 0, 0, [chest]);
    expect(compass.temperature).toBe(COMPASS_TIERS.COLD);

    compass.update(1 / 60, 200, 0, [chest]);
    expect(compass.temperature).toBe(COMPASS_TIERS.WARM);

    compass.update(1 / 60, 350, 0, [chest]);
    expect(compass.temperature).toBe(COMPASS_TIERS.HOT);

    compass.update(1 / 60, 460, 0, [chest]);
    expect(compass.temperature).toBe(COMPASS_TIERS.FOUND);

    // Open chest -> CLEAR
    chest.update(1, true, true);
    compass.update(1 / 60, 460, 0, [chest]);
    expect(compass.temperature).toBe(COMPASS_TIERS.CLEAR);
  });

  it('dampens magnetic interference while compass boost is active', () => {
    const compass = new CompassSystem();
    const chest = new TreasureChest({ id: 'c1', x: 200, y: 0 });

    compass.update(1 / 60, 0, 0, [chest], 0.8);
    expect(compass.interference).toBeCloseTo(0.8, 4);

    compass.activateBoost(5);
    compass.update(1 / 60, 0, 0, [chest], 0.8);
    expect(compass.interference).toBeCloseTo(0.2, 4);
  });
});
