import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_STATES,
  GAME_TITLE,
  GAME_VERSION,
  STATUS_BAR_HEIGHT,
} from '../config/constants.js';
import { Player } from '../entities/Player.js';
import { GameLoop } from './GameLoop.js';
import { InputManager } from './InputManager.js';
import { StateManager } from './StateManager.js';

/**
 * Top-level game coordinator connecting the fixed-timestep GameLoop,
 * StateManager, InputManager, Player entity, and Canvas 2D rendering.
 */
export class Game {
  /**
   * @param {Object} [options]
   * @param {CanvasRenderingContext2D | null} [options.ctx] - 2D context for rendering (optional in headless tests).
   * @param {() => {displayWidth: number, displayHeight: number, dpr: number} | null} [options.getViewport]
   * @param {InputManager} [options.inputManager] - Optional shared InputManager instance.
   * @param {Object} [options.loopOptions] - Optional overrides forwarded to GameLoop.
   */
  constructor({
    ctx = null,
    getViewport = () => null,
    inputManager = new InputManager(),
    loopOptions = {},
  } = {}) {
    this.ctx = ctx;
    this.getViewport = getViewport;
    this.inputManager = inputManager;
    this.stateManager = new StateManager(GAME_STATES.TITLE);
    this.compassAngle = 0;
    this.worldClock = 0;
    this.levelNumber = 1;

    this.playBounds = Object.freeze({
      minX: 0,
      minY: 0,
      maxX: CANVAS_WIDTH,
      maxY: CANVAS_HEIGHT - STATUS_BAR_HEIGHT,
    });

    this.player = new Player({
      x: this.playBounds.maxX / 2,
      y: this.playBounds.maxY / 2,
    });

    this._registerStates();

    this.loop = new GameLoop({
      onUpdate: (dt) => this.update(dt),
      onRender: (alpha, metrics) => this.render(alpha, metrics),
      ...loopOptions,
    });
  }

  /**
   * Centers the player inside the playable arena.
   */
  _resetPlayerPosition() {
    this.player.reset(
      (this.playBounds.minX + this.playBounds.maxX) / 2,
      (this.playBounds.minY + this.playBounds.maxY) / 2
    );
  }

  /**
   * Registers all six core game states and their update/render handlers.
   */
  _registerStates() {
    this.stateManager.register(GAME_STATES.TITLE, {
      onEnter: () => {
        this.levelNumber = 1;
        this.inputManager.clear();
        this._resetPlayerPosition();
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
        // Preserve player position when resuming from PAUSED; reset for new stages/runs
        if (fromState !== GAME_STATES.PAUSED) {
          this._resetPlayerPosition();
        }
      },
      onExit: () => {
        this.inputManager.clear();
      },
      onUpdate: (dt) => {
        this.worldClock += dt;
        const moveInput = this.inputManager.getMovementVector();
        this.player.update(dt, moveInput, this.playBounds);
        this.compassAngle = this.player.facingAngle + Math.PI / 2;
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
   * Handles pointer click/tap on the canvas for quick state progression.
   * @returns {boolean}
   */
  handlePointerAction() {
    if (this.stateManager.currentState === GAME_STATES.TITLE) {
      return this.stateManager.transition(GAME_STATES.PLAYING);
    }
    if (this.stateManager.currentState === GAME_STATES.PAUSED) {
      return this.stateManager.transition(GAME_STATES.PLAYING);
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
   * Renders the Phase 3 playable arena with the explorer, floor grid,
   * boundary frame, and controls banner.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} stateTime
   * @param {{fps: number}} [metrics]
   */
  _renderPlayingScene(ctx, stateTime, metrics) {
    const playW = this.playBounds.maxX - this.playBounds.minX;
    const playH = this.playBounds.maxY - this.playBounds.minY;

    // Sandy exploration ground inside playable bounds
    const floorGrad = ctx.createLinearGradient(0, 0, 0, playH);
    floorGrad.addColorStop(0, '#d8c08e');
    floorGrad.addColorStop(1, '#c3a46b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 0, playW, playH);

    // Subtle tile reference grid to highlight smooth movement speed
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 68, 34, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 48; x < playW; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, playH);
      ctx.stroke();
    }
    for (let y = 48; y < playH; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(playW, y);
      ctx.stroke();
    }

    // Playable boundary frame
    ctx.strokeStyle = '#5c4422';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, playW - 4, playH - 4);

    // Center compass rose watermark on the sand
    ctx.strokeStyle = 'rgba(92, 68, 34, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(playW / 2, playH / 2, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Render explorer entity
    this.player.render(ctx);

    // Top-left stage & controls pill
    ctx.save();
    ctx.fillStyle = 'rgba(13, 27, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(12, 12, 390, 34, 8);
    ctx.fill();
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#f8e6b8';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Stage ${this.levelNumber} · WASD / Arrows: Move · P / ESC: Pause`,
      24,
      33
    );

    // Top-right mini directional compass readout
    this._drawCompassEmblem(ctx, playW - 36, 36, 22, this.compassAngle);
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
    ctx.fillStyle = 'rgba(9, 17, 30, 0.85)';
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
