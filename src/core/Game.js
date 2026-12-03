import { AudioManager } from '../audio/AudioManager.js';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_STATES,
  GAME_TITLE,
  GAME_VERSION,
  STATUS_BAR_HEIGHT,
  TOP_HUD_HEIGHT,
} from '../config/constants.js';
import { Collectible, COLLECTIBLE_DEFS, COLLECTIBLE_TYPES } from '../entities/Collectible.js';
import { Enemy } from '../entities/Enemy.js';
import { Gate } from '../entities/Gate.js';
import { RollingHazard, SpikeTrap } from '../entities/Hazard.js';
import { Player } from '../entities/Player.js';
import { TreasureChest } from '../entities/TreasureChest.js';
import { getLevelConfig, LEVELS } from '../levels/levels.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { CompassSystem } from '../systems/CompassSystem.js';
import { ParticleSystem } from '../systems/ParticleSystem.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { FogOfWar } from '../world/FogOfWar.js';
import { TileMap } from '../world/TileMap.js';
import { getTileDef } from '../world/tiles.js';
import { Camera } from './Camera.js';
import { GameLoop } from './GameLoop.js';
import { InputManager } from './InputManager.js';
import { StateManager } from './StateManager.js';

/**
 * Top-level game coordinator connecting the fixed-timestep GameLoop,
 * StateManager, InputManager, TileMap world, Player entity, and Canvas 2D rendering.
 */
export class Game {
  /**
   * @param {Object} [options]
   * @param {CanvasRenderingContext2D | null} [options.ctx] - 2D context for rendering (optional in headless tests).
   * @param {() => {displayWidth: number, displayHeight: number, dpr: number} | null} [options.getViewport]
   * @param {InputManager} [options.inputManager] - Optional shared InputManager instance.
   * @param {TileMap} [options.tileMap] - Optional custom TileMap for levels/tests.
   * @param {Object} [options.loopOptions] - Optional overrides forwarded to GameLoop.
   */
  constructor({
    ctx = null,
    getViewport = () => null,
    inputManager = new InputManager(),
    tileMap = null,
    loopOptions = {},
  } = {}) {
    this.ctx = ctx;
    this.getViewport = getViewport;
    this.inputManager = inputManager;
    this.hasCustomTileMap = Boolean(tileMap);
    this.levelNumber = 1;
    this.levelConfig = getLevelConfig(1);
    this.tileMap = tileMap ?? TileMap.fromAscii(this.levelConfig.layout);
    this.stateManager = new StateManager(GAME_STATES.TITLE);
    this.compassAngle = 0;
    this.worldClock = 0;

    this.playBounds = this.tileMap.bounds;
    this.viewportHeight = CANVAS_HEIGHT - TOP_HUD_HEIGHT - STATUS_BAR_HEIGHT;

    this.camera = new Camera({
      viewportWidth: CANVAS_WIDTH,
      viewportHeight: this.viewportHeight,
      worldWidth: this.tileMap.width,
      worldHeight: this.tileMap.height,
    });

    this.player = new Player({
      x: this.tileMap.spawnPoint.x,
      y: this.tileMap.spawnPoint.y,
    });
    this.compass = new CompassSystem();
    this.combatSystem = new CombatSystem();
    this.scoreSystem = new ScoreSystem();
    this.particles = new ParticleSystem(240);
    this.audio = new AudioManager();
    this._dustCooldown = 0;
    this._digParticleCooldown = 0;
    this._compassPingCooldown = 0;
    this.fogOfWar = new FogOfWar({
      cols: this.tileMap.cols,
      rows: this.tileMap.rows,
      tileSize: this.tileMap.tileSize,
    });
    this.treasures = [];
    this.collectibles = [];
    this.hazards = [];
    this.gates = [];
    this.enemies = [];
    this._resetWorldEntities();
    this.camera.snapTo(this.player.x, this.player.y);

    this._registerStates();

    this.loop = new GameLoop({
      onUpdate: (dt) => this.update(dt),
      onRender: (alpha, metrics) => this.render(alpha, metrics),
      ...loopOptions,
    });
  }

