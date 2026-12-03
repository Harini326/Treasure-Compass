import { TILE_SIZE } from '../config/constants.js';
import { drawAnimatedTreeTile } from '../graphics/SpritePainter.js';
import { getTileDef, SYMBOL_TO_TILE, TILE_TYPES } from './tiles.js';

/**
 * Grid-based 2D tilemap representing terrain and solid obstacles.
 * Parses human-readable ASCII layouts, provides fast broad-phase solid tile
 * queries for collision detection, and renders terrain/obstacles to Canvas 2D.
 */
export class TileMap {
  /**
   * @param {Object} options
   * @param {string[][]} options.grid - 2D array `[row][col]` of TILE_TYPES values.
   * @param {number} [options.tileSize] - Square tile size in world pixels.
   * @param {{ x: number, y: number }} [options.spawnPoint] - Default player spawn in world px.
   */
  constructor({
    grid,
    tileSize = TILE_SIZE,
    spawnPoint = null,
    treasureSpots = [],
    itemSpots = [],
    hazardSpots = [],
    gateSpots = [],
    enemySpots = [],
  }) {
    if (!Array.isArray(grid) || grid.length === 0 || grid[0].length === 0) {
      throw new Error('TileMap requires a non-empty 2D grid.');
    }

    this.grid = grid;
    this.rows = grid.length;
    this.cols = grid[0].length;
    this.tileSize = tileSize;
    this.width = this.cols * this.tileSize;
    this.height = this.rows * this.tileSize;

    this.bounds = Object.freeze({
      minX: 0,
      minY: 0,
      maxX: this.width,
      maxY: this.height,
    });

    this.spawnPoint = spawnPoint ?? this.tileToWorldCenter(
      Math.floor(this.cols / 2),
      Math.floor(this.rows / 2)
    );
    this.treasureSpots = treasureSpots;
    this.itemSpots = itemSpots;
    this.hazardSpots = hazardSpots;
    this.gateSpots = gateSpots;
    this.enemySpots = enemySpots;
  }

