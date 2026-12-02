/**
 * Core configuration constants for Treasure Compass.
 * Centralizes display dimensions, tile metrics, simulation timing, and game states.
 */

export const GAME_TITLE = 'Treasure Compass';
export const GAME_VERSION = '0.1.0';

/** Logical internal canvas resolution (16:9 widescreen). */
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const ASPECT_RATIO = CANVAS_WIDTH / CANVAS_HEIGHT;

/** Square tile size in logical world pixels. */
export const TILE_SIZE = 48;

/** Fixed-timestep simulation timing constants. */
export const TARGET_FPS = 60;
export const FIXED_TIME_STEP = 1 / TARGET_FPS;
export const MAX_FRAME_DELTA = 0.1;
export const MAX_STEPS_PER_FRAME = 5;

/** Canonical game screen states managed by StateManager. */
export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});
