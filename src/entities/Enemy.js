import { moveAndResolve } from '../world/CollisionSystem.js';

/**
 * Enemy archetypes and finite-state AI (PATROL -> ALERT -> CHASE -> STUNNED -> DEFEATED).
 */

export const ENEMY_TYPES = Object.freeze({
  SCOUT: 'SCOUT',
  STALKER: 'STALKER',
  TOTEM: 'TOTEM',
});

export const AI_STATES = Object.freeze({
  PATROL: 'PATROL',
  ALERT: 'ALERT',
  CHASE: 'CHASE',
  STUNNED: 'STUNNED',
  DEFEATED: 'DEFEATED',
});

const ENEMY_CONFIG = Object.freeze({
  [ENEMY_TYPES.SCOUT]: {
    hp: 2,
    speed: 78,
    chaseSpeed: 118,
    sightRange: 185,
    size: 28,
    points: 100,
    interferenceRadius: 0,
  },
  [ENEMY_TYPES.STALKER]: {
    hp: 3,
    speed: 90,
    chaseSpeed: 148,
    sightRange: 250,
    size: 30,
    points: 180,
    interferenceRadius: 120,
  },
  [ENEMY_TYPES.TOTEM]: {
    hp: 4,
    speed: 0,
    chaseSpeed: 0,
    sightRange: 220,
    size: 32,
    points: 220,
    interferenceRadius: 230,
  },
});

export class Enemy {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {string} [options.type]
   * @param {number} options.x
   * @param {number} options.y
   */
  constructor({ id, type = ENEMY_TYPES.SCOUT, x, y }) {
    const cfg = ENEMY_CONFIG[type] ?? ENEMY_CONFIG[ENEMY_TYPES.SCOUT];
    this.id = id;
    this.type = type;
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.width = cfg.size;
    this.height = cfg.size;

    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.patrolSpeed = cfg.speed;
    this.chaseSpeed = cfg.chaseSpeed;
    this.sightRange = cfg.sightRange;
    this.points = cfg.points;
    this.interferenceRadius = cfg.interferenceRadius;

    this.vx = 0;
    this.vy = 0;
    this.aiState = AI_STATES.PATROL;
    this.patrolDir = 1;
    this.patrolDistance = 72;
    this.alertTimer = 0;
    this.lostSightTimer = 0;
    this.stunTimer = 0;
    this.flashTimer = 0;
    this.pulseClock = (x * 0.02 + y * 0.03) % (Math.PI * 2);
  }

  /**
   * Returns true while the enemy is active on the map.
   * @returns {boolean}
   */
  isAlive() {
    return this.aiState !== AI_STATES.DEFEATED && this.hp > 0;
  }

  /**
   * Applies damage, knockback, and brief hit stun.
   * @param {number} [amount]
   * @param {number} [knockVx]
   * @param {number} [knockVy]
   * @returns {boolean} True if defeated by this hit.
   */
  takeDamage(amount = 1, knockVx = 0, knockVy = 0) {
    if (!this.isAlive() || amount <= 0) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.flashTimer = 0.2;
    this.vx = knockVx;
    this.vy = knockVy;

    if (this.hp <= 0) {
      this.aiState = AI_STATES.DEFEATED;
      return true;
    }

    this.stunTimer = 0.28;
    this.aiState = AI_STATES.STUNNED;
    return false;
  }

  /**
   * Returns `0..1` magnetic interference contributed by this enemy at `(px, py)`.
   * @param {number} px
   * @param {number} py
   * @returns {number}
   */
  getInterferenceAt(px, py) {
    if (!this.isAlive() || this.interferenceRadius <= 0) return 0;
    const dist = Math.hypot(px - this.x, py - this.y);
    if (dist >= this.interferenceRadius) return 0;
    return 1 - dist / this.interferenceRadius;
  }

  /**
   * Checks whether this enemy overlaps the player for contact damage.
   * @param {{ x: number, y: number, width: number, height: number }} player
   * @returns {boolean}
   */
  hitsPlayer(player) {
    if (!this.isAlive() || this.aiState === AI_STATES.STUNNED) return false;
    return (
      Math.hypot(player.x - this.x, player.y - this.y) <=
      (this.width + player.width) * 0.42
    );
  }

