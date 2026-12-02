/**
 * Starter island tilemap layout for Phase 4 world & collision exploration.
 *
 * Dimensions: 20 columns × 10 rows (960 × 480 logical pixels at 48px/tile).
 * Legend:
 *   ~ = Water (solid)      . = Sand (walkable)     , = Grass (walkable)
 *   : = Stone Trail (+12%) m = Mud (slow 65%)      # = Ruin Wall (solid)
 *   T = Palm Tree (solid)  O = Boulder (solid)     P = Player Spawn (on sand)
 */
export const STARTER_ISLAND_LAYOUT = [
  '~~~~~~........~~~~~~',
  '~~~..T..,,,,..O..~~~',
  '~~..,,,..##..,,,..~~',
  '~..,P::..##..::,,..~',
  '~..,.:,,,,,,,,.:,..~',
  '~..O.:,,mmm,,,.:,..~',
  '~~..,:::,,,:::,,..~~',
  '~~~...T..##..T...~~~',
  '~~~~.....##..O..~~~~',
  '~~~~~~........~~~~~~',
];
