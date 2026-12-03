/**
 * Procedural 2D Canvas painters for animated characters and environment props.
 */

/**
 * Draws the animated explorer character using its animation state and facing direction.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} player
 * @param {number} phase - Normalized 0..1 animation phase.
 * @param {string} animState - Active animation state name.
 */
export function drawExplorerSprite(ctx, player, phase, animState) {
  const angle = phase * Math.PI * 2;
  const isWalking = animState === 'walk';
  const isDigging = animState === 'dig';
  const isDashing = animState === 'dash';
  const isHurt = animState === 'hurt';

  const idleBreath = animState === 'idle' ? Math.sin(angle) * 1.1 : 0;
  const bobOffset = isWalking
    ? Math.abs(Math.sin(angle)) * -2.6
    : isDigging
      ? Math.sin(angle * 2) * 2.5
      : idleBreath;
  const footSwing = isWalking ? Math.sin(angle) * 4.2 : 0;
  const leanAngle = isDigging ? Math.sin(angle * 2) * 0.16 : isDashing ? 0.14 * Math.sign(player.vx || 1) : 0;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Dash ghost aura
  if (isDashing) {
    ctx.fillStyle = 'rgba(116, 211, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-player.facingX * 10, -player.facingY * 10, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(6, 12, 20, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 14, isDashing ? 15 : 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Facing pointer triangle on the ground
  ctx.save();
  ctx.rotate(player.facingAngle);
  ctx.fillStyle = 'rgba(226, 184, 87, 0.85)';
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.lineTo(14, -4.5);
  ctx.lineTo(14, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.rotate(leanAngle);

  // Boots
  ctx.fillStyle = '#4a3222';
  ctx.beginPath();
  ctx.roundRect(-9, 8 + footSwing * 0.45, 7, 6, 2);
  ctx.roundRect(2, 8 - footSwing * 0.45, 7, 6, 2);
  ctx.fill();

  // Cloak / body (flashes crimson/white when hurt)
  ctx.fillStyle = isHurt ? '#f28b82' : '#2d7a78';
  ctx.strokeStyle = isHurt ? '#b71c1c' : '#143c3b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-11, -6 + bobOffset, 22, 17, 7);
  ctx.fill();
  ctx.stroke();

  // Golden satchel strap
  ctx.strokeStyle = '#e2b857';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -4 + bobOffset);
  ctx.lineTo(7, 9 + bobOffset);
  ctx.stroke();

  // Digging shovel prop when digging
  if (isDigging) {
    ctx.save();
    ctx.translate(10, 2 + bobOffset);
    ctx.rotate(0.5 + Math.sin(angle * 2) * 0.45);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(4, 10);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Head
  ctx.fillStyle = isHurt ? '#ffd6d0' : '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -10 + bobOffset, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Explorer hat
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -14 + bobOffset, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a66d38';
  ctx.beginPath();
  ctx.arc(0, -16 + bobOffset, 7.5, Math.PI, 0);
  ctx.fill();

  // Eyes shifted toward facing vector
  const eyeShiftX = player.facingX * 2.4;
  const eyeShiftY = player.facingY * 1.4;
  ctx.fillStyle = '#1b263b';
  ctx.beginPath();
  ctx.arc(-2.6 + eyeShiftX, -9.5 + bobOffset + eyeShiftY, 1.3, 0, Math.PI * 2);
  ctx.arc(2.6 + eyeShiftX, -9.5 + bobOffset + eyeShiftY, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws an animated swaying palm/jungle tree tile.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} s - Tile size
 * @param {number} sway - Precomputed wind sway offset
 * @param {string} canopyColor
 */
export function drawAnimatedTreeTile(ctx, x, y, s, sway, canopyColor) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.5, y + s * 0.78, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7f5539';
  ctx.fillRect(x + s * 0.43, y + s * 0.48, s * 0.14, s * 0.3);

  ctx.fillStyle = canopyColor;
  ctx.beginPath();
  ctx.arc(x + s * 0.5 + sway, y + s * 0.4, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3d9956';
  ctx.beginPath();
  ctx.arc(x + s * 0.46 + sway * 1.2, y + s * 0.35, 10, 0, Math.PI * 2);
  ctx.fill();
}
