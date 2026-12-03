import { describe, expect, it } from 'vitest';
import { Player } from '../src/entities/Player.js';

describe('Phase 3: Player Movement & Boundaries', () => {
  const dt = 1 / 60;
  const bounds = { minX: 0, minY: 0, maxX: 960, maxY: 510 };

  it('accelerates smoothly toward max speed and decelerates to zero when released', () => {
    const player = new Player({ x: 400, y: 250, size: 32, speed: 220 });

    // Hold right for 0.5 seconds (30 frames)
    for (let i = 0; i < 30; i += 1) {
      player.update(dt, { x: 1, y: 0 }, bounds);
    }

    expect(player.x).toBeGreaterThan(400);
    expect(player.vx).toBeCloseTo(220, 1);
    expect(player.isMoving).toBe(true);

    const posAfterMove = player.x;

    // Release keys for 0.5 seconds -> friction slows velocity to 0
    for (let i = 0; i < 30; i += 1) {
      player.update(dt, { x: 0, y: 0 }, bounds);
    }

    expect(player.x).toBeGreaterThan(posAfterMove);
    expect(player.vx).toBe(0);
    expect(player.vy).toBe(0);
    expect(player.isMoving).toBe(false);
  });

  it('caps diagonal speed to match cardinal max speed', () => {
    const player = new Player({ x: 300, y: 250, speed: 220 });
    const diag = Math.SQRT1_2;

    for (let i = 0; i < 40; i += 1) {
      player.update(dt, { x: diag, y: diag }, bounds);
    }

    const totalSpeed = Math.hypot(player.vx, player.vy);
    expect(totalSpeed).toBeLessThanOrEqual(220.001);
    expect(totalSpeed).toBeCloseTo(220, 1);
  });

  it('clamps player sprite cleanly within all four canvas boundaries', () => {
    const size = 32;
    const half = size / 2;
    const player = new Player({ x: 50, y: 50, size, speed: 300 });

    // Drive hard top-left past boundary
    for (let i = 0; i < 60; i += 1) {
      player.update(dt, { x: -Math.SQRT1_2, y: -Math.SQRT1_2 }, bounds);
    }
    expect(player.x).toBe(bounds.minX + half);
    expect(player.y).toBe(bounds.minY + half);
    expect(player.vx).toBe(0);
    expect(player.vy).toBe(0);

    // Drive hard bottom-right past boundary
    for (let i = 0; i < 300; i += 1) {
      player.update(dt, { x: Math.SQRT1_2, y: Math.SQRT1_2 }, bounds);
    }
    expect(player.x).toBe(bounds.maxX - half);
    expect(player.y).toBe(bounds.maxY - half);
    expect(player.vx).toBe(0);
    expect(player.vy).toBe(0);
  });

  it('updates facing angle when moving and preserves it when stopped', () => {
    const player = new Player({ x: 200, y: 200 });
    player.update(dt, { x: 1, y: 0 }, bounds);
    expect(player.facingX).toBeCloseTo(1, 5);
    expect(player.facingY).toBeCloseTo(0, 5);
    expect(player.facingAngle).toBeCloseTo(0, 5);

    player.update(dt, { x: 0, y: 0 }, bounds);
    expect(player.facingX).toBeCloseTo(1, 5);
    expect(player.facingAngle).toBeCloseTo(0, 5);
  });

  it('supports stamina-gated dash and regenerates stamina over time', () => {
    const player = new Player({ x: 200, y: 200, maxStamina: 100 });
    expect(player.tryDash({ x: 1, y: 0 })).toBe(true);
    expect(player.stamina).toBe(65);
    expect(player.dashTimer).toBeGreaterThan(0);
    expect(player.isInvulnerable()).toBe(true);

    // Cannot dash again while on cooldown
    expect(player.tryDash({ x: 1, y: 0 })).toBe(false);

    // Regenerates stamina after dash ends
    for (let i = 0; i < 90; i += 1) {
      player.update(dt, { x: 0, y: 0 }, bounds);
    }
    expect(player.stamina).toBe(100);
  });

  it('applies damage, grants i-frame protection, and heals up to maxHp', () => {
    const player = new Player({ x: 200, y: 200, maxHp: 5 });

    expect(player.takeDamage(2, -100, 0)).toBe(true);
    expect(player.hp).toBe(3);
    expect(player.isInvulnerable()).toBe(true);

    // Second hit during i-frames is ignored
    expect(player.takeDamage(2, 0, 0)).toBe(false);
    expect(player.hp).toBe(3);

    // Healing restores up to maxHp
    expect(player.heal(5)).toBe(2);
    expect(player.hp).toBe(5);
  });
});