  /**
   * Loads a themed level by 1-based stage number and rebuilds world entities.
   * @param {number} levelNumber
   * @param {boolean} [preserveProgress] - Keep player HP/score when advancing stages.
   */
  loadLevel(levelNumber, preserveProgress = false) {
    this.levelNumber = Math.max(1, Math.min(LEVELS.length, levelNumber));
    this.levelConfig = getLevelConfig(this.levelNumber);

    if (!this.hasCustomTileMap) {
      this.tileMap = TileMap.fromAscii(this.levelConfig.layout);
      this.playBounds = this.tileMap.bounds;
      this.camera.setWorldSize(this.tileMap.width, this.tileMap.height);
      this.fogOfWar = new FogOfWar({
        cols: this.tileMap.cols,
        rows: this.tileMap.rows,
        tileSize: this.tileMap.tileSize,
      });
    }

    const savedHp = preserveProgress ? Math.min(this.player.maxHp, this.player.hp + 1) : this.player.maxHp;
    this._resetWorldEntities();
    if (preserveProgress) {
      this.player.hp = savedHp;
    }
  }

  /**
   * Resets the player and level treasures to their initial state.
   */
  _resetPlayerPosition() {
    this.player.reset(this.tileMap.spawnPoint.x, this.tileMap.spawnPoint.y);
    this.particles?.clear();
    this.fogOfWar?.reset();
    this.fogOfWar?.revealAround(this.player.x, this.player.y);
    this.camera.snapTo(this.player.x, this.player.y);
  }

  /**
   * Rebuilds treasure chests and resets player for a fresh stage attempt.
   */
  _resetWorldEntities() {
    this.treasures = this.tileMap.treasureSpots.map(
      (spot, idx) =>
        new TreasureChest({
          id: `chest-${idx + 1}`,
          x: spot.x,
          y: spot.y,
          name: `Relic Chest #${idx + 1}`,
        })
    );
    this.collectibles = (this.tileMap.itemSpots || []).map(
      (spot, idx) =>
        new Collectible({
          id: `item-${idx + 1}`,
          type: spot.type,
          x: spot.x,
          y: spot.y,
        })
    );
    this.hazards = (this.tileMap.hazardSpots || []).map((spot, idx) =>
      spot.type === 'ROLLING'
        ? new RollingHazard({ id: `hazard-${idx + 1}`, x: spot.x, y: spot.y })
        : new SpikeTrap({
            id: `hazard-${idx + 1}`,
            x: spot.x,
            y: spot.y,
            phaseOffset: idx * 0.8,
          })
    );
    this.gates = (this.tileMap.gateSpots || []).map(
      (spot, idx) => new Gate({ id: `gate-${idx + 1}`, x: spot.x, y: spot.y })
    );
    this.enemies = (this.tileMap.enemySpots || []).map(
      (spot, idx) =>
        new Enemy({
          id: `enemy-${idx + 1}`,
          type: spot.type,
          x: spot.x,
          y: spot.y,
        })
    );
    this._resetPlayerPosition();
  }

