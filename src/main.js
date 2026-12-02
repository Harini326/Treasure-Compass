import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_TITLE,
  GAME_VERSION,
} from './config/constants.js';

/**
 * Draws the Phase 1 bootstrap screen onto the 2D canvas so the project
 * renders immediately when launched via Vite.
 *
 * @param {HTMLCanvasElement} canvas - Target game canvas element.
 */
export function renderBootstrapPreview(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context.');
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  // Deep ocean gradient backdrop
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, '#0f2537');
  gradient.addColorStop(1, '#183a52');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const centerX = CANVAS_WIDTH / 2;
  const centerY = CANVAS_HEIGHT / 2 - 24;

  // Outer compass ring
  ctx.save();
  ctx.translate(centerX, centerY);

  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(13, 27, 42, 0.88)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#e2b857';
  ctx.stroke();

  // Inner compass bezel
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(226, 184, 87, 0.45)';
  ctx.stroke();

  // North (gold/crimson) and South (silver) compass needle
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.lineTo(11, 0);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fillStyle = '#e05a47';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(11, 0);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fillStyle = '#d8dee9';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#e2b857';
  ctx.fill();

  ctx.restore();

  // Title typography
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8e6b8';
  ctx.font = 'bold 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(GAME_TITLE, centerX, centerY + 128);

  ctx.fillStyle = '#9ec5d6';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `v${GAME_VERSION} · Phase 1 Scaffold Ready`,
    centerX,
    centerY + 162
  );
}

/**
 * Initializes the application when running in a browser document.
 */
function bootstrap() {
  if (typeof document === 'undefined') {
    return;
  }
  const canvas = document.getElementById('game-canvas');
  if (canvas instanceof HTMLCanvasElement) {
    renderBootstrapPreview(canvas);
  }
}

bootstrap();