  /**
   * Parses an array of equal-length ASCII strings into a TileMap instance.
   * `'P'` = spawn, `'X'` = treasure chest, `'c/g/s/h/k'` = items,
   * `'^'` = spike trap, `'R'` = rolling hazard, `'L'` = locked gate,
   * `'E'` = scout enemy, `'S'` = shadow stalker, `'C'` = cursed totem.
   *
   * @param {string[]} rows - ASCII map layout strings.
   * @param {number} [tileSize]
   * @returns {TileMap}
   */
  static fromAscii(rows, tileSize = TILE_SIZE) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error('TileMap.fromAscii requires at least one row.');
    }

    const expectedCols = rows[0].length;
    let spawnTile = null;
    const treasureSpots = [];
    const itemSpots = [];
    const hazardSpots = [];
    const gateSpots = [];
    const enemySpots = [];
    const itemMap = { c: 'COIN', g: 'GEM', s: 'SHARD', h: 'POTION', k: 'KEY' };
    const enemyMap = { E: 'SCOUT', S: 'STALKER', C: 'TOTEM' };

    const grid = rows.map((line, r) => {
      if (line.length !== expectedCols) {
        throw new Error(
          `Map row ${r} has length ${line.length}, expected ${expectedCols}.`
        );
      }
      const rowTiles = [];
      for (let c = 0; c < line.length; c += 1) {
        const ch = line[c];
        const cx = (c + 0.5) * tileSize;
        const cy = (r + 0.5) * tileSize;
        if (ch === 'P') {
          spawnTile = { col: c, row: r };
          rowTiles.push(TILE_TYPES.SAND);
        } else if (ch === 'X') {
          treasureSpots.push({ col: c, row: r, x: cx, y: cy });
          rowTiles.push(TILE_TYPES.SAND);
        } else if (itemMap[ch]) {
          itemSpots.push({ col: c, row: r, x: cx, y: cy, type: itemMap[ch] });
          rowTiles.push(TILE_TYPES.GRASS);
        } else if (ch === '^' || ch === 'R') {
          hazardSpots.push({
            col: c,
            row: r,
            x: cx,
            y: cy,
            type: ch === '^' ? 'SPIKE' : 'ROLLING',
          });
          rowTiles.push(TILE_TYPES.PATH);
        } else if (ch === 'L') {
          gateSpots.push({ col: c, row: r, x: cx, y: cy });
          rowTiles.push(TILE_TYPES.PATH);
        } else if (enemyMap[ch]) {
          enemySpots.push({ col: c, row: r, x: cx, y: cy, type: enemyMap[ch] });
          rowTiles.push(TILE_TYPES.GRASS);
        } else {
          rowTiles.push(SYMBOL_TO_TILE[ch] ?? TILE_TYPES.WATER);
        }
      }
      return rowTiles;
    });

    const spawnPoint = spawnTile
      ? {
          x: (spawnTile.col + 0.5) * tileSize,
          y: (spawnTile.row + 0.5) * tileSize,
        }
      : null;

    return new TileMap({
      grid,
      tileSize,
      spawnPoint,
      treasureSpots,
      itemSpots,
      hazardSpots,
      gateSpots,
      enemySpots,
    });
  }

  /**
   * Checks whether `(col, row)` is within valid grid indices.
   * @param {number} col
   * @param {number} row
   * @returns {boolean}
   */
  inBounds(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  /**
   * Returns the tile type at `(col, row)`, treating out-of-bounds as solid WATER.
   * @param {number} col
   * @param {number} row
   * @returns {string}
   */
  getTile(col, row) {
    if (!this.inBounds(col, row)) {
      return TILE_TYPES.WATER;
    }
    return this.grid[row][col];
  }

  /**
   * Returns true if the tile at `(col, row)` blocks movement.
   * @param {number} col
   * @param {number} row
   * @returns {boolean}
   */
  isSolidTile(col, row) {
    return getTileDef(this.getTile(col, row)).solid;
  }

  /**
   * Checks whether an unobstructed line of sight exists between `(x1, y1)` and `(x2, y2)`.
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @returns {boolean}
   */
  hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= 1) return true;

    const step = Math.max(8, this.tileSize / 3);
    const steps = Math.ceil(dist / step);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const sx = x1 + dx * t;
      const sy = y1 + dy * t;
      const { col, row } = this.worldToTile(sx, sy);
      if (this.isSolidTile(col, row)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Converts world pixel coordinates to `{ col, row }` grid indices.
   * @param {number} worldX
   * @param {number} worldY
   * @returns {{ col: number, row: number }}
   */
  worldToTile(worldX, worldY) {
    return {
      col: Math.floor(worldX / this.tileSize),
      row: Math.floor(worldY / this.tileSize),
    };
  }

  /**
   * Returns the center world pixel coordinates of tile `(col, row)`.
   * @param {number} col
   * @param {number} row
   * @returns {{ x: number, y: number }}
   */
  tileToWorldCenter(col, row) {
    return {
      x: (col + 0.5) * this.tileSize,
      y: (row + 0.5) * this.tileSize,
    };
  }

  /**
   * Returns the movement speed multiplier for the terrain beneath `(worldX, worldY)`.
   * @param {number} worldX
   * @param {number} worldY
   * @returns {number}
   */
  getSpeedMultiplierAt(worldX, worldY) {
    const { col, row } = this.worldToTile(worldX, worldY);
    const def = getTileDef(this.getTile(col, row));
    return def.solid ? 1.0 : def.speedMultiplier;
  }

  /**
   * Collects world-space rectangles for every solid tile overlapping `rect`.
   *
   * @param {{ x: number, y: number, width: number, height: number }} rect
   * @returns {Array<{ x: number, y: number, width: number, height: number, col: number, row: number, type: string }>}
   */
  getSolidRectsInBounds(rect) {
    const startCol = Math.floor(rect.x / this.tileSize);
    const endCol = Math.floor((rect.x + rect.width - 0.0001) / this.tileSize);
    const startRow = Math.floor(rect.y / this.tileSize);
    const endRow = Math.floor((rect.y + rect.height - 0.0001) / this.tileSize);

    const solids = [];
    for (let row = startRow; row <= endRow; row += 1) {
      for (let col = startCol; col <= endCol; col += 1) {
        const type = this.getTile(col, row);
        if (getTileDef(type).solid) {
          solids.push({
            x: col * this.tileSize,
            y: row * this.tileSize,
            width: this.tileSize,
            height: this.tileSize,
            col,
            row,
            type,
          });
        }
      }
    }
    return solids;
  }

  /**
   * Renders the tilemap onto the Canvas 2D context.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [time] - Elapsed world clock in seconds for subtle water shimmer.
   * @param {{ x: number, y: number, width: number, height: number }} [viewRect]
   */
  render(ctx, time = 0, viewRect = null) {
    const startCol = viewRect
      ? Math.max(0, Math.floor(viewRect.x / this.tileSize))
      : 0;
    const endCol = viewRect
      ? Math.min(this.cols - 1, Math.floor((viewRect.x + viewRect.width) / this.tileSize))
      : this.cols - 1;
    const startRow = viewRect
      ? Math.max(0, Math.floor(viewRect.y / this.tileSize))
      : 0;
    const endRow = viewRect
      ? Math.min(this.rows - 1, Math.floor((viewRect.y + viewRect.height) / this.tileSize))
      : this.rows - 1;

    for (let row = startRow; row <= endRow; row += 1) {
      for (let col = startCol; col <= endCol; col += 1) {
        this._drawTile(ctx, col, row, this.grid[row][col], time);
      }
    }
  }

  /**
   * Draws an individual terrain or obstacle tile at `(col, row)`.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} col
   * @param {number} row
   * @param {string} type
   * @param {number} time
   */
  _drawTile(ctx, col, row, type, time) {
    const s = this.tileSize;
    const x = col * s;
    const y = row * s;
    const def = getTileDef(type);

    // Base ground fill
    ctx.fillStyle = def.baseColor;
    ctx.fillRect(x, y, s, s);

    if (type === TILE_TYPES.WATER) {
      const waveShift = Math.sin(time * 2.2 + col * 0.7 + row * 0.5) * 3;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + s * 0.35 + waveShift);
      ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.25 + waveShift, x + s - 8, y + s * 0.35 + waveShift);
      ctx.moveTo(x + 12, y + s * 0.72 - waveShift * 0.7);
      ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.62 - waveShift * 0.7, x + s - 12, y + s * 0.72 - waveShift * 0.7);
      ctx.stroke();
      return;
    }

    if (type === TILE_TYPES.SAND || type === TILE_TYPES.GRASS) {
      // Subtle organic speckles for visual texture
      ctx.fillStyle = def.accentColor;
      const seed = (col * 17 + row * 31) % 7;
      ctx.fillRect(x + 8 + seed * 3, y + 10 + seed * 2, 4, 3);
      ctx.fillRect(x + s - 16 - seed * 2, y + s - 14 - seed, 5, 3);
      return;
    }

    if (type === TILE_TYPES.PATH) {
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, s * 0.42, s * 0.42, 4);
      ctx.roundRect(x + s * 0.52, y + 6, s * 0.4, s * 0.38, 4);
      ctx.roundRect(x + 6, y + s * 0.52, s * 0.38, s * 0.4, 4);
      ctx.roundRect(x + s * 0.5, y + s * 0.5, s * 0.42, s * 0.42, 4);
      ctx.fill();
      return;
    }

    if (type === TILE_TYPES.MUD) {
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.ellipse(x + s * 0.36, y + s * 0.42, 10, 6, 0.2, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.66, y + s * 0.68, 9, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (type === TILE_TYPES.WALL) {
      // Carved stone block with bevel highlight & mortar lines
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = '#747d8c';
      ctx.fillRect(x + 4, y + 4, s - 8, 6);
      ctx.strokeStyle = '#2f3542';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + s * 0.5);
      ctx.lineTo(x + s - 4, y + s * 0.5);
      ctx.stroke();
      return;
    }

    if (type === TILE_TYPES.ROCK) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x + s * 0.5, y + s * 0.72, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + s - 12);
      ctx.lineTo(x + 14, y + 14);
      ctx.lineTo(x + s * 0.55, y + 9);
      ctx.lineTo(x + s - 10, y + 18);
      ctx.lineTo(x + s - 9, y + s - 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#95a5a6';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 16);
      ctx.lineTo(x + s * 0.54, y + 11);
      ctx.lineTo(x + s * 0.64, y + 22);
      ctx.lineTo(x + 18, y + 24);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (type === TILE_TYPES.TREE) {
      const sway = Math.sin(time * 1.8 + col * 0.9 + row * 0.4) * 1.8;
      drawAnimatedTreeTile(ctx, x, y, s, sway, def.accentColor);
    }
  }
}