  /**
   * Registers all six core game states and their update/render handlers.
   */
  _registerStates() {
    this.stateManager.register(GAME_STATES.TITLE, {
      onEnter: () => {
        this.scoreSystem.resetRun();
        this.inputManager.clear();
        this.loadLevel(1, false);
      },
      onExit: () => {
        this.inputManager.clear();
      },
      onUpdate: (dt, stateTime) => {
        this.compassAngle = Math.sin(stateTime * 1.4) * 0.35;
        this.worldClock += dt;
      },
      onRender: (ctx, _alpha, stateTime, metrics) => {
        this._renderTitleScreen(ctx, stateTime, metrics);
      },
    });

    this.stateManager.register(GAME_STATES.PLAYING, {
      onEnter: (_payload, fromState) => {
        if (fromState === GAME_STATES.LEVEL_COMPLETE) {
          this.loadLevel(this.levelNumber, true);
        } else if (fromState !== GAME_STATES.PAUSED) {
          this.loadLevel(this.levelNumber, false);
        }
      },
      onExit: () => {
        this.inputManager.clear();
      },
      onUpdate: (dt) => {
        this.worldClock += dt;
        const moveInput = this.inputManager.getMovementVector();
        const isDigHeld = this.inputManager.isAnyDown('e', ' ');

        let activeDigTarget = false;
        for (const chest of this.treasures) {
          const nearby = !chest.isOpened() && chest.isInRange(this.player.x, this.player.y);
          if (nearby && isDigHeld) {
            activeDigTarget = true;
          }
          const justOpened = chest.update(dt, nearby, isDigHeld);
          if (justOpened) {
            this.camera.addShake(0.35);
            this.particles.emitTreasureBurst(chest.x, chest.y);
            this.audio.play('chestOpen');
            this.scoreSystem.addPoints(chest.value, chest.x, chest.y, 'Treasure!', '#ffd166');
          }
        }

        if (activeDigTarget) {
          this._digParticleCooldown -= dt;
          if (this._digParticleCooldown <= 0) {
            this.particles.emitDigBurst(this.player.x, this.player.y);
            this.audio.play('dig');
            this._digParticleCooldown = 0.16;
          }
        }

        for (const item of this.collectibles) {
          if (item.update(dt, this.player.x, this.player.y)) {
            const def = COLLECTIBLE_DEFS[item.type] ?? COLLECTIBLE_DEFS[COLLECTIBLE_TYPES.COIN];
            this.scoreSystem.addPoints(def.points, item.x, item.y, null, def.color);
            this.particles.emitBurst(item.x, item.y, 8, { colors: [def.color, '#ffffff'] });
            this.audio.play(item.type.toLowerCase());
            if (item.type === COLLECTIBLE_TYPES.SHARD) {
              this.compass.activateBoost(10);
              this.particles.emitRing(this.player.x, this.player.y, '#c77dff', 56);
            } else if (item.type === COLLECTIBLE_TYPES.POTION) {
              this.player.heal(1);
            } else if (item.type === COLLECTIBLE_TYPES.KEY) {
              this.player.keys += 1;
            }
          }
        }

        if (this.inputManager.isAnyDown('shift')) {
          if (this.player.tryDash(moveInput)) {
            this.audio.play('dash');
          }
        }
        if (this.inputManager.isAnyDown('j', 'f')) {
          this._performPlayerAttack();
        }
        this.combatSystem.update(dt);

        for (const gate of this.gates) {
          if (gate.tryUnlock(this.player)) {
            this.audio.play('unlock');
            this.scoreSystem.spawnPopup('Gate Unlocked!', gate.x, gate.y - 16, '#f9c74f');
            this.camera.addShake(0.25);
          }
        }

        const gateSolids = this.gates
          .map((g) => g.getSolidRect())
          .filter(Boolean);

        for (const hazard of this.hazards) {
          hazard.update(dt, this.tileMap);
          if (hazard.hitsPlayer(this.player.x, this.player.y)) {
            const dx = this.player.x - hazard.x;
            const dy = this.player.y - hazard.y;
            const d = Math.hypot(dx, dy) || 1;
            if (this.player.takeDamage(1, (dx / d) * 240, (dy / d) * 240)) {
              this.audio.play('hurt');
              this.camera.addShake(0.45);
              this.scoreSystem.spawnPopup('-1 HP', this.player.x, this.player.y - 18, '#ef476f');
            }
          }
        }

        this.scoreSystem.update(dt);
        this.player.update(
          dt,
          moveInput,
          this.playBounds,
          this.tileMap,
          activeDigTarget,
          gateSolids
        );
        if (this.player.isMoving || this.player.dashTimer > 0) {
          this._dustCooldown -= dt;
          if (this._dustCooldown <= 0) {
            this.particles.emitDust(this.player.x, this.player.y);
            this._dustCooldown = this.player.dashTimer > 0 ? 0.04 : 0.16;
          }
        }
        this.particles.update(dt);

        let interference = 0;
        for (const enemy of this.enemies) {
          enemy.update(dt, this.player, this.tileMap, gateSolids);
          interference = Math.max(
            interference,
            enemy.getInterferenceAt(this.player.x, this.player.y)
          );
          if (enemy.hitsPlayer(this.player)) {
            const dx = this.player.x - enemy.x;
            const dy = this.player.y - enemy.y;
            const d = Math.hypot(dx, dy) || 1;
            if (this.player.takeDamage(1, (dx / d) * 260, (dy / d) * 260)) {
              this.audio.play('hurt');
              this.camera.addShake(0.5);
              this.scoreSystem.spawnPopup('-1 HP', this.player.x, this.player.y - 18, '#ef476f');
            }
          }
        }

        this.camera.update(dt, this.player.x, this.player.y);
        const revealRadius = this.compass.boostTimer > 0 ? 6.2 : 4.8;
        this.fogOfWar.revealAround(this.player.x, this.player.y, revealRadius);
        this.compass.update(dt, this.player.x, this.player.y, this.treasures, interference);
        this.compassAngle = this.compass.angle;

        if (!this.player.isAlive()) {
          this.audio.play('gameOver');
          this.stateManager.transition(GAME_STATES.GAME_OVER);
          return;
        }

        if (
          this.treasures.length > 0 &&
          this.treasures.every((chest) => chest.isOpened())
        ) {
          if (this.levelNumber >= LEVELS.length) {
            this.audio.play('victory');
            this.stateManager.transition(GAME_STATES.VICTORY);
          } else {
            this.audio.play('levelClear');
            this.stateManager.transition(GAME_STATES.LEVEL_COMPLETE);
          }
        }
      },
      onRender: (ctx, _alpha, stateTime, metrics) => {
        this._renderPlayingScene(ctx, stateTime, metrics);
      },
    });

    this.stateManager.register(GAME_STATES.PAUSED, {
      onEnter: () => {
        this.inputManager.clear();
      },
      onRender: (ctx, _alpha, stateTime, metrics) => {
        this._renderPlayingScene(ctx, this.worldClock, metrics);
        this._renderOverlayCard(ctx, {
          title: 'Game Paused',
          accent: '#e2b857',
          subtitle: 'Expedition halted safely.',
          hints: ['Press P or ESC to Resume', 'Press Q to Return to Title'],
          pulse: Math.sin(stateTime * 3) * 0.5 + 0.5,
        });
      },
    });

    this.stateManager.register(GAME_STATES.LEVEL_COMPLETE, {
      onEnter: () => {
        this.inputManager.clear();
      },
      onRender: (ctx, _alpha, stateTime, metrics) => {
        this._renderPlayingScene(ctx, this.worldClock, metrics);
        this._renderOverlayCard(ctx, {
          title: `Stage ${this.levelNumber} Complete!`,
          accent: '#63d471',
          subtitle: 'All charted treasures recovered.',
          hints: ['Press ENTER for Next Stage', 'Press Q to Return to Title'],
          pulse: Math.sin(stateTime * 3) * 0.5 + 0.5,
        });
      },
    });

    this.stateManager.register(GAME_STATES.GAME_OVER, {
      onEnter: () => {
        this.inputManager.clear();
      },
      onRender: (ctx, _alpha, stateTime, metrics) => {
        this._renderPlayingScene(ctx, this.worldClock, metrics);
        this._renderOverlayCard(ctx, {
          title: 'Expedition Lost',
          accent: '#e05a47',
          subtitle: 'Your compass faded into the depths.',
          hints: ['Press ENTER or R to Retry', 'Press Q to Return to Title'],
          pulse: Math.sin(stateTime * 3) * 0.5 + 0.5,
        });
      },
    });

    this.stateManager.register(GAME_STATES.VICTORY, {
      onEnter: () => {
        this.inputManager.clear();
      },
      onRender: (ctx, _alpha, stateTime, metrics) => {
        this._renderPlayingScene(ctx, this.worldClock, metrics);
        this._renderOverlayCard(ctx, {
          title: 'Grand Victory!',
          accent: '#ffd166',
          subtitle: 'Every relic of the Treasure Compass claimed!',
          hints: ['Press ENTER to Play Again', 'Press Q to Return to Title'],
          pulse: Math.sin(stateTime * 3) * 0.5 + 0.5,
        });
      },
    });
  }

