import { attachCanvasScaler } from './core/CanvasScaler.js';
import { Game } from './core/Game.js';
import { InputManager } from './core/InputManager.js';
import { attachTouchControls } from './ui/TouchControls.js';

/**
 * Mounts Treasure Compass onto the DOM canvas, attaches responsive 16:9 scaling,
 * binds keyboard/pointer/touch inputs, and starts the fixed-timestep GameLoop.
 *
 * @returns {{ game: Game, scaler: ReturnType<typeof attachCanvasScaler>, destroy: () => void } | null}
 */
export function bootstrapGame() {
  if (typeof document === 'undefined') {
    return null;
  }

  const canvas = document.getElementById('game-canvas');
  const shell = document.getElementById('game-shell');
  if (!(canvas instanceof HTMLCanvasElement) || !(shell instanceof HTMLElement)) {
    return null;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context.');
  }

  const scaler = attachCanvasScaler(canvas, shell);
  const inputManager = new InputManager();
  inputManager.attach(window);

  const game = new Game({
    ctx,
    inputManager,
    getViewport: () => scaler.getViewport(),
  });
  const touchControls = attachTouchControls(shell, game);

  const onKeyDown = (event) => {
    const handled = game.handleKeyDown(event.key);
    if (handled && event.key === ' ') {
      event.preventDefault();
    }
  };

  const onCanvasClick = () => {
    game.handlePointerAction();
  };

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('click', onCanvasClick);

  game.start();

  return {
    game,
    scaler,
    destroy: () => {
      game.stop();
      touchControls.destroy();
      inputManager.destroy();
      scaler.destroy();
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('click', onCanvasClick);
    },
  };
}

bootstrapGame();
