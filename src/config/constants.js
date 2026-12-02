/**
 * Core configuration constants for Treasure Compass.
 * Centralizes display dimensions, tile metrics, simulation timing,
 * player movement tuning, and game states.
 */

export const GAME_TITLE = 'Treasure Compass';
export const GAME_VERSION = '0.1.0';

/** Logical internal canvas resolution (16:9 widescreen). */
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const ASPECT_RATIO = CANVAS_WIDTH / CANVAS_HEIGHT;
export const TOP_HUD_HEIGHT = 30;
export const STATUS_BAR_HEIGHT = 30;

/** Square tile size in logical world pixels. */
export const TILE_SIZE = 48;

/** Fixed-timestep simulation timing constants. */
export const TARGET_FPS = 60;
export const FIXED_TIME_STEP = 1 / TARGET_FPS;
export const MAX_FRAME_DELTA = 0.1;
export const MAX_STEPS_PER_FRAME = 5;

/** Player movement tuning (logical pixels & seconds). */
export const PLAYER_SIZE = 32;
export const PLAYER_SPEED = 220;
export const PLAYER_ACCELERATION = 1900;
export const PLAYER_FRICTION = 1700;

/** Canonical game screen states managed by StateManager. */
export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});