  /**
   * Starts the main GameLoop.
   */
  start() {
    this.loop.start();
  }

  /**
   * Stops the main GameLoop.
   */
  stop() {
    this.loop.stop();
  }

  /**
   * Advances simulation state for one fixed timestep.
   * @param {number} dt
   */
  update(dt) {
    this.stateManager.update(dt);
  }

  /**
   * Renders the current game state if a 2D context is attached.
   * @param {number} alpha
   * @param {{fps: number, stepCount: number, elapsedTime: number}} metrics
   */
  render(alpha, metrics) {
    if (!this.ctx) {
      return;
    }
    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.stateManager.render(this.ctx, alpha, metrics);
  }

  /**
   * Handles high-level keyboard actions for navigating game states.
   * Movement keys are read continuously from `this.inputManager`.
   *
   * @param {string} key - Normalized KeyboardEvent.key value.
   * @returns {boolean} True if an action/transition was triggered.
   */
  handleKeyDown(key) {
    const k = key.toLowerCase();
    const state = this.stateManager.currentState;

    if (k === 'm') {
      this.audio.toggleMute();
      return true;
    }

    if (state === GAME_STATES.TITLE) {
      if (k === 'enter' || k === ' ') {
        return this.stateManager.transition(GAME_STATES.PLAYING);
      }
      return false;
    }

    if (state === GAME_STATES.PLAYING) {
      if (k === 'p' || k === 'escape') {
        return this.stateManager.transition(GAME_STATES.PAUSED);
      }
      if (k === '1') {
        return this.stateManager.transition(GAME_STATES.LEVEL_COMPLETE);
      }
      if (k === '2') {
        return this.stateManager.transition(GAME_STATES.GAME_OVER);
      }
      if (k === '3') {
        return this.stateManager.transition(GAME_STATES.VICTORY);
      }
      return false;
    }

    if (state === GAME_STATES.PAUSED) {
      if (k === 'p' || k === 'escape' || k === 'enter') {
        return this.stateManager.transition(GAME_STATES.PLAYING);
      }
      if (k === 'q') {
        return this.stateManager.transition(GAME_STATES.TITLE);
      }
      return false;
    }

    if (state === GAME_STATES.LEVEL_COMPLETE) {
      if (k === 'enter' || k === ' ') {
        this.levelNumber += 1;
        return this.stateManager.transition(GAME_STATES.PLAYING);
      }
      if (k === 'q') {
        return this.stateManager.transition(GAME_STATES.TITLE);
      }
      return false;
    }

    if (state === GAME_STATES.GAME_OVER || state === GAME_STATES.VICTORY) {
      if (k === 'enter' || k === 'r' || k === ' ') {
        this.levelNumber = 1;
        this.scoreSystem.resetRun();
        return this.stateManager.transition(GAME_STATES.PLAYING);
      }
      if (k === 'q') {
        return this.stateManager.transition(GAME_STATES.TITLE);
      }
      return false;
    }

    return false;
  }

