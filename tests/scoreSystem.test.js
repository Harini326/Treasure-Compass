import { describe, expect, it } from 'vitest';
import { Collectible, COLLECTIBLE_TYPES } from '../src/entities/Collectible.js';
import { ScoreSystem } from '../src/systems/ScoreSystem.js';

describe('Phase 9: Collectibles & ScoreSystem', () => {
  it('pulls collectibles within magnet radius and collects within pickup radius', () => {
    const coin = new Collectible({ id: 'c1', type: COLLECTIBLE_TYPES.COIN, x: 150, y: 100 });

    // 50px away -> within magnetRadius (64), moves closer
    const pickedEarly = coin.update(0.2, 100, 100);
    expect(pickedEarly).toBe(false);
    expect(coin.x).toBeLessThan(150);

    // Move inside pickupRadius (24)
    const pickedNow = coin.update(0.1, coin.x + 5, coin.y);
    expect(pickedNow).toBe(true);
    expect(coin.collected).toBe(true);
  });

  it('builds combo streaks, resets after window, and persists high score', () => {
    const memory = new Map();
    const mockStorage = {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
    };

    const scoring = new ScoreSystem({ storage: mockStorage, comboWindow: 2.0, maxCombo: 4 });
    expect(scoring.addPoints(50, 10, 10)).toBe(50); // combo starts at 1, bumps to 2 for next
    expect(scoring.addPoints(50, 10, 10)).toBe(100); // combo 2 -> 100, bumps to 3
    expect(scoring.score).toBe(150);
    expect(scoring.highScore).toBe(150);
    expect(scoring.floatingPopups).toHaveLength(2);

    // Expire combo window
    scoring.update(2.5);
    expect(scoring.combo).toBe(1);
    expect(scoring.floatingPopups).toHaveLength(0);

    // New ScoreSystem loads persisted highScore
    const scoring2 = new ScoreSystem({ storage: mockStorage });
    expect(scoring2.highScore).toBe(150);
  });
});
