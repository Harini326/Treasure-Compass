import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_TITLE,
  STATUS_BAR_HEIGHT,
  TOP_HUD_HEIGHT,
} from '../config/constants.js';
import { FOG_STATES } from '../world/FogOfWar.js';
import { getTileDef } from '../world/tiles.js';

/**
 * Renders the top HUD bar, Treasure Compass dial widget, Fog-of-War minimap,
 * Title screen, and modal overlays onto Canvas 2D.
 */

export function drawCompassEmblem(ctx, x, y, radius, angle, ringColor = '#e2b857') {
  ctx.save();
  ctx.translate(x, y);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(13, 27, 42, 0.92)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.strokeStyle = ringColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(226, 184, 87, 0.4)';
  ctx.stroke();

  ctx.rotate(angle);
  const needleLen = radius * 0.65;
  const needleWidth = radius * 0.16;

  ctx.beginPath();
  ctx.moveTo(0, -needleLen);
  ctx.lineTo(needleWidth, 0);
  ctx.lineTo(-needleWidth, 0);
  ctx.closePath();
  ctx.fillStyle = '#e05a47';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, needleLen);
  ctx.lineTo(needleWidth, 0);
  ctx.lineTo(-needleWidth, 0);
  ctx.closePath();
  ctx.fillStyle = '#d8dee9';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2, radius * 0.09), 0, Math.PI * 2);
  ctx.fillStyle = '#e2b857';
  ctx.fill();

  ctx.restore();
}

export function drawTopHud(ctx, game) {
  const foundCount = game.treasures.filter((t) => t.isOpened()).length;
  const totalCount = game.treasures.length;
  const stageName = game.levelConfig?.name ?? `Stage ${game.levelNumber}`;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 17, 30, 0.94)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, TOP_HUD_HEIGHT);

  ctx.strokeStyle = 'rgba(226, 184, 87, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, TOP_HUD_HEIGHT - 0.5);
  ctx.lineTo(CANVAS_WIDTH, TOP_HUD_HEIGHT - 0.5);
  ctx.stroke();

  // Hearts (HP)
  for (let i = 0; i < game.player.maxHp; i += 1) {
    const hx = 18 + i * 18;
    const hy = 15;
    drawHeartIcon(ctx, hx, hy, 6, i < game.player.hp);
  }

  // Stamina bar
  const stamX = 114;
  const stamY = 10;
  const stamW = 74;
  const stamH = 10;
  const stamRatio = Math.max(0, Math.min(1, game.player.stamina / game.player.maxStamina));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(stamX, stamY, stamW, stamH, 4);
  ctx.fill();
  ctx.fillStyle = stamRatio >= 0.35 ? '#4cc9f0' : '#f78c6b';
  ctx.beginPath();
  ctx.roundRect(stamX, stamY, stamW * stamRatio, stamH, 4);
  ctx.fill();

  // Keys count
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = game.player.keys > 0 ? '#f9c74f' : '#7b8fa1';
  ctx.fillText(`Keys: ${game.player.keys}`, 200, 19);

  // Center stage & treasure progress
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8e6b8';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `Stage ${game.levelNumber}: ${stageName}  ·  Treasures ${foundCount}/${totalCount}`,
    CANVAS_WIDTH * 0.5,
    19
  );

  // Right: Score + Combo + Audio status
  const comboText = game.scoreSystem.combo > 1 ? ` x${game.scoreSystem.combo}` : '';
  const soundLabel = game.audio?.muted ? 'Sound: OFF [M]' : 'Sound: ON [M]';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(
    `Score ${game.scoreSystem.score}${comboText}`,
    CANVAS_WIDTH - 118,
    19
  );
  ctx.fillStyle = game.audio?.muted ? '#f28b82' : '#9ec5d6';
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(soundLabel, CANVAS_WIDTH - 14, 19);

  ctx.restore();
}

export function drawCompassWidget(ctx, game) {
  const cx = CANVAS_WIDTH - 52;
  const cy = TOP_HUD_HEIGHT + 48;
  const radius = 32;
  const tempColor = game.compass.getTemperatureColor();

  ctx.save();

  // Outer pulse glow when HOT or FOUND
  if (game.compass.temperature === 'HOT' || game.compass.temperature === 'FOUND') {
    const pulse = 0.22 + 0.16 * Math.sin(game.worldClock * 7);
    ctx.fillStyle = tempColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawCompassEmblem(ctx, cx, cy, radius, game.compass.angle, tempColor);

  // Cardinal tick marks
  ctx.fillStyle = 'rgba(248, 230, 184, 0.72)';
  ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - radius + 10);

  // Readout pill below compass dial
  const distText = Number.isFinite(game.compass.distance)
    ? `${Math.round(game.compass.distance / 48)}m`
    : '--';
  const label =
    game.compass.boostTimer > 0
      ? `BOOST ${Math.ceil(game.compass.boostTimer)}s`
      : `${game.compass.temperature} · ${distText}`;

  ctx.fillStyle = 'rgba(9, 17, 30, 0.85)';
  ctx.beginPath();
  ctx.roundRect(cx - 42, cy + radius + 5, 84, 18, 6);
  ctx.fill();
  ctx.fillStyle = tempColor;
  ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(label, cx, cy + radius + 17);

  ctx.restore();
}

