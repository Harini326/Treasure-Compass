/**
 * Core configuration constants for Treasure Compass.
 * Centralizes display dimensions, tile metrics, and game metadata.
 */

export const GAME_TITLE = 'Treasure Compass';
export const GAME_VERSION = '0.1.0';

/** Logical internal canvas resolution (16:9 widescreen). */
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

/** Square tile size in logical world pixels. */
export const TILE_SIZE = 48;

/** Target simulation update rate in frames per second. */
export const TARGET_FPS = 60;
export const FIXED_TIME_STEP = 1 / TARGET_FPS;
