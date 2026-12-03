import { describe, expect, it } from 'vitest';
import { AI_STATES, Enemy, ENEMY_TYPES } from '../src/entities/Enemy.js';
import { TileMap } from '../src/world/TileMap.js';

describe('Phase 12: Enemy AI (Patrol, Alert, Chase & Line of Sight)', () => {
  it('patrols back and forth and reverses on walls', () => {
    const map = TileMap.fromAscii(
      [
        '.......',
        '.#...#.',
        '.......',
      ],
      48
    );
    const scout = new Enemy({ id: 'e1', type: ENEMY_TYPES.SCOUT, x: 168, y: 72 });
    const farPlayer = { x: 800, y: 800, width: 32, height: 32 };

    for (let i = 0; i < 60; i += 1) {
      scout.update(1 / 60, farPlayer, map);
    }
    expect(scout.aiState).toBe(AI_STATES.PATROL);
    expect(scout.x).toBeGreaterThan(96);
    expect(scout.x).toBeLessThan(240);
  });

  it('transitions PATROL -> ALERT -> CHASE when player enters unobstructed sightline', () => {
    const map = TileMap.fromAscii(
      [
        '.......',
        '.......',
        '.......',
      ],
      48
    );
    const stalker = new Enemy({ id: 's1', type: ENEMY_TYPES.STALKER, x: 48, y: 72 });
    const player = { x: 200, y: 72, width: 32, height: 32 };

    stalker.update(1 / 60, player, map);
    expect(stalker.aiState).toBe(AI_STATES.ALERT);

    for (let i = 0; i < 30; i += 1) {
      stalker.update(1 / 60, player, map);
    }
    expect(stalker.aiState).toBe(AI_STATES.CHASE);
    expect(stalker.x).toBeGreaterThan(48);
  });

  it('does not detect player through solid walls', () => {
    const map = TileMap.fromAscii(
      [
        '..#..',
        '..#..',
        '..#..',
      ],
      48
    );
    const stalker = new Enemy({ id: 's1', type: ENEMY_TYPES.STALKER, x: 24, y: 72 });
    const playerBehindWall = { x: 200, y: 72, width: 32, height: 32 };

    expect(map.hasLineOfSight(stalker.x, stalker.y, playerBehindWall.x, playerBehindWall.y)).toBe(false);
    stalker.update(0.5, playerBehindWall, map);
    expect(stalker.aiState).toBe(AI_STATES.PATROL);
  });

  it('computes magnetic compass interference around Cursed Totem', () => {
    const totem = new Enemy({ id: 'c1', type: ENEMY_TYPES.TOTEM, x: 200, y: 200 });
    expect(totem.getInterferenceAt(200, 200)).toBe(1);
    expect(totem.getInterferenceAt(315, 200)).toBeGreaterThan(0.4);
    expect(totem.getInterferenceAt(600, 600)).toBe(0);
  });
});
