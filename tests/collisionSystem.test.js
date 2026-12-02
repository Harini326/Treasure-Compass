import { describe, expect, it } from 'vitest';
import { Player } from '../src/entities/Player.js';
import { moveAndResolve, rectsOverlap } from '../src/world/CollisionSystem.js';
import { TileMap } from '../src/world/TileMap.js';

describe('Phase 4: CollisionSystem (AABB & Axis-Separated Sliding)', () => {
  it('detects strict AABB overlap without triggering on touching edges', () => {
    const a = { x: 0, y: 0, width: 32, height: 32 };
    const touching = { x: 32, y: 0, width: 32, height: 32 };
    const overlapping = { x: 31, y: 10, width: 32, height: 32 };

    expect(rectsOverlap(a, touching)).toBe(false);
    expect(rectsOverlap(a, overlapping)).toBe(true);
  });

  it('blocks horizontal movement against a solid wall and zeroes vx', () => {
    const map = TileMap.fromAscii(
      [
        '.....',
        '.P.#.',
        '.....',
      ],
      48
    );
    const entity = {
      x: map.spawnPoint.x, // 72
      y: map.spawnPoint.y, // 72
      width: 32,
      height: 32,
      vx: 200,
      vy: 0,
    };

    // Wall at col 3 starts at x = 144; entity right edge must stop at 144 (center = 128)
    const res = moveAndResolve(entity, 100, 0, map, map.bounds);
    expect(res.collidedX).toBe(true);
    expect(res.collidedY).toBe(false);
    expect(entity.x).toBe(144 - 16);
    expect(entity.vx).toBe(0);
  });

  it('allows smooth vertical sliding along a wall when moving diagonally', () => {
    const map = TileMap.fromAscii(
      [
        '..#..',
        '.P#..',
        '..#..',
        '.....',
      ],
      48
    );
    const entity = {
      x: 48 + 32, // right next to wall at x = 96 (center 80 + halfW 16 = 96)
      y: 72,
      width: 32,
      height: 32,
      vx: 150,
      vy: 150,
    };

    const res = moveAndResolve(entity, 10, 12, map, map.bounds);
    expect(res.collidedX).toBe(true);
    expect(res.collidedY).toBe(false);
    expect(entity.x).toBe(80); // blocked at wall face
    expect(entity.y).toBe(84); // slid smoothly downward!
    expect(entity.vx).toBe(0);
    expect(entity.vy).toBe(150);
  });

  it('passes cleanly through a 1-tile corridor without corner snagging', () => {
    const map = TileMap.fromAscii(
      [
        '#####',
        '#P..#',
        '#####',
      ],
      48
    );
    const player = new Player({
      x: map.spawnPoint.x,
      y: map.spawnPoint.y,
      size: 32,
      speed: 220,
    });

    for (let i = 0; i < 45; i += 1) {
      player.update(1 / 60, { x: 1, y: 0 }, map.bounds, map);
    }

    // Should traverse smoothly rightward into col 3 (x = 3.5*48 = 168), stopping at col 4 wall (192 - 16 = 176)
    expect(player.x).toBe(192 - 16);
    expect(player.y).toBe(map.spawnPoint.y);
  });

  it('applies terrain speed modifiers (e.g. slower on MUD tiles)', () => {
    const map = TileMap.fromAscii(
      [
        '.....',
        '.mmm.',
        '.....',
      ],
      48
    );

    const sandPlayer = new Player({ x: 72, y: 24, speed: 200 });
    const mudPlayer = new Player({ x: 72, y: 72, speed: 200 });

    for (let i = 0; i < 30; i += 1) {
      sandPlayer.update(1 / 60, { x: 1, y: 0 }, map.bounds, map);
      mudPlayer.update(1 / 60, { x: 1, y: 0 }, map.bounds, map);
    }

    expect(sandPlayer.x).toBeGreaterThan(mudPlayer.x);
    expect(mudPlayer.terrainSpeedMultiplier).toBeCloseTo(0.65, 5);
  });
});
