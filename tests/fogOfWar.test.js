import { describe, expect, it } from 'vitest';
import { FOG_STATES, FogOfWar } from '../src/world/FogOfWar.js';

describe('Phase 14: FogOfWar Exploration Visibility', () => {
  it('starts unseen, reveals radial tiles as visible, and retains explored memory', () => {
    const fog = new FogOfWar({ cols: 10, rows: 10, tileSize: 48 });
    expect(fog.getExploredRatio()).toBe(0);
    expect(fog.getState(2, 2)).toBe(FOG_STATES.UNSEEN);

    fog.revealAround(2.5 * 48, 2.5 * 48, 1.5);
    expect(fog.getState(2, 2)).toBe(FOG_STATES.VISIBLE);
    expect(fog.getState(8, 8)).toBe(FOG_STATES.UNSEEN);
    expect(fog.getExploredRatio()).toBeGreaterThan(0);

    // Move away -> previous tile downgrades from VISIBLE to EXPLORED
    fog.revealAround(8.5 * 48, 8.5 * 48, 1.5);
    expect(fog.getState(2, 2)).toBe(FOG_STATES.EXPLORED);
    expect(fog.getState(8, 8)).toBe(FOG_STATES.VISIBLE);
  });
});
