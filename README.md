# Obelisk: Sands of Time

An illustrated 2D puzzle-platformer set across five ancient desert temple chambers. Manipulate time with **Chronos Pulse**, freeze mechanical gears, brave shifting desert winds, evade temple sentinels, gather Time Shards and Sun Relics, and awaken every Obelisk to complete the expedition.

---

## Five-Level Campaign

| Level | Chamber Name | Difficulty | Highlight Mechanics |
| :--- | :--- | :--- | :--- |
| **I** | The Forgotten Courtyard | Easy | Basic platforming, Gear Lock Pedestal timing, Checkpoint, Time Shards, Obelisk awakening |
| **II** | The Spinning Chambers | Medium | Dual rotating gear locks, sequential levers (`I` & `II`), Sand Gate, unstable slab shortcut |
| **III** | The Shattered Path | Medium-Hard | 2.0s collapsing sandstone tiles, dual gear bridges, patrolling `scarab` sentinel, Hidden Obelisk, Time Shards & bonus Sun Relics |
| **IV** | The Eroding Winds | Hard | Dynamic desert winds (`Gentle`, `Moderate`, `Strong`), pushable Stone Cube & plate, Wind Vent updraft, Sun Relics, dual Obelisks (`I` & `II`) |
| **V** | The Last Obelisk | Very Hard | Multi-stage eclipse finale (`Stage I`–`III`) with Chronos Bridges, 2.0s slabs, steady abyss ferry, patrolling `scarab`, Wind Vent, Grand Seal Vault, East Lift, 4 Shards, 3 Relics & Final Victory screen |

---

## Features

- **Illustrated Multi-Layer 2D Rendering (`960 × 540`)**: Baked distant mountains, carved sandstone pillars, animated volumetric sunbeams, twinkling eclipse sky & rotating astrolabes (Level V), procedural sandstone textures, and responsive 16:9 canvas framing.
- **Chronos Pulse Time Mechanic**: Temporarily slows hazards, gears, enemy patrols, unstable collapse timers, wind intensity, and ambient dust while solidifying translucent **Chronos Bridges**.
- **2.0s Unstable Floor Tiles**: Fracturing sandstone platforms that shake, crumble with falling debris over 2,000 ms, collapse, and regenerate cleanly.
- **Dynamic Desert Wind System**: Multi-phase directional gusts (`Gentle`, `Moderate`, `Strong`) with moving sand particles, blowing debris, dust clouds, wind vane HUD, and aerodynamic player lean.
- **Patrolling Sentinel AI & Moving Hazards**: Ground `scarab` and hovering `wisp` enemies with line-of-sight alerts, windup, chase, and Chronos stasis, plus oscillating notched bronze blades.
- **Progression, Checkpoints & Scoring**: Persistent `localStorage` chamber unlocks and per-level best scores, floating score popups, speed and clean-run bonuses, and checkpoint preservation of shards, relics, switches, and score.
- **Procedural Web Audio Synthesizer**: Dependency-free synthesized foley and music chimes (`AudioEngine`) for footsteps/jumps/landings, shards, levers, Chronos Pulse start/end, wind gusts, enemy alerts, checkpoints, and the Grand Victory fanfare.
- **Complete Menu & UI Flow**: Title Main Menu, unlocked chamber selector dropdown (`Level I / V ▾`), Pause/Resume, Restart, Audio Mute toggle, Game Over checkpoint retry, Level Complete breakdown, and Final Victory screen with Replay Campaign & Main Menu transitions.

---

## Technical Stack

- **HTML5 Canvas 2D** (`index.html`, `style.css`) — Responsive 16:9 viewport scaling and crisp `requestAnimationFrame` delta-time loop.
- **Vanilla JavaScript (ES6+ Classes)** — Zero external frameworks, bundlers, or audio/image build pipelines.
- **Web Audio API** (`assets/audio/audio_engine.js`) — Procedural oscillator and filtered-noise synthesizer.
- **Web Storage API** (`localStorage`) — Automatic campaign unlock and high-score persistence.

### Project Structure

```text
├── index.html                    # Main page layout, top controls, footer hints, script loading order
├── style.css                     # Temple theme, responsive 16:9 canvas frame & menu styling
├── game.js                       # Core Game engine, loop, input bindings, state & audio/UI sync
├── assets/
│   └── audio/audio_engine.js     # Procedural Web Audio synthesizer
└── src/
    ├── input.js                  # Keyboard input manager (held & single-frame edge triggers)
    ├── collision.js              # Axis-separated AABB, one-way platform carry, circle & hazard checks
    ├── platforms.js              # Static, narrow, elevated, 2s unstable, moving & gear-controlled platforms
    ├── gear_system.js            # Rotating gears, proximity freezes, freeze channels & gear renderer
    ├── character_animator.js     # 9-state explorer animation controller & illustrated character renderer
    ├── wind_system.js            # Dynamic multi-phase wind force & particle system
    ├── player_controller.js      # Configurable movement presets, coyote time, jump buffering & wind push
    ├── entities.js               # Player, Bridges, Gates, Switches, Blocks, Shards, Relics, Sentinels, WindVents, Obelisk, Exit
    ├── levels.js                 # LevelManager progression, checkpoints, scoring & Level 1–5 blueprints
    ├── environment.js            # Layered background painting, sandstone texture & Level 5 eclipse sky animations
    ├── platform_renderer.js      # Illustrated rendering for all platform states & falling stone debris
    └── renderer.js               # Composite scene renderer, particles, enemies, HUD, and Title/Pause/Victory overlays
```

---

## Controls

| Action | Keys / Input |
| :--- | :--- |
| **Move Left / Right** | `A` / `D` or `←` / `→` |
| **Jump** | `W`, `↑`, or `Space` |
| **Interact** (Levers, Gears, Pedestals, Obelisks) | `E` (or `Enter` near switches/gears) |
| **Chronos Pulse** (Slow Time & Solidify Bridges) | `Shift` or `F` |
| **Reset Chamber** | `R` |
| **Pause / Resume** | `P` or `Esc` (or top-bar **Pause** button) |
| **Toggle Audio** | `M` (or top-bar **Audio** button) |
| **Victory / Overlay Navigation** | Mouse click on buttons, or `←` / `→` + `Enter` / `Space` |

---

## Execution Instructions

No build step or package installation is required:

1. **Direct Browser Launch**:
   Open `index.html` directly in any modern Chromium, Firefox, or Edge browser.
2. **Local Static Server (Recommended)**:
   Run any local HTTP server in the project root directory, for example:
   ```bash
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080`.
3. **Jump Directly to a Chamber (Optional)**:
   Append `?chamber=1` through `?chamber=5` to the URL (e.g., `http://localhost:8080/?chamber=5`) to unlock and load that chamber immediately for practice or testing.