  /**
   * Triggers the explorer's directional compass-slash attack.
   * @returns {boolean}
   */
  _performPlayerAttack() {
    const res = this.combatSystem.triggerAttack(
      this.player,
      this.enemies,
      this.compass.boostTimer > 0
    );
    if (!res.triggered) return false;

    this.audio.play('slash');
    if (res.hits.length > 0) {
      this.audio.play('hit');
      this.camera.addShake(0.22);
      for (const hit of res.hits) {
        this.particles.emitHitSparks(hit.enemy.x, hit.enemy.y, '#ffd166');
        if (hit.defeated) {
          this.scoreSystem.addPoints(
            hit.enemy.points,
            hit.enemy.x,
            hit.enemy.y,
            'Defeated!',
            '#ffd166'
          );
        }
      }
      if (res.drops.length > 0) {
        this.collectibles.push(...res.drops);
      }
    }
    return true;
  }

  /**
   * Handles pointer click/tap on the canvas for quick state progression or attack.
   * @returns {boolean}
   */
  handlePointerAction() {
    if (this.stateManager.currentState === GAME_STATES.TITLE) {
      return this.stateManager.transition(GAME_STATES.PLAYING);
    }
    if (this.stateManager.currentState === GAME_STATES.PAUSED) {
      return this.stateManager.transition(GAME_STATES.PLAYING);
    }
    if (this.stateManager.currentState === GAME_STATES.PLAYING) {
      return this._performPlayerAttack();
    }
    return false;
  }

