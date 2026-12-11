# Motoline — Showcase Release

A polished local 3D motorcycle racing showcase built with Babylon.js. It is designed for desktop Chrome/Edge/Firefox and includes touch inputs for phones. Supplied project assets are organized under `public/assets/library/`; confirm ownership or licensing before public commercial distribution.

## Start on Windows

1. Extract ZIP to `D:\Motoline` (keep the v0.2 project separately).
2. Install **Node.js 20.19+** (or current LTS) if you do not have it.
3. In File Explorer, enter that folder; click the address bar, type `cmd`, press Enter.
4. Run:

   ```bat
   npm install
   npm run dev
   ```

5. Open the **Local** address shown (normally `http://localhost:5173/`).
6. Click **START THE RACE** and hold **W** to accelerate.

You do **not** need Python or an external asset server. The initial npm installation requires internet. The included textures are local and work offline after dependency installation.

### Controls

| Control | Action |
|---|---|
| `W` / up arrow | Throttle |
| `S` / down arrow / space | Brake |
| `A`, `D` / left and right arrows | Steer |
| `Shift` | Nitro boost |
| `E` | Rival attack |
| `P` / `Esc` | Pause / resume |
| `R` | Restart |
| `M` | Mute / unmute |
| `1`, `2`, `3` | Low, medium, high graphics quality |

Touch buttons appear on narrow screens. Audio only begins after the Start button is clicked (browser autoplay policy).

## Showcase features

- Fully **visible, textured 3D road** with curved geometry, lane markings, road-wear strips, gravel shoulders, guardrails, reflective posts and waypoint gantries.
- Mountain terrain, layered skyline silhouettes, instanced forest, granite boulders, roadside direction signs, sky atmosphere shader, golden-hour sun.
- Higher-detail procedural 3D sport bike and rider: fairings, spokes, headlamp, body panels, forks, exhaust, handlebars, helmet.
- Curved third-person camera, FOV speed response, motorcycle leaning, engine/wind sound synthesized with browser WebAudio, exhaust smoke.
- Traffic, rival bikes, checkpoints, collisions, integrity, finish, race rank, responsive racing HUD and quality settings.
- One continuous GOATED RUN: clear alpine light, night atmosphere, morning return, two-way road traffic and a definitive finish transition.
- Garage selection, local graphics preference, gyro steering, music, event SFX and organized supplied assets.
- Optional GLB loading path for replacing the procedural motorcycle with licensed/commissioned art.

## Scope and production boundary

Motoline is a browser showcase, not a photorealistic AAA simulation. Road, traffic and rider meshes are procedural; the supplied PNG/WEBP library provides art direction, garage previews and scenery references. The audio runtime combines supplied music/SFX with lightweight WebAudio layers. This release has no real accounts, online leaderboard, server-authoritative results or multiplayer.

For a connected public launch, follow `docs/ULTIMATE_LEVEL_GAP_ANALYSIS.md` and `docs/SHOWCASE_RELEASE.md` for the required authored assets, backend, security, privacy, licensing and deployment gates.

## Importing your actual bike model

1. Obtain a legally reusable or commissioned `player_bike.glb` (mesh and rider) and place it under `public/assets/models/`.
2. Model convention: **Y up**, **+Z forward**, **1 unit = 1 metre**, ground-contact origin and length about 2.5 m.
3. In `src/config.js`, set `bikeModelUrl: '/assets/models/player_bike.glb'`.
4. The loader in `src/assets.js` will import it and hide the procedural bike. If import fails, the procedural version remains. The GLB inherits the lean/chase gameplay transforms.
5. For professional use, add LOD, mesh compression, shadow casting for imported meshes and a rigged rider animation system.

## Project structure

```
Motoline/
├── index.html               # racing UI
├── style.css                # polished HUD and responsive input
├── package.json             # Vite + Babylon engine
├── public/assets/
│   ├── textures/            # 4 local generated textures
│   ├── models/              # drop licensed GLBs here
│   ├── library/             # organized supplied environment, garage and audio assets
│   └── ui/, visuals/, textures/ # runtime interface and visual resources
├── src/
│   ├── main.js              # engine setup, scene, render loop
│   ├── config.js            # constants
│   ├── track.js             # curvilinear road data
│   ├── mesh.js              # geometry tools
│   ├── materials.js         # PBR materials, generated signs
│   ├── scenery.js           # road, forest, mountains, signs, sky
│   ├── vehicles.js          # code-modeled bikes and cars
│   ├── game.js              # race state, input physics, traffic
│   ├── effects.js           # bloom, glow, exhaust particles
│   ├── audio.js             # synthesized engine, wind and SFX
│   ├── assets.js            # optional GLB import
│   ├── input.js             # keyboard / touch controls
│   └── ui.js                # HUD updates and overlays
├── scripts/check.mjs        # geometry and syntax smoke tests
└── docs/PRODUCTION_READINESS.md
```

### Diagnostics

```
npm run check
npm run build
```

GitHub Actions runs `npm ci` and `npm run verify` for pushes and pull requests. Vercel remains responsible for continuous deployment after CI succeeds.

Use DevTools Console (F12) for a red WebGL error overlay or runtime stack trace. Low graphics mode (`1`) is recommended on integrated GPUs.

## Source and licensing

Source code and generated textures created for this showcase release. Third-party runtime: Babylon.js (Apache-2.0 license), Vite (MIT license), fonts served from Google Fonts with local sans-serif fallbacks. The downloaded npm dependencies retain their respective licenses. Verify ownership or licensing for supplied project assets before public commercial distribution. No copyrighted Road Rash assets are copied.
