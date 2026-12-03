import { describe, expect, it } from 'vitest';
import { ParticleSystem } from '../src/systems/ParticleSystem.js';

describe('Phase 15: Pooled ParticleSystem', () => {
  it('caps active particles at pool capacity without unbounded allocation', () => {
    const ps = new ParticleSystem(20);
    ps.emitBurst(100, 100, 50, { life: 0.5 });

    expect(ps.getActiveCount()).toBe(20);
    expect(ps.pool).toHaveLength(20);
  });

  it('updates positions and expires particles cleanly after lifetime', () => {
    const ps = new ParticleSystem(32);
    ps.emitRing(50, 50, '#ffd166', 40, 0.3);
    ps.emitTreasureBurst(100, 100);

    expect(ps.getActiveCount()).toBeGreaterThan(20);

    for (let i = 0; i < 60; i += 1) {
      ps.update(1 / 30);
    }
    expect(ps.getActiveCount()).toBe(0);
  });
});
