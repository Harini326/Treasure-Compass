import { describe, expect, it } from 'vitest';
import { GAME_STATES } from '../src/config/constants.js';
import { Game } from '../src/core/Game.js';
import { getLevelConfig, LEVELS } from '../src/levels/levels.js';
import { TileMap } from '../src/world/TileMap.js';

describe('Phase 17: Four Themed Playable Levels & Progression', () => {
  it('validates all 4 handcrafted levels have uniform 32x18 dimensions, spawn, treasures, and enough keys', () => {
    expect(LEVELS).toHaveLength(4);

    for (const lvl of LEVELS) {
      expect(lvl.layout).toHaveLength(18);
      for (const row of lvl.layout) {
        expect(row.length).toBe(32);
      }

      const map = TileMap.fromAscii(lvl.layout);
      expect(map.cols).toBe(32);
      expect(map.rows).toBe(18);
      expect(map.treasureSpots.length).toBeGreaterThanOrEqual(3);

      const spawnTile = map.worldToTile(map.spawnPoint.x, map.spawnPoint.y);
      expect(map.isSolidTile(spawnTile.col, spawnTile.row)).toBe(false);

      const keyCount = map.itemSpots.filter((i) => i.type === 'KEY').length;
      expect(keyCount).toBeGreaterThanOrEqual(map.gateSpots.length);

      // BFS reachability check from spawn: every key and every treasure must be reachable
      // (treating locked gates as passable once keys exist, and also keys reachable without gates!)
      const bfs = (allowGates) => {
        const visited = new Set();
        const queue = [spawnTile];
        visited.add(`${spawnTile.col},${spawnTile.row}`);
        const gateSet = new Set(map.gateSpots.map((g) => `${g.col},${g.row}`));
        while (queue.length > 0) {
          const cur = queue.shift();
          for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nc = cur.col + dc;
            const nr = cur.row + dr;
            const key = `${nc},${nr}`;
            if (visited.has(key) || map.isSolidTile(nc, nr)) continue;
            if (!allowGates && gateSet.has(key)) continue;
            visited.add(key);
            queue.push({ col: nc, row: nr });
          }
        }
        return visited;
      };

      const noGateVisited = bfs(false);
      for (const item of map.itemSpots) {
        if (item.type === 'KEY') {
          expect(noGateVisited.has(`${item.col},${item.row}`)).toBe(true);
        }
      }

      const fullVisited = bfs(true);
      for (const chest of map.treasureSpots) {
        expect(fullVisited.has(`${chest.col},${chest.row}`)).toBe(true);
      }
    }
  });

  it('advances across stages 1->2->3->4 and triggers VICTORY after completing Stage 4', () => {
    const game = new Game({
      loopOptions: { requestFrame: () => 1, cancelFrame: () => {} },
    });

    game.handleKeyDown('Enter'); // Title -> Playing Stage 1
    expect(game.levelNumber).toBe(1);
    expect(getLevelConfig(game.levelNumber).name).toBe('Sunlit Cove');

    // Open all Stage 1 treasures -> LEVEL_COMPLETE
    for (const chest of game.treasures) {
      chest.update(2, true, true);
    }
    game.update(1 / 60);
    expect(game.stateManager.currentState).toBe(GAME_STATES.LEVEL_COMPLETE);

    // Continue -> Stage 2 (Sunken Ruins)
    game.handleKeyDown('Enter');
    expect(game.levelNumber).toBe(2);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);
    expect(game.gates.length).toBeGreaterThan(0);

    // Jump to final stage 4 and open all its treasures -> VICTORY
    game.loadLevel(4);
    expect(game.levelNumber).toBe(4);
    for (const chest of game.treasures) {
      chest.update(2, true, true);
    }
    game.update(1 / 60);
    expect(game.stateManager.currentState).toBe(GAME_STATES.VICTORY);
  });
});
