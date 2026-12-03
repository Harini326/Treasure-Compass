import { describe, expect, it } from 'vitest';
import { GAME_STATES } from '../src/config/constants.js';
import { Game } from '../src/core/Game.js';

describe('Phase 2–4: Game Coordinator, Player & TileMap Integration', () => {
  it('navigates cleanly across Title, Playing, Paused, Stage Clear, Game Over, and Victory', () => {
    const game = new Game({
      loopOptions: {
        requestFrame: () => 1,
        cancelFrame: () => {},
      },
    });

    expect(game.stateManager.currentState).toBe(GAME_STATES.TITLE);

    expect(game.handleKeyDown('Enter')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    expect(game.handleKeyDown('p')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PAUSED);
    expect(game.handleKeyDown('Escape')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    expect(game.handleKeyDown('1')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.LEVEL_COMPLETE);
    expect(game.handleKeyDown('Enter')).toBe(true);
    expect(game.levelNumber).toBe(2);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    expect(game.handleKeyDown('2')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.GAME_OVER);
    expect(game.handleKeyDown('r')).toBe(true);
    expect(game.levelNumber).toBe(1);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    expect(game.handleKeyDown('3')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.VICTORY);
    expect(game.handleKeyDown('q')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.TITLE);
  });

  it('spawns player at tileMap.spawnPoint, moves only during PLAYING, and blocks on obstacles', () => {
    const game = new Game({
      loopOptions: {
        requestFrame: () => 1,
        cancelFrame: () => {},
      },
    });

    const spawnX = game.tileMap.spawnPoint.x;
    const spawnY = game.tileMap.spawnPoint.y;
    expect(game.player.x).toBe(spawnX);
    expect(game.player.y).toBe(spawnY);

    // Holding W on TITLE should not move the player
    game.inputManager.setKey('w', true);
    game.update(1 / 60);
    expect(game.player.x).toBe(spawnX);
    expect(game.player.y).toBe(spawnY);

    // Start PLAYING and walk right until stopped by the eastern ruin wall (col 23 starts at x = 1104)
    game.handleKeyDown('Enter');
    game.inputManager.setKey('d', true);
    for (let i = 0; i < 300; i += 1) {
      game.update(1 / 60);
    }

    expect(game.player.x).toBe(23 * 48 - game.player.width / 2);
    expect(game.camera.x).toBeGreaterThan(0);

    const pausedX = game.player.x;
    const pausedY = game.player.y;

    // Pausing clears active keys and freezes player movement
    game.handleKeyDown('p');
    expect(game.inputManager.isAnyDown('d')).toBe(false);
    for (let i = 0; i < 15; i += 1) {
      game.update(1 / 60);
    }
    expect(game.player.x).toBe(pausedX);
    expect(game.player.y).toBe(pausedY);
  });
});
