/**
 * Object-pooled 2D particle system for footsteps dust, sand dig bursts,
 * treasure gold fountains, combat sparks, and expanding compass rings.
 */
export class ParticleSystem {
  /**
   * @param {number} [maxParticles] - Fixed pre-allocated pool capacity.
   */
  constructor(maxParticles = 240) {
    this.maxParticles = maxParticles;
    this.pool = Array.from({ length: maxParticles }, () => ({
      active: false,
      kind: 'dot', // 'dot' | 'ring'
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      endSize: 0,
      color: '#ffd166',
      life: 0,
      maxLife: 1,
      gravity: 0,
      drag: 0.92,
    }));
    this._cursor = 0;
  }

  /**
   * Acquires the next available particle slot (overwriting oldest if full).
   */
  _acquire() {
    for (let i = 0; i < this.maxParticles; i += 1) {
      const idx = (this._cursor + i) % this.maxParticles;
      if (!this.pool[idx].active) {
        this._cursor = (idx + 1) % this.maxParticles;
        return this.pool[idx];
      }
    }
    const slot = this.pool[this._cursor];
    this._cursor = (this._cursor + 1) % this.maxParticles;
    return slot;
  }

  /**
   * Returns the number of currently active particles.
   * @returns {number}
   */
  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.maxParticles; i += 1) {
      if (this.pool[i].active) count += 1;
    }
    return count;
  }

  /**
   * Deactivates all particles (e.g. on level reset).
   */
  clear() {
    for (let i = 0; i < this.maxParticles; i += 1) {
      this.pool[i].active = false;
    }
  }

  /**
   * Emits a radial burst of particles around `(x, y)`.
   */
  emitBurst(
    x,
    y,
    count,
    {
      colors = ['#ffd166'],
      minSpeed = 30,
      maxSpeed = 120,
      minSize = 2.5,
      maxSize = 5,
      life = 0.45,
      gravity = 0,
      drag = 0.9,
    } = {}
  ) {
    for (let i = 0; i < count; i += 1) {
      const p = this._acquire();
      const angle = Math.random() * Math.PI * 2;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);

      p.active = true;
      p.kind = 'dot';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = minSize + Math.random() * (maxSize - minSize);
      p.endSize = 0.5;
      p.color = colors[i % colors.length];
      p.life = life * (0.7 + Math.random() * 0.5);
      p.maxLife = p.life;
      p.gravity = gravity;
      p.drag = drag;
    }
  }

  emitDust(x, y) {
    this.emitBurst(x, y + 10, 2, {
      colors: ['rgba(235, 220, 185, 0.75)', 'rgba(200, 180, 140, 0.65)'],
      minSpeed: 12,
      maxSpeed: 38,
      minSize: 2.5,
      maxSize: 4.5,
      life: 0.35,
      drag: 0.88,
    });
  }

  emitDigBurst(x, y) {
    this.emitBurst(x, y + 6, 4, {
      colors: ['#d9c08c', '#b08968', '#8b5a2b'],
      minSpeed: 40,
      maxSpeed: 110,
      minSize: 2.5,
      maxSize: 5,
      life: 0.42,
      gravity: 160,
    });
  }

  emitTreasureBurst(x, y) {
    this.emitBurst(x, y, 24, {
      colors: ['#ffd166', '#fff3b0', '#f9c74f', '#4cc9f0'],
      minSpeed: 65,
      maxSpeed: 190,
      minSize: 3,
      maxSize: 6.5,
      life: 0.75,
      gravity: 130,
    });
    this.emitRing(x, y, '#ffd166', 54);
  }

  emitHitSparks(x, y, color = '#ef476f') {
    this.emitBurst(x, y, 10, {
      colors: [color, '#ffffff', '#ffd166'],
      minSpeed: 70,
      maxSpeed: 170,
      minSize: 2,
      maxSize: 4.5,
      life: 0.32,
    });
  }

  /**
   * Emits an expanding ring aura at `(x, y)`.
   */
  emitRing(x, y, color = '#4cc9f0', maxRadius = 48, life = 0.45) {
    const p = this._acquire();
    p.active = true;
    p.kind = 'ring';
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.size = 8;
    p.endSize = maxRadius;
    p.color = color;
    p.life = life;
    p.maxLife = life;
    p.gravity = 0;
    p.drag = 1;
  }

  /**
   * Advances all active particles by `dt` seconds.
   * @param {number} dt
   */
  update(dt) {
    for (let i = 0; i < this.maxParticles; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      if (p.kind === 'dot') {
        const damping = Math.pow(p.drag, dt * 60);
        p.vx *= damping;
        p.vy = p.vy * damping + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  /**
   * Renders active particles onto the Canvas 2D context.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    for (let i = 0; i < this.maxParticles; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;

      const t = 1 - p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.globalAlpha = alpha;

      if (p.kind === 'ring') {
        const r = p.size + (p.endSize - p.size) * t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const r = p.size + (p.endSize - p.size) * t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, r), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
