import { Collectible, COLLECTIBLE_TYPES } from '../entities/Collectible.js';

/**
 * Player defense & combat system: directional Compass Slash arc,
 * cooldown management, enemy knockback, and loot drops on defeat.
 */
export class CombatSystem {
  constructor({ cooldown = 0.36, range = 64, arcHalfAngle = 1.2, damage = 1 } = {}) {
    this.cooldownDuration = cooldown;
    this.range = range;
    this.arcHalfAngle = arcHalfAngle;
    this.baseDamage = damage;

    this.cooldownTimer = 0;
    this.activeSlash = null;
  }

  /**
   * Advances cooldown and active slash arc animation.
   * @param {number} dt
   */
  update(dt) {
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }
    if (this.activeSlash) {
      this.activeSlash.timer -= dt;
      if (this.activeSlash.timer <= 0) {
        this.activeSlash = null;
      }
    }
  }

  /**
   * Executes a directional slash from `(player.x, player.y)` along `player.facingAngle`.
   *
   * @param {{ x: number, y: number, facingAngle: number }} player
   * @param {Array<import('../entities/Enemy.js').Enemy>} enemies
   * @param {boolean} [isBoosted] - Deals bonus damage when compass boost is active.
   * @returns {{ triggered: boolean, hits: Array<{ enemy: any, defeated: boolean }>, drops: Collectible[] }}
   */
  triggerAttack(player, enemies, isBoosted = false) {
    if (this.cooldownTimer > 0) {
      return { triggered: false, hits: [], drops: [] };
    }

    this.cooldownTimer = this.cooldownDuration;
    const damage = isBoosted ? this.baseDamage + 1 : this.baseDamage;

    this.activeSlash = {
      x: player.x,
      y: player.y,
      angle: player.facingAngle,
      timer: 0.16,
      duration: 0.16,
      boosted: isBoosted,
    };

    const hits = [];
    const drops = [];

    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > this.range + enemy.width * 0.4) continue;

      const angleToEnemy = Math.atan2(dy, dx);
      let diff = angleToEnemy - player.facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      if (Math.abs(diff) <= this.arcHalfAngle || dist < 24) {
        const nx = dist > 0.01 ? dx / dist : Math.cos(player.facingAngle);
        const ny = dist > 0.01 ? dy / dist : Math.sin(player.facingAngle);
        const defeated = enemy.takeDamage(damage, nx * 240, ny * 240);
        hits.push({ enemy, defeated });

        if (defeated) {
          const dropType =
            enemy.type === 'TOTEM'
              ? COLLECTIBLE_TYPES.GEM
              : enemy.type === 'STALKER'
                ? COLLECTIBLE_TYPES.SHARD
                : COLLECTIBLE_TYPES.COIN;
          drops.push(
            new Collectible({
              id: `drop-${enemy.id}-${Math.round(enemy.x)}`,
              type: dropType,
              x: enemy.x,
              y: enemy.y,
            })
          );
        }
      }
    }

    return { triggered: true, hits, drops };
  }

  /**
   * Renders the active directional compass slash arc onto Canvas 2D.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.activeSlash) return;
    const { x, y, angle, timer, duration, boosted } = this.activeSlash;
    const alpha = Math.max(0, timer / duration);

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = boosted ? '#c77dff' : '#ffd166';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, this.range * 0.72, angle - this.arcHalfAngle * 0.85, angle + this.arcHalfAngle * 0.85);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.range * 0.62, angle - this.arcHalfAngle * 0.7, angle + this.arcHalfAngle * 0.7);
    ctx.stroke();
    ctx.restore();
  }
}