  /**
   * Updates AI perception, state transitions, and obstacle-aware movement.
   *
   * @param {number} dt
   * @param {{ x: number, y: number }} player
   * @param {import('../world/TileMap.js').TileMap | null} tileMap
   * @param {Array<{ x: number, y: number, width: number, height: number }>} [extraSolids]
   */
  update(dt, player, tileMap = null, extraSolids = []) {
    if (!this.isAlive()) return;
    this.pulseClock += dt;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.vx *= Math.pow(0.05, dt);
      this.vy *= Math.pow(0.05, dt);
      if (this.type !== ENEMY_TYPES.TOTEM) {
        moveAndResolve(
          this,
          this.vx * dt,
          this.vy * dt,
          tileMap,
          tileMap?.bounds ?? null,
          extraSolids
        );
      }
      if (this.stunTimer === 0) {
        this.aiState = AI_STATES.CHASE;
      }
      return;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distToPlayer = Math.hypot(dx, dy);
    const seesPlayer =
      distToPlayer <= this.sightRange &&
      (!tileMap || tileMap.hasLineOfSight(this.x, this.y, player.x, player.y));

    if (this.type === ENEMY_TYPES.TOTEM) {
      this.aiState = seesPlayer ? AI_STATES.ALERT : AI_STATES.PATROL;
      return;
    }

    if (seesPlayer) {
      this.lostSightTimer = 1.8;
      if (this.aiState === AI_STATES.PATROL) {
        this.aiState = AI_STATES.ALERT;
        this.alertTimer = 0.25;
      } else if (this.aiState === AI_STATES.ALERT) {
        this.alertTimer = Math.max(0, this.alertTimer - dt);
        if (this.alertTimer === 0) {
          this.aiState = AI_STATES.CHASE;
        }
      }
    } else if (this.aiState === AI_STATES.CHASE || this.aiState === AI_STATES.ALERT) {
      this.lostSightTimer = Math.max(0, this.lostSightTimer - dt);
      if (this.lostSightTimer === 0) {
        this.aiState = AI_STATES.PATROL;
      }
    }

    if (this.aiState === AI_STATES.CHASE && distToPlayer > 2) {
      this.vx = (dx / distToPlayer) * this.chaseSpeed;
      this.vy = (dy / distToPlayer) * this.chaseSpeed;
    } else if (this.aiState === AI_STATES.ALERT) {
      this.vx = 0;
      this.vy = 0;
    } else {
      // Horizontal patrol around spawnX
      this.vx = this.patrolDir * this.patrolSpeed;
      this.vy = 0;
      if (this.x >= this.spawnX + this.patrolDistance) {
        this.patrolDir = -1;
      } else if (this.x <= this.spawnX - this.patrolDistance) {
        this.patrolDir = 1;
      }
    }

    const res = moveAndResolve(
      this,
      this.vx * dt,
      this.vy * dt,
      tileMap,
      tileMap?.bounds ?? null,
      extraSolids
    );
    if (res.collidedX && this.aiState === AI_STATES.PATROL) {
      this.patrolDir *= -1;
    }
  }

  /**
   * Renders the enemy sprite, alert badge, and health pips if damaged.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.isAlive()) return;

    const bob =
      this.type === ENEMY_TYPES.TOTEM ? 0 : Math.sin(this.pulseClock * 7) * 2;
    const isFlashing = this.flashTimer > 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Curse aura for Totem / Stalker
    if (this.interferenceRadius > 0) {
      const auraAlpha = 0.08 + 0.05 * Math.sin(this.pulseClock * 4);
      ctx.fillStyle = `rgba(199, 125, 255, ${auraAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, this.type === ENEMY_TYPES.TOTEM ? 44 : 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.type === ENEMY_TYPES.SCOUT) {
      // Island Armored Crab Scout
      ctx.fillStyle = isFlashing ? '#ffffff' : '#d64541';
      ctx.strokeStyle = '#6e1d1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, bob, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Claws
      ctx.fillStyle = isFlashing ? '#ffffff' : '#e05a47';
      ctx.beginPath();
      ctx.arc(-13, -4 + bob, 4.5, 0, Math.PI * 2);
      ctx.arc(13, -4 + bob, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#fff8dc';
      ctx.fillRect(-5, -5 + bob, 3, 3);
      ctx.fillRect(2, -5 + bob, 3, 3);
    } else if (this.type === ENEMY_TYPES.STALKER) {
      // Shadow Stalker Wraith
      ctx.fillStyle = isFlashing ? '#ffffff' : '#4a2c6a';
      ctx.strokeStyle = '#1e0f33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14 + bob);
      ctx.lineTo(13, 4 + bob);
      ctx.lineTo(8, 12 + bob);
      ctx.lineTo(0, 8 + bob);
      ctx.lineTo(-8, 12 + bob);
      ctx.lineTo(-13, 4 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff5964';
      ctx.beginPath();
      ctx.arc(-4, -3 + bob, 2.2, 0, Math.PI * 2);
      ctx.arc(4, -3 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cursed Stone Totem
      ctx.fillStyle = isFlashing ? '#ffffff' : '#4a4e69';
      ctx.strokeStyle = '#22223b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-12, -16, 24, 30, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.arc(0, -4, 4.5 + Math.sin(this.pulseClock * 6), 0, Math.PI * 2);
      ctx.fill();
    }

    // Alert / Chase indicator
    if (this.aiState === AI_STATES.ALERT || this.aiState === AI_STATES.CHASE) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -20);
    }

    ctx.restore();
  }
}
