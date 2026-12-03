import { STARTER_ISLAND_LAYOUT } from './starterMap.js';

/**
 * Four handcrafted, escalating adventure stages for Treasure Compass.
 * Each stage is 32 columns × 18 rows (1536 × 864 px at 48px/tile).
 */
export const LEVELS = [
  {
    number: 1,
    name: 'Sunlit Cove',
    subtitle: 'Chart the shores and recover the cove relics.',
    backdropColor: '#13405e',
    accentColor: '#ffd166',
    layout: STARTER_ISLAND_LAYOUT,
  },
  {
    number: 2,
    name: 'Sunken Ruins',
    subtitle: 'Find the temple key to unlock the sealed vault.',
    backdropColor: '#0e2f44',
    accentColor: '#4cc9f0',
    layout: [
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~..X....#..........#....X..~~~',
      '~~..,,,,..#..c....g..#..,,,,..~~',
      '~..P:::,,,#..######..#..:::,,..~',
      '~..,,,.:,,...,,k,,....,,.:##,..~',
      '~..O,,.:###,,,::,,,###,,,:##,..~',
      '~..,,,.::::::,,^,,:::::::,,,,..~',
      '~~....,,,,,,..###..,,,E,,,,...~~',
      '~~~..#..c,,R.......,,..h..#..~~~',
      '~~~..#..,,,..#####..,,S,..#..~~~',
      '~~...#..:::..#...#..::::..#...~~',
      '~..,,,..:##..#.s.#..##:,,,#,,..~',
      '~..,,,..:##..##L##..##:,,,#,,..~',
      '~..g,,..::::.......::::,,,#,,..~',
      '~~....,,,^,,,..c..,,,,,,,...c.~~',
      '~~~..T...,,,,.....,,,,..C....~~~',
      '~~~~~......#########...X...~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
  },
  {
    number: 3,
    name: 'Cursed Jungle',
    subtitle: 'Navigate boggy groves where totems jam your compass.',
    backdropColor: '#0f2d26',
    accentColor: '#63d471',
    layout: [
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~..X..T,,,,....,,,,T...X...~~~',
      '~~..,,,..k,,..TT..,,g..,,,,...~~',
      '~..P:::..###..##..###..:::,,...~',
      '~..,,,.:,,m,,,..,,,m,,.:##:,,,.~',
      '~..T,,.:,,mm,,C,,,mm,,.:##:,,,.~',
      '~..,,,.::::,,,##,,,::::::,,,T..~',
      '~~....,,S,,,..##..,,,^,,,,....~~',
      '~~~..T..,,,..##L##..,,,,..O..~~~',
      '~~~..c..,,,..#.X.#..,,E,..h..~~~',
      '~~...,,,:::..#...#..::::,,,...~~',
      '~..O,,,.:##..##L##..##:,,,k,,..~',
      '~..,,,..:##,,,..,,,,##:,,,##,..~',
      '~..,,,.::::,m,,,,,m,::::,,##,..~',
      '~~..s.,,,C,,,mmmm,,,,g,,,^,,..~~',
      '~~~....T,,....##....,,T......~~~',
      '~~~~~.......~~..~~.....X...~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
  },
  {
    number: 4,
    name: 'Obsidian Vault',
    subtitle: 'Brave the inner sanctum and claim the final relics.',
    backdropColor: '#1b1426',
    accentColor: '#c77dff',
    layout: [
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~..X..#....,,,,....#...X...~~~',
      '~~..,,,.#..k..##..c..#..,,,,..~~',
      '~..P:::L#..#..##..#..#L:::,,...~',
      '~..,,,.:,..#..g...#..,.:##:,,,.~',
      '~..O,,.:###^,,,,,^###,.:##:,,,.~',
      '~..,,,.::::,,R....::::::,,,,..~'.padEnd(32, '~'),
      '~~....,,,,..######..,,,S,,,,..~~',
      '~~~..#..c,,.#.X..#..,,..h..#..~~',
      '~~~..#..,,,.#....#..,,C,..#..~~~',
      '~~...#..:::..#..#...::::..#...~~',
      '~..,,,..:##..#..#...##:,,,k,,..~',
      '~..,,,..:##,,^,,^,,,##:,,,##,..~',
      '~..g,,..::::,,S,,,:::::,,,##,..~',
      '~~....,,,C,,,.s...,,,^,,,c,,..~~',
      '~~~..#...,,,,.##..,,,,..#....~~~',
      '~~~~~..X...########....~~~~~~.~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
  },
];

/**
 * Returns the level definition for a 1-based stage number (clamped safely).
 * @param {number} levelNumber
 * @returns {typeof LEVELS[number]}
 */
export function getLevelConfig(levelNumber) {
  const index = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
  return LEVELS[index];
}