export function drawMinimap(ctx, game) {
  const tileMap = game.tileMap;
  const fog = game.fogOfWar;
  if (!tileMap || !fog) return;

  const cellW = 4;
  const cellH = 4;
  const mapW = tileMap.cols * cellW;
  const mapH = tileMap.rows * cellH;
  const mx = 12;
  const my = CANVAS_HEIGHT - STATUS_BAR_HEIGHT - mapH - 10;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 17, 30, 0.88)';
  ctx.strokeStyle = 'rgba(226, 184, 87, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx - 4, my - 4, mapW + 8, mapH + 8, 6);
  ctx.fill();
  ctx.stroke();

  for (let row = 0; row < tileMap.rows; row += 1) {
    for (let col = 0; col < tileMap.cols; col += 1) {
      const fogState = fog.getState(col, row);
      if (fogState === FOG_STATES.UNSEEN) {
        ctx.fillStyle = '#09111e';
      } else {
        const def = getTileDef(tileMap.getTile(col, row));
        ctx.fillStyle = def.baseColor;
        if (fogState === FOG_STATES.EXPLORED) {
          ctx.globalAlpha = 0.55;
        }
      }
      ctx.fillRect(mx + col * cellW, my + row * cellH, cellW, cellH);
      ctx.globalAlpha = 1;
    }
  }

  // Opened chests (and hidden chests during compass boost!)
  for (const chest of game.treasures) {
    if (!chest.isOpened() && game.compass.boostTimer <= 0) continue;
    const tx = mx + (chest.x / tileMap.tileSize) * cellW;
    const ty = my + (chest.y / tileMap.tileSize) * cellH;
    ctx.fillStyle = chest.isOpened() ? '#63d471' : '#ffd166';
    ctx.beginPath();
    ctx.arc(tx, ty, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  const px = mx + (game.player.x / tileMap.tileSize) * cellW;
  const py = my + (game.player.y / tileMap.tileSize) * cellH;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawTitleScreen(ctx, game, stateTime) {
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2 - 54;

  drawCompassEmblem(ctx, cx, cy, 70, game.compassAngle);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8e6b8';
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(GAME_TITLE, cx, cy + 118);

  ctx.fillStyle = '#9ec5d6';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    '4 Handcrafted Islands · Spring Compass Navigation · Secrets & Guardians',
    cx,
    cy + 148
  );

  if (game.scoreSystem.highScore > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Best Expedition Score: ${game.scoreSystem.highScore}`, cx, cy + 174);
  }

  const pulseAlpha = 0.65 + 0.35 * Math.sin(stateTime * 3.5);
  ctx.fillStyle = `rgba(226, 184, 87, ${pulseAlpha.toFixed(2)})`;
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press ENTER or Click to Start Adventure', cx, cy + 208);

  // Controls guide pill
  ctx.fillStyle = 'rgba(9, 17, 30, 0.76)';
  ctx.beginPath();
  ctx.roundRect(cx - 320, cy + 228, 640, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    'WASD / Arrows: Move  ·  Hold E / Space: Dig  ·  J / Click: Slash  ·  Shift: Dash  ·  P: Pause  ·  M: Mute',
    cx,
    cy + 248
  );
  ctx.restore();
}

export function drawOverlayCard(ctx, card) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 15, 25, 0.74)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const w = 480;
  const h = 250;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = (CANVAS_HEIGHT - h) / 2;

  ctx.fillStyle = 'rgba(13, 27, 42, 0.96)';
  ctx.strokeStyle = card.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = card.accent;
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(card.title, CANVAS_WIDTH / 2, y + 60);

  ctx.fillStyle = '#d8dee9';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(card.subtitle, CANVAS_WIDTH / 2, y + 96);

  if (card.statsLine) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(card.statsLine, CANVAS_WIDTH / 2, y + 130);
  }

  ctx.fillStyle = `rgba(248, 230, 184, ${(0.72 + 0.28 * card.pulse).toFixed(2)})`;
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  card.hints.forEach((hint, idx) => {
    ctx.fillText(hint, CANVAS_WIDTH / 2, y + 172 + idx * 28);
  });

  ctx.restore();
}

function drawHeartIcon(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.7);
  ctx.bezierCurveTo(-size * 1.2, -size * 0.1, -size * 0.7, -size * 1.0, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.7, -size * 1.0, size * 1.2, -size * 0.1, 0, size * 0.7);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ef476f' : 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  ctx.restore();
}
