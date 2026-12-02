/**
 * Terrain and obstacle tile definitions for Treasure Compass.
 * Centralizes tile IDs, ASCII map symbols, walkability, speed modifiers, and colors.
 */

export const TILE_TYPES = Object.freeze({
  WATER: 'WATER',
  SAND: 'SAND',
  GRASS: 'GRASS',
  PATH: 'PATH',
  WALL: 'WALL',
  TREE: 'TREE',
  ROCK: 'ROCK',
  MUD: 'MUD',
});

/**
 * Metadata table for each tile type.
 * `solid: true` tiles block entity movement; `speedMultiplier` scales movement speed.
 */
export const TILE_DEFS = Object.freeze({
  [TILE_TYPES.WATER]: Object.freeze({
    type: TILE_TYPES.WATER,
    symbol: '~',
    solid: true,
    speedMultiplier: 0,
    baseColor: '#1a5276',
    accentColor: '#2e86c1',
    label: 'Deep Water',
  }),
  [TILE_TYPES.SAND]: Object.freeze({
    type: TILE_TYPES.SAND,
    symbol: '.',
    solid: false,
    speedMultiplier: 1.0,
    baseColor: '#d9c08c',
    accentColor: '#cbb079',
    label: 'Coastal Sand',
  }),
  [TILE_TYPES.GRASS]: Object.freeze({
    type: TILE_TYPES.GRASS,
    symbol: ',',
    solid: false,
    speedMultiplier: 1.0,
    baseColor: '#6da34d',
    accentColor: '#588b3b',
    label: 'Island Grass',
  }),
  [TILE_TYPES.PATH]: Object.freeze({
    type: TILE_TYPES.PATH,
    symbol: ':',
    solid: false,
    speedMultiplier: 1.12,
    baseColor: '#b99c6b',
    accentColor: '#9f8252',
    label: 'Stone Trail',
  }),
  [TILE_TYPES.WALL]: Object.freeze({
    type: TILE_TYPES.WALL,
    symbol: '#',
    solid: true,
    speedMultiplier: 0,
    baseColor: '#5d6570',
    accentColor: '#434a54',
    label: 'Ruin Wall',
  }),
  [TILE_TYPES.TREE]: Object.freeze({
    type: TILE_TYPES.TREE,
    symbol: 'T',
    solid: true,
    speedMultiplier: 0,
    baseColor: '#6da34d',
    accentColor: '#2e6f40',
    label: 'Palm Tree',
  }),
  [TILE_TYPES.ROCK]: Object.freeze({
    type: TILE_TYPES.ROCK,
    symbol: 'O',
    solid: true,
    speedMultiplier: 0,
    baseColor: '#d9c08c',
    accentColor: '#7f8c8d',
    label: 'Boulder',
  }),
  [TILE_TYPES.MUD]: Object.freeze({
    type: TILE_TYPES.MUD,
    symbol: 'm',
    solid: false,
    speedMultiplier: 0.65,
    baseColor: '#7d6044',
    accentColor: '#634930',
    label: 'Bog Mud',
  }),
});

/** Reverse lookup from ASCII map symbol to tile type. */
export const SYMBOL_TO_TILE = Object.freeze(
  Object.values(TILE_DEFS).reduce((acc, def) => {
    acc[def.symbol] = def.type;
    return acc;
  }, {})
);

/**
 * Returns the tile metadata for a tile type, defaulting safely to WATER.
 * @param {string} type
 * @returns {typeof TILE_DEFS[keyof typeof TILE_DEFS]}
 */
export function getTileDef(type) {
  return TILE_DEFS[type] ?? TILE_DEFS[TILE_TYPES.WATER];
}
