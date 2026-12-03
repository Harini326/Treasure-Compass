import { describe, expect, it } from 'vitest';
import { Gate } from '../src/entities/Gate.js';
import { RollingHazard, SPIKE_STATES, SpikeTrap } from '../src/entities/Hazard.js';
import { Player } from '../src/entities/Player.js';
import { moveAndResolve } from '../src/world/CollisionSystem.js';
import { TileMap } from '../src/world/TileMap.js';

describe('Phase 11: Hazards & Locked Gates', () => {
  it('cycles SpikeTrap through SAFE -> WARNING -> ACTIVE and hits overlapping player', () => {
    const trap = new SpikeTrap({ id: 't1', x: 100, y: 100, cycleDuration: 4 });
    expect(trap.state).toBe(SPIKE_STATES.SAFE);
    expect(trap.hitsPlayer(100, 100)).toBe(false);

    trap.update(2.4); // 0.60 -> WARNING
    expect(trap.state).toBe(SPIKE_STATES.WARNING);
    expect(trap.hitsPlayer(100, 100)).toBe(false);

    trap.update(0.8); // 0.80 -> ACTIVE
    expect(trap.state).toBe(SPIKE_STATES.ACTIVE);
    expect(trap.hitsPlayer(100, 100)).toBe(true);
    expect(trap.hitsPlayer(220, 100)).toBe(false);
  });

  it('bounces RollingHazard cleanly off solid TileMap walls', () => {
    const map = TileMap.fromAscii(['#...#'], 48);
    const boulder = new RollingHazard({ id: 'b1', x: 72, y: 24, vx: 200, vy: 0 });

    // Move rightward until wall at col 4 (x = 192)
    for (let i = 0; i < 40; i += 1) {
      boulder.update(1 / 60, map);
    }
    expect(boulder.vx).toBeLessThan(0); // bounced left
  });

  it('blocks movement while locked and unlocks when player carries a key', () => {
    const gate = new Gate({ id: 'g1', x: 120, y: 100, size: 48 });
    const player = new Player({ x: 70, y: 100, size: 32 });

    // Without key, gate blocks player and stays locked
    const solidRect = gate.getSolidRect();
    moveAndResolve(player, 40, 0, null, null, [solidRect]);
    expect(player.x).toBe(gate.x - 24 - 16);
    expect(gate.tryUnlock(player)).toBe(false);
    expect(gate.locked).toBe(true);

    // Give key -> unlocks and clears solid rect
    player.keys = 1;
    expect(gate.tryUnlock(player)).toBe(true);
    expect(gate.locked).toBe(false);
    expect(player.keys).toBe(0);
    expect(gate.getSolidRect()).toBeNull();
  });
});