  /**
   * Draws a shared animated nautical background grid.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   */
  _drawOceanGrid(ctx, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#0d2235');
    gradient.addColorStop(1, '#163850');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    ctx.strokeStyle = 'rgba(158, 197, 214, 0.08)';
    ctx.lineWidth = 1;
    const spacing = 48;
    const drift = (time * 10) % spacing;

    for (let x = -spacing + drift; x <= CANVAS_WIDTH; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws the golden compass emblem rotated by `angle` radians.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} radius
   * @param {number} angle
   */
  _drawCompassEmblem(ctx, x, y, radius, angle) {
    ctx.save();
    ctx.translate(x, y);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13, 27, 42, 0.9)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#e2b857';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(226, 184, 87, 0.45)';
    ctx.stroke();

    ctx.rotate(angle);
    const needleLen = radius * 0.64;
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
    ctx.arc(0, 0, radius * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = '#e2b857';
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders the Title screen.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} stateTime
   * @param {{fps: number}} [metrics]
   */
  _renderTitleScreen(ctx, stateTime, metrics) {
    this._drawOceanGrid(ctx, stateTime);

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2 - 42;

    this._drawCompassEmblem(ctx, cx, cy, 74, this.compassAngle);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8e6b8';
    ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(GAME_TITLE, cx, cy + 130);

    const pulseAlpha = 0.65 + 0.35 * Math.sin(stateTime * 3.5);
    ctx.fillStyle = `rgba(226, 184, 87, ${pulseAlpha.toFixed(2)})`;
    ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press ENTER or Click to Start Adventure', cx, cy + 174);

    this._drawStatusBar(ctx, metrics);
  }

  /**
   * Renders the non-overlapping top HUD strip during active gameplay.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawTopHud(ctx) {
    const tileCoords = this.tileMap.worldToTile(this.player.x, this.player.y);
    const currentTile = this.tileMap.getTile(tileCoords.col, tileCoords.row);
    const tileDef = getTileDef(currentTile);

    ctx.save();
    ctx.fillStyle = 'rgba(9, 17, 30, 0.92)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, TOP_HUD_HEIGHT);

    ctx.strokeStyle = 'rgba(226, 184, 87, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, TOP_HUD_HEIGHT - 0.5);
    ctx.lineTo(CANVAS_WIDTH, TOP_HUD_HEIGHT - 0.5);
    ctx.stroke();

    const foundCount = this.treasures.filter((t) => t.isOpened()).length;
    const totalCount = this.treasures.length;

    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#f8e6b8';
    ctx.textAlign = 'left';
    ctx.fillText(
      `HP ${this.player.hp}/${this.player.maxHp} · Stage ${this.levelNumber} · Score ${this.scoreSystem.score} · Treasures ${foundCount}/${totalCount}`,
      16,
      19
    );

    const distLabel = Number.isFinite(this.compass.distance)
      ? `${Math.round(this.compass.distance / 48)}m`
      : '0m';

    ctx.textAlign = 'right';
    ctx.fillStyle = this.compass.getTemperatureColor();
    ctx.fillText(
      `Compass: ${this.compass.temperature} (${distLabel})`,
      CANVAS_WIDTH - 48,
      19
    );

    this._drawCompassEmblem(ctx, CANVAS_WIDTH - 22, TOP_HUD_HEIGHT / 2, 11, this.compassAngle);
    ctx.restore();
    void tileDef;
  }

  /**
   * Renders the Phase 4 tilemap world, explorer, top HUD, and bottom status bar.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} stateTime
   * @param {{fps: number}} [metrics]
   */
  _renderPlayingScene(ctx, stateTime, metrics) {
    this._drawTopHud(ctx);

    const viewRect = this.camera.getViewRect();
    const offset = this.camera.getRenderOffset();

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, TOP_HUD_HEIGHT, CANVAS_WIDTH, this.viewportHeight);
    ctx.clip();
    ctx.fillStyle = this.levelConfig?.backdropColor ?? '#13405e';
    ctx.fillRect(0, TOP_HUD_HEIGHT, CANVAS_WIDTH, this.viewportHeight);
    ctx.translate(offset.x, TOP_HUD_HEIGHT + offset.y);

    this.tileMap.render(ctx, this.worldClock, viewRect);
    for (const gate of this.gates) {
      gate.render(ctx);
    }
    for (const hazard of this.hazards) {
      hazard.render(ctx);
    }
    for (const chest of this.treasures) {
      const nearby = !chest.isOpened() && chest.isInRange(this.player.x, this.player.y);
      chest.render(ctx, this.worldClock, nearby);
    }
    for (const item of this.collectibles) {
      item.render(ctx, this.worldClock);
    }
    for (const enemy of this.enemies) {
      enemy.render(ctx);
    }
    this.player.render(ctx);
    this.combatSystem.render(ctx);
    this.particles.render(ctx);
    this.fogOfWar.render(ctx, viewRect);
    this.scoreSystem.renderPopups(ctx);
    ctx.restore();

    void stateTime;
    this._drawStatusBar(ctx, metrics);
  }

