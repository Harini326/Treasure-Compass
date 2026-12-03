import { describe, expect, it, vi } from 'vitest';
import { Game } from '../src/core/Game.js';
import {
  drawCompassWidget,
  drawMinimap,
  drawOverlayCard,
  drawTitleScreen,
  drawTopHud,
} from '../src/ui/HudRenderer.js';

function createMockCtx() {
  const noop = vi.fn();
  return {
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    bezierCurveTo: noop,
    roundRect: noop,
    rect: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    clip: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    globalAlpha: 1,
  };
}

describe('Phase 18: HudRenderer & UI Widgets', () => {
  it('renders Title screen, Top HUD, Compass Widget, Minimap, and Overlays without errors', () => {
    const game = new Game({
      loopOptions: { requestFrame: () => 1, cancelFrame: () => {} },
    });
    const ctx = createMockCtx();

    expect(() => drawTitleScreen(ctx, game, 0.5)).not.toThrow();

    game.handleKeyDown('Enter');
    game.update(1 / 60);

    expect(() => drawTopHud(ctx, game)).not.toThrow();
    expect(() => drawCompassWidget(ctx, game)).not.toThrow();
    expect(() => drawMinimap(ctx, game)).not.toThrow();
    expect(() =>
      drawOverlayCard(ctx, {
        title: 'Grand Victory!',
        accent: '#ffd166',
        subtitle: 'All stages cleared',
        statsLine: 'Score 1500 · Best 1500',
        hints: ['Press ENTER to Play Again'],
        pulse: 0.5,
      })
    ).not.toThrow();
  });
});
