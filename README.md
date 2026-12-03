# Treasure Compass

A polished 2D adventure exploration game built with **HTML5 Canvas 2D**, **Modular ES6+ JavaScript**, **Vite**, **Vitest**, and the **Web Audio API**, developed sequentially across 20 structured phases.

---

## Features

- **Signature Treasure Compass Navigation (`CompassSystem`)**: Spring-damped needle targeting the nearest unopened treasure chest with distance-reactive proximity tiers (`COLD` → `WARM` → `HOT` → `FOUND`) and magnetic interference near cursed totems and shadow stalkers.
- **4 Handcrafted Themed Stages**:
  1. **Sunlit Cove** — coastal introduction with buried chests, coins, gems, compass shards, scouts, and spike traps.
  2. **Sunken Ruins** — temple corridors with a key-locked vault gate, rolling boulder hazard, and shadow stalker.
  3. **Cursed Jungle** — boggy groves slowing movement, multiple locked gates, cursed totems, and 4 hidden chests.
  4. **Obsidian Vault** — final inner sanctum leading to the **Grand Victory** celebration.
- **Exploration, Combat & Survival**:
  - Smooth acceleration/friction movement with diagonal speed normalization and axis-separated AABB wall sliding.
  - Hold-to-dig treasure chests with sand particles and chest-opening fanfare.
  - Stamina-gated dodge dash (`Shift`) with brief invulnerability frames.
  - Directional Compass Slash (`J`, `F`, or Click) with knockback, hit sparks, and enemy loot drops.
  - Radial **Fog of War** with exploration memory synced to a corner **Minimap**.
- **Synthesized Web Audio SFX (`AudioManager`)**: Zero-dependency procedural sound effects with `[M]` mute toggle.
- **Responsive UI & Controls**: 16:9 DPI-aware `CanvasScaler` plus automatic touch D-pad & action buttons on mobile/narrow viewports.

---

## Controls

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| Move | `W A S D` or Arrow Keys | On-screen D-Pad |
| Dig Treasure | Hold `E` or `Space` near `X` | Hold `DIG` |
| Slash Attack | `J`, `F`, or Left Click | Tap `HIT` |
| Dodge Dash | `Shift` | Tap `DASH` |
| Pause / Resume | `P` or `Esc` | — |
| Mute / Unmute Audio | `M` | — |

---

## Project Architecture

```text
src/
├── main.js                      # DOM bootstrap, CanvasScaler, InputManager, TouchControls
├── config/constants.js          # Logical 960x540 resolution, tile metrics, tuning, states
├── core/
│   ├── Game.js                  # Top-level game coordinator & stage progression
│   ├── GameLoop.js              # Fixed-timestep requestAnimationFrame accumulator loop
│   ├── CanvasScaler.js          # Aspect-preserving 16:9 HiDPI responsive viewport scaler
│   ├── StateManager.js          # Validated finite-state machine (Title..Victory)
│   ├── InputManager.js          # Normalized keyboard input & diagonal unit vector
│   └── Camera.js                # Smooth lerp follow, world clamping, trauma screen shake
├── world/
│   ├── tiles.js                 # Terrain & obstacle registry (speed modifiers, solidity)
│   ├── TileMap.js               # ASCII map parser, LOS raymarch, culled tile rendering
│   ├── CollisionSystem.js       # Axis-separated AABB collision & sliding resolution
│   └── FogOfWar.js              # Radial visibility & exploration memory grid
├── entities/
│   ├── Player.js                # Explorer movement, health, stamina dash, i-frames
│   ├── TreasureChest.js         # Buried X clues, dig progress, opened chest animation
│   ├── Collectible.js           # Coins, gems, compass shards, healing potions, keys
│   ├── Enemy.js                 # Scout, Shadow Stalker, and Cursed Totem AI
│   ├── Hazard.js                # Timed SpikeTrap & bouncing RollingHazard
│   └── Gate.js                  # Key-locked ruin gate
├── systems/
│   ├── CompassSystem.js         # Spring-damped compass needle & proximity tiers
│   ├── CombatSystem.js          # Directional slash arc, stun/knockback, loot drops
│   ├── ScoreSystem.js           # Combo multiplier, floating popups, localStorage best
│   └── ParticleSystem.js        # Object-pooled particles & expanding compass rings
├── graphics/
│   ├── AnimationController.js   # Looping & one-shot frame state machine
│   └── SpritePainter.js         # Procedural 2D explorer & swaying foliage painters
├── audio/AudioManager.js        # Web Audio API synthesized SFX & mute/volume control
├── levels/
│   ├── starterMap.js            # Stage 1 island layout
│   └── levels.js                # All 4 themed stages & config lookup
└── ui/
    ├── HudRenderer.js           # Top HUD, Compass dial widget, Fog-of-War minimap, cards
    └── TouchControls.js         # Responsive mobile D-pad & action overlay
tests/                           # Vitest unit & end-to-end integration test suites
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server (http://localhost:5173/)
npm run dev

# Run automated test suite (Vitest)
npm test

# Build production bundle into dist/
npm run build
```