  /**
   * Renders a centered modal card for Pause, Level Complete, Game Over, and Victory.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{title: string, accent: string, subtitle: string, hints: string[], pulse: number}} card
   */
  _renderOverlayCard(ctx, card) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 15, 25, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const w = 460;
    const h = 230;
    const x = (CANVAS_WIDTH - w) / 2;
    const y = (CANVAS_HEIGHT - h) / 2;

    ctx.fillStyle = 'rgba(13, 27, 42, 0.95)';
    ctx.strokeStyle = card.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = card.accent;
    ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(card.title, CANVAS_WIDTH / 2, y + 66);

    ctx.fillStyle = '#d8dee9';
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(card.subtitle, CANVAS_WIDTH / 2, y + 106);

    ctx.fillStyle = `rgba(248, 230, 184, ${(0.72 + 0.28 * card.pulse).toFixed(2)})`;
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    card.hints.forEach((hint, idx) => {
      ctx.fillText(hint, CANVAS_WIDTH / 2, y + 152 + idx * 28);
    });

    ctx.restore();
  }

  /**
   * Draws a lightweight diagnostics strip at the bottom of the canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{fps: number, elapsedTime: number}} [metrics]
   */
  _drawStatusBar(ctx, metrics) {
    const viewport = this.getViewport();
    const sizeText = viewport
      ? `${viewport.displayWidth}x${viewport.displayHeight} @ ${viewport.dpr}x`
      : `${CANVAS_WIDTH}x${CANVAS_HEIGHT}`;
    const fpsText = metrics ? `${metrics.fps} FPS` : '-- FPS';
    const posText =
      this.stateManager.currentState === GAME_STATES.PLAYING
        ? ` · Pos (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`
        : '';

    ctx.save();
    ctx.fillStyle = 'rgba(9, 17, 30, 0.92)';
    ctx.fillRect(0, CANVAS_HEIGHT - STATUS_BAR_HEIGHT, CANVAS_WIDTH, STATUS_BAR_HEIGHT);

    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9ec5d6';
    ctx.textAlign = 'left';
    ctx.fillText(
      `${GAME_TITLE} v${GAME_VERSION} · State: ${this.stateManager.currentState}${posText}`,
      16,
      CANVAS_HEIGHT - 11
    );

    ctx.textAlign = 'right';
    ctx.fillText(
      `Logical 960x540 (16:9) · Viewport ${sizeText} · ${fpsText}`,
      CANVAS_WIDTH - 16,
      CANVAS_HEIGHT - 11
    );
    ctx.restore();
  }
}
