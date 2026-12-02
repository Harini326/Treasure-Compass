import { describe, expect, it } from 'vitest';
import { GAME_STATES } from '../src/config/constants.js';
import { Game } from '../src/core/Game.js';

describe('Phase 2: Game Coordinator', () => {
  it('navigates cleanly across Title, Playing, Paused, Stage Clear, Game Over, and Victory', () => {
    const game = new Game({
      loopOptions: {
        requestFrame: () => 1,
        cancelFrame: () => {},
      },
    });

    expect(game.stateManager.currentState).toBe(GAME_STATES.TITLE);

    // Start game via Enter
    expect(game.handleKeyDown('Enter')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    // Pause and resume
    expect(game.handleKeyDown('p')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PAUSED);
    expect(game.handleKeyDown('Escape')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    // Stage clear advances level number when continuing
    expect(game.handleKeyDown('1')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.LEVEL_COMPLETE);
    expect(game.handleKeyDown('Enter')).toBe(true);
    expect(game.levelNumber).toBe(2);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    // Game over and retry resets levelNumber
    expect(game.handleKeyDown('2')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.GAME_OVER);
    expect(game.handleKeyDown('r')).toBe(true);
    expect(game.levelNumber).toBe(1);
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    // Victory and return to Title
    expect(game.handleKeyDown('3')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.VICTORY);
    expect(game.handleKeyDown('q')).toBe(true);
    expect(game.stateManager.currentState).toBe(GAME_STATES.TITLE);
  });

  it('updates animation state smoothly in headless mode', () => {
    const game = new Game({
      loopOptions: {
        requestFrame: () => 1,
        cancelFrame: () => {},
      },
    });

    game.update(1 / 60);
    expect(game.worldClock).toBeGreaterThan(0);
    expect(game.compassAngle).not.toBe(0);
  });
});
