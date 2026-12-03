import { describe, expect, it } from 'vitest';
import { GAME_STATES } from '../src/config/constants.js';
import { Game } from '../src/core/Game.js';

describe('Phase 19: End-to-End Gameplay Integration', () => {
  it('supports digging treasures, combat slashing, audio cues, and particles in a live run', () => {
    const game = new Game({
      loopOptions: { requestFrame: () => 1, cancelFrame: () => {} },
    });

    game.handleKeyDown('Enter');
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);

    // Position player right on top of the first treasure and hold 'e' to dig it up
    const firstChest = game.treasures[0];
    game.player.x = firstChest.x;
    game.player.y = firstChest.y;
    game.inputManager.setKey('e', true);

    for (let i = 0; i < 65; i += 1) {
      game.update(1 / 60);
    }

    expect(firstChest.isOpened()).toBe(true);
    expect(game.scoreSystem.score).toBeGreaterThanOrEqual(250);
    expect(game.audio.playedLog).toContain('chestOpen');
    expect(game.particles.getActiveCount()).toBeGreaterThan(0);
    expect(game.compass.target).not.toBe(firstChest);

    // Place an enemy right in front of the player and slash with 'j'
    const enemy = game.enemies[0];
    enemy.x = game.player.x + 36;
    enemy.y = game.player.y;
    game.player.facingAngle = 0;
    const hpBefore = enemy.hp;

    game.inputManager.setKey('e', false);
    game.inputManager.setKey('j', true);
    game.update(1 / 60);

    expect(enemy.hp).toBeLessThan(hpBefore);
    expect(game.audio.playedLog).toContain('slash');
    expect(game.audio.playedLog).toContain('hit');
  });

  it('transitions to GAME_OVER when player HP reaches zero and resets cleanly on retry', () => {
    const game = new Game({
      loopOptions: { requestFrame: () => 1, cancelFrame: () => {} },
    });

    game.handleKeyDown('Enter');
    game.player.hp = 1;
    game.player.iFrameTimer = 0;

    expect(game.player.takeDamage(1, 0, 0)).toBe(true);
    game.update(1 / 60);

    expect(game.stateManager.currentState).toBe(GAME_STATES.GAME_OVER);
    expect(game.audio.playedLog).toContain('gameOver');

    // Retry resets HP and returns to PLAYING
    game.handleKeyDown('r');
    expect(game.stateManager.currentState).toBe(GAME_STATES.PLAYING);
    expect(game.player.hp).toBe(game.player.maxHp);
  });
});
