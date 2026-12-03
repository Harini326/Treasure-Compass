/**
 * Expanded multi-screen starter island layout for camera follow, exploration,
 * treasure digging, collectibles, hazards, and enemy patrols.
 *
 * Dimensions: 32 columns × 18 rows (1536 × 864 logical pixels at 48px/tile).
 * Legend:
 *   ~ = Water (solid)      . = Sand (walkable)     , = Grass (walkable)
 *   : = Stone Trail (+12%) m = Mud (slow 65%)      # = Ruin Wall (solid)
 *   T = Palm Tree (solid)  O = Boulder (solid)     P = Player Spawn
 *   X = Buried Treasure    c = Coin   g = Gem      s = Compass Shard  h = Potion
 *   ^ = Spike Trap         E = Scout Enemy         C = Cursed Totem
 */
export const STARTER_ISLAND_LAYOUT = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~..X....~~~~~~~~.....X.~~~~~',
  '~~~...T,c,....~~~~....,,O....~~~',
  '~~..,,,,,,,,...~~...,,g,,,,...~~',
  '~..,,,P:::,,,,....,,,::##:,,...~',
  '~..,,,.:##:,,,....,,,::##:,,O..~',
  '~..,T..:##:,,,,,..,,,:,,,,T:...~',
  '~~.....::::,,s,mmmm,,,::^::...~~',
  '~~~..O..,,,,..mmmmmm..,E,,..T~~~',
  '~~~.....,,c,..mmmmmm..,,,,...~~~',
  '~~..,,,::::,,,,mmmm,,,:::::...~~',
  '~..,,,.:##:,,,......,,,T..::,..~',
  '~..T,,.:##:,,,..OO..,,,##.::,..~',
  '~..,,,.::::,,,..h...,,,##.::,..~',
  '~~...,,,g,E,...~~...,,,c,C,...~~',
  '~~~....O,,....~~~~....T,,....~~~',
  '~~~~~.......~~~~~~~~...X...~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
];
