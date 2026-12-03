/**
 * Expanded multi-screen starter island layout for camera follow, exploration & treasure digging.
 *
 * Dimensions: 32 columns × 18 rows (1536 × 864 logical pixels at 48px/tile).
 * Legend:
 *   ~ = Water (solid)      . = Sand (walkable)     , = Grass (walkable)
 *   : = Stone Trail (+12%) m = Mud (slow 65%)      # = Ruin Wall (solid)
 *   T = Palm Tree (solid)  O = Boulder (solid)     P = Player Spawn (on sand)
 *   X = Buried Treasure Spot (on sand)
 */
export const STARTER_ISLAND_LAYOUT = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~..X....~~~~~~~~.....X.~~~~~',
  '~~~...T,,,....~~~~....,,O....~~~',
  '~~..,,,,,,,,...~~...,,,,,,,...~~',
  '~..,,,P:::,,,,....,,,::##:,,...~',
  '~..,,,.:##:,,,....,,,::##:,,O..~',
  '~..,T..:##:,,,,,..,,,:,,,,T:...~',
  '~~.....::::,,,,mmmm,,,:::::...~~',
  '~~~..O..,,,,..mmmmmm..,,,,..T~~~',
  '~~~.....,,,,..mmmmmm..,,,,...~~~',
  '~~..,,,::::,,,,mmmm,,,:::::...~~',
  '~..,,,.:##:,,,......,,,T..::,..~',
  '~..T,,.:##:,,,..OO..,,,##.::,..~',
  '~..,,,.::::,,,......,,,##.::,..~',
  '~~...,,,,,,,...~~...,,,,,,,...~~',
  '~~~....O,,....~~~~....T,,....~~~',
  '~~~~~.......~~~~~~~~...X...~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
];
