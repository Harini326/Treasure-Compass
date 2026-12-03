import { describe, expect, it } from 'vitest';
import { STARTER_ISLAND_LAYOUT } from '../src/levels/starterMap.js';
import { TileMap } from '../src/world/TileMap.js';
import { TILE_TYPES } from '../src/world/tiles.js';

describe('Phase 4: TileMap & Terrain', () => {
  it('parses ASCII layout, resolves spawn point P onto walkable SAND, and exposes bounds', () => {
    const map = TileMap.fromAscii(STARTER_ISLAND_LAYOUT, 48);

    expect(map.cols).toBe(32);
    expect(map.rows).toBe(18);
    expect(map.width).toBe(1536);
    expect(map.height).toBe(864);

    // 'P' in starterMap.js is at col 6, row 4
    expect(map.spawnPoint).toEqual({ x: 6.5 * 48, y: 4.5 * 48 });
    expect(map.getTile(6, 4)).toBe(TILE_TYPES.SAND);
    expect(map.isSolidTile(6, 4)).toBe(false);
  });

  it('treats out-of-bounds coordinates as solid WATER', () => {
    const map = TileMap.fromAscii(['...', '.P.', '...'], 48);

    expect(map.getTile(-1, 0)).toBe(TILE_TYPES.WATER);
    expect(map.getTile(3, 1)).toBe(TILE_TYPES.WATER);
    expect(map.isSolidTile(-1, -1)).toBe(true);
  });

  it('returns terrain speed multipliers accurately for sand, path, and mud', () => {
    const map = TileMap.fromAscii(['.:m'], 48);

    expect(map.getSpeedMultiplierAt(24, 24)).toBe(1.0); // SAND
    expect(map.getSpeedMultiplierAt(72, 24)).toBeCloseTo(1.12, 5); // PATH
    expect(map.getSpeedMultiplierAt(120, 24)).toBeCloseTo(0.65, 5); // MUD
  });

  it('returns overlapping solid obstacle rects for broad-phase collision queries', () => {
    const map = TileMap.fromAscii(
      [
        '.#.',
        '.P.',
        'T.O',
      ],
      48
    );

    const topSolids = map.getSolidRectsInBounds({
      x: 40,
      y: 10,
      width: 30,
      height: 45,
    });
    expect(topSolids).toHaveLength(1);
    expect(topSolids[0]).toMatchObject({ col: 1, row: 0, type: TILE_TYPES.WALL });

    const bottomSolids = map.getSolidRectsInBounds({
      x: 0,
      y: 96,
      width: 144,
      height: 48,
    });
    expect(bottomSolids.map((s) => s.type)).toEqual([
      TILE_TYPES.TREE,
      TILE_TYPES.ROCK,
    ]);
  });
});
