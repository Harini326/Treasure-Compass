import { TILE_SIZE } from '../config/constants.js';

/**
 * Tile-backed Fog of War and exploration memory system.
 * Tracks UNSEEN (0), EXPLORED (1), and currently VISIBLE (2) tiles.
 */

export const FOG_STATES = Object.freeze({
  UNSEEN: 0,
  EXPLORED: 1,
  VISIBLE: 2,
});

export class FogOfWar {
  /**
   * @param {Object} options
   * @param {number} options.cols
   * @param {number} options.rows
   * @param {number} [options.tileSize]
   */
  constructor({ cols, rows, tileSize = TILE_SIZE }) {
    this.cols = cols;
    this.rows = rows;
    this.tileSize = tileSize;
    this.grid = new Uint8Array(cols * rows);
    this.exploredCount = 0;
  }

  /**
   * Resets all tiles to UNSEEN.
   */
  reset() {
    this.grid.fill(FOG_STATES.UNSEEN);
    this.exploredCount = 0;
  }

  /**
   * Gets visibility state at `(col, row)`.
   * @param {number} col
   * @param {number} row
   * @returns {number}
   */
  getState(col, row) {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return FOG_STATES.UNSEEN;
    }
    return this.grid[row * this.cols + col];
  }

  /**
   * Returns `0..1` fraction of the map explored so far.
   * @returns {number}
   */
  getExploredRatio() {
    const total = this.cols * this.rows;
    return total > 0 ? this.exploredCount / total : 0;
  }

  /**
   * Clears fog within `radiusTiles` around world position `(worldX, worldY)`.
   * Previously visible tiles transition to EXPLORED memory.
   *
   * @param {number} worldX
   * @param {number} worldY
   * @param {number} [radiusTiles]
   */
  revealAround(worldX, worldY, radiusTiles = 4.6) {
    for (let i = 0; i < this.grid.length; i += 1) {
      if (this.grid[i] === FOG_STATES.VISIBLE) {
        this.grid[i] = FOG_STATES.EXPLORED;
      }
    }

    const centerCol = worldX / this.tileSize;
    const centerRow = worldY / this.tileSize;
    const rCeil = Math.ceil(radiusTiles);

    const minCol = Math.max(0, Math.floor(centerCol - rCeil));
    const maxCol = Math.min(this.cols - 1, Math.floor(centerCol + rCeil));
    const minRow = Math.max(0, Math.floor(centerRow - rCeil));
    const maxRow = Math.min(this.rows - 1, Math.floor(centerRow + rCeil));
    const rSq = radiusTiles * radiusTiles;

    for (let row = minRow; row <= maxRow; row += 1) {
      for (let col = minCol; col <= maxCol; col += 1) {
        const dx = col + 0.5 - centerCol;
        const dy = row + 0.5 - centerRow;
        if (dx * dx + dy * dy <= rSq) {
          const idx = row * this.cols + col;
          if (this.grid[idx] === FOG_STATES.UNSEEN) {
            this.exploredCount += 1;
          }
          this.grid[idx] = FOG_STATES.VISIBLE;
        }
      }
    }
  }

  /**
   * Renders exploration fog over visible viewport tiles.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ x: number, y: number, width: number, height: number }} [viewRect]
   */
  render(ctx, viewRect = null) {
    const startCol = viewRect ? Math.max(0, Math.floor(viewRect.x / this.tileSize)) : 0;
    const endCol = viewRect
      ? Math.min(this.cols - 1, Math.floor((viewRect.x + viewRect.width) / this.tileSize))
      : this.cols - 1;
    const startRow = viewRect ? Math.max(0, Math.floor(viewRect.y / this.tileSize)) : 0;
    const endRow = viewRect
      ? Math.min(this.rows - 1, Math.floor((viewRect.y + viewRect.height) / this.tileSize))
      : this.rows - 1;

    ctx.save();
    for (let row = startRow; row <= endRow; row += 1) {
      for (let col = startCol; col <= endCol; col += 1) {
        const state = this.grid[row * this.cols + col];
        if (state === FOG_STATES.VISIBLE) continue;

        ctx.fillStyle =
          state === FOG_STATES.UNSEEN
            ? 'rgba(7, 14, 24, 0.78)'
            : 'rgba(7, 14, 24, 0.34)';
        ctx.fillRect(
          col * this.tileSize,
          row * this.tileSize,
          this.tileSize,
          this.tileSize
        );
      }
    }
    ctx.restore();
  }
}
