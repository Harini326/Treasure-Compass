import { describe, expect, it } from 'vitest';
import { CHEST_STATES, TreasureChest } from '../src/entities/TreasureChest.js';
import { TileMap } from '../src/world/TileMap.js';

describe('Phase 7: TreasureChest Exploration & Digging', () => {
  it('extracts X treasure spots from TileMap ASCII layouts onto walkable sand', () => {
    const map = TileMap.fromAscii(['.X.', '.P.', '...'], 48);
    expect(map.treasureSpots).toHaveLength(1);
    expect(map.treasureSpots[0]).toEqual({ col: 1, row: 0, x: 72, y: 24 });
    expect(map.isSolidTile(1, 0)).toBe(false);
  });

  it('detects proximity range accurately', () => {
    const chest = new TreasureChest({ id: 'c1', x: 200, y: 200, interactRadius: 56 });
    expect(chest.isInRange(220, 220)).toBe(true);
    expect(chest.isInRange(300, 200)).toBe(false);
  });

  it('requires holding dig while nearby and opens when progress reaches 1', () => {
    const chest = new TreasureChest({ id: 'c1', x: 100, y: 100, digDuration: 0.5 });

    expect(chest.state).toBe(CHEST_STATES.BURIED);

    // Hold dig for 0.25s -> halfway dug
    let opened = chest.update(0.25, true, true);
    expect(opened).toBe(false);
    expect(chest.state).toBe(CHEST_STATES.DIGGING);
    expect(chest.digProgress).toBeCloseTo(0.5, 4);

    // Release early -> decays slightly
    chest.update(0.2, true, false);
    expect(chest.digProgress).toBeLessThan(0.5);
    expect(chest.state).toBe(CHEST_STATES.BURIED);

    // Hold until complete
    opened = chest.update(0.6, true, true);
    expect(opened).toBe(true);
    expect(chest.isOpened()).toBe(true);
    expect(chest.state).toBe(CHEST_STATES.OPENED);

    // Subsequent updates do not re-trigger opening
    expect(chest.update(0.1, true, true)).toBe(false);
  });
});
