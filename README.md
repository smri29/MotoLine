# Motoline

![CI](https://github.com/smri29/MotoLine/actions/workflows/ci.yml/badge.svg)

Motoline is a browser-based 3D motorcycle racing showcase built with Babylon.js and Vite. It is a single continuous mountain run with procedural vehicles, a curved alpine road, traffic, rivals, hazards, checkpoints, coins, combo scoring, earned Nitro, changing atmosphere, audio, garage previews, touch controls and gyro steering.

The project is designed as a polished local/static showcase. It is not currently an online multiplayer game and does not provide accounts, cloud saves, global leaderboards or server-authoritative race results.

## Contents

- [Product status](#product-status)
- [Quick start](#quick-start)
- [Controls](#controls)
- [Gameplay design](#gameplay-design)
- [System architecture](#system-architecture)
- [Race model and equations](#race-model-and-equations)
- [Visual and audio design](#visual-and-audio-design)
- [Project structure](#project-structure)
- [Asset organization](#asset-organization)
- [Build, verification and CI](#build-verification-and-ci)
- [Vercel deployment](#vercel-deployment)
- [Design decisions](#design-decisions)
- [Troubleshooting](#troubleshooting)
- [Production boundary and roadmap](#production-boundary-and-roadmap)
- [Licensing](#licensing)

## Product status

| Area | Current state | Notes |
|---|---|---|
| Runtime | Implemented | Babylon.js scene, procedural road, vehicles, scenery and effects |
| Race loop | Implemented | Countdown, acceleration, steering, boost, rivals, traffic, hazards and finish flow |
| Priority 1 gameplay depth | Implemented | Five authored sectors, surface-aware handling, personality rivals, meaningful checkpoint cards and bike archetype physics |
| Phase 3 presentation | Implemented | Generated GLB pack, runtime LOD, WebP texture policy, chapter geometry and layered audio state machine |
| Phase 4 platform foundation | Implemented | Consent-aware diagnostics, accessibility hardening and browser/device performance matrix |
| Progression | Showcase-local | Score, coins, combo, checkpoints and mission feedback reset per race |
| Nitro economy | Implemented | 15 coins earn one charge; Nitro does not regenerate passively |
| Customization | Implemented | Garage preview, procedural bike paint and rider accent |
| Persistence | Implemented | Graphics, mute state and garage choices use versioned local storage |
| Build | Implemented | Vite production build with curated runtime assets and named chunks |
| CI | Implemented | GitHub Actions runs install, validation, build and preview smoke tests |
| CD | External | Vercel builds and deploys the repository |
| Online services | Provider-blocked | Offline-safe contracts exist; authentication, cloud save, authoritative results and leaderboard require a selected backend |
| Production 3D assets | Optional integration path | Current gameplay bike and traffic are procedural; licensed GLB support exists |

## Quick start

### Requirements

- Node.js 20.19 or newer
- npm
- A modern desktop browser with WebGL support
- Chrome, Edge or Firefox recommended

### Install and run locally

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173/`.

### Validate before sharing

```powershell
npm run verify
```

`npm run verify` runs source checks, asset checks, the production build and a preview-server smoke test.

### Production preview

```powershell
npm run build
npm run preview
```

The generated deployment directory is `dist/`.

## Controls

| Input | Action |
|---|---|
| `W` / Up Arrow | Accelerate |
| `S` / Down Arrow / Space | Brake |
| `A`, `D` / Left, Right Arrow | Steer |
| `Shift` | Use an earned Nitro charge |
| `E` | Attack a nearby rival |
| `P` / `Esc` | Pause or resume |
| `R` | Restart the race |
| `M` | Mute or unmute audio |
| `1`, `2`, `3` | Low, medium or high graphics |
| Touch buttons | Mobile steering, throttle and brake |
| Device tilt | Optional gyro steering when permission is granted |

Audio begins after the Start button because browsers restrict autoplay before a user gesture.

## Gameplay design

Motoline is built around a simple decision loop:

```mermaid
flowchart LR
    A[Choose racing line] --> B[Collect coins]
    B --> C{15 coins?}
    C -- No --> B
    C -- Yes --> D[Earn Nitro charge]
    D --> E[Choose boost moment]
    E --> F[Gain speed and score]
    F --> G{Obstacle or traffic?}
    G -- Avoid --> H[Clean-line bonus]
    G -- Hit --> I[Damage, slowdown and score loss]
    H --> A
    I --> A
```

### Coins and Nitro

Coins have three simultaneous purposes:

1. They add score.
2. They increase combo pressure because collecting while driving aggressively is valuable.
3. Every 15 coins create one Nitro charge.

Nitro is intentionally earned rather than passively refilled. A player must decide whether to spend a charge immediately for speed, save it for a rival, use it to recover from a bad section, or target a checkpoint.

The HUD communicates the economy directly:

- `0 / 15`: coins currently contributing toward the next charge.
- `READY x1`: one or more charges are available.
- `ACTIVE`: Nitro is being consumed.
- `COLLECT COINS`: no charge is ready.

### Obstacles

Roadblocks remain in the game because removing them would reduce the importance of racing-line decisions. They now have explicit consequences:

| Choice | Result |
|---|---|
| Hit the roadblock | 20 integrity damage, speed reduction, 120-point loss and impact feedback |
| Pass close but cleanly | 100-point hazard bonus and combo increase |
| Move early to another lane | Preserve speed and avoid unnecessary damage |

This makes obstacles risk/reward objects instead of decoration.

### Reward feedback

Coin and hazard rewards use lightweight transparent floating text such as `+78` or `HAZARD CLEAN +100`. System events such as `NITRO READY`, `ROADBLOCK HIT` and countdown numbers use the larger notification layer. This separation keeps the environment readable while preserving important decisions.

## System architecture

```mermaid
flowchart TB
    HTML[index.html<br/>application shell] --> MAIN[src/main.js<br/>engine bootstrap]
    CSS[style.css<br/>HUD and responsive UI] --> HTML
    MAIN --> ENGINE[Babylon.js Engine and Scene]
    MAIN --> GAME[src/game.js<br/>race state and simulation]
    MAIN --> UI[src/ui.js<br/>HUD and overlays]
    MAIN --> INPUT[src/input.js<br/>keyboard touch gyro]
    MAIN --> AUDIO[src/audio.js<br/>WebAudio and local clips]
    MAIN --> EFFECTS[src/effects.js<br/>particles and post-processing]
    GAME --> TRACK[src/track.js<br/>centreline and pose]
    GAME --> VEHICLES[src/vehicles.js<br/>procedural bikes and cars]
    GAME --> CONFIG[src/config.js<br/>gameplay constants]
    ENGINE --> SCENERY[src/scenery.js<br/>road terrain and dressing]
    SCENERY --> MATERIALS[src/materials.js<br/>PBR and generated signs]
    SCENERY --> MESH[src/mesh.js<br/>geometry helpers]
    MAIN --> STORAGE[src/storage.js<br/>local settings and loadout]
    MAIN --> ASSETS[src/assets.js<br/>optional licensed GLB path]
```

### Runtime frame flow

```mermaid
sequenceDiagram
    participant Browser
    participant Main as main.js
    participant Game as MotolineGame
    participant UI as RaceUI
    participant Scene as Babylon Scene

    Browser->>Main: render loop tick
    Main->>Game: update(deltaTime)
    Game->>Game: read input and advance race state
    Game->>UI: publish speed, score, coins, Nitro and damage
    Game->>Scene: place bike, traffic, camera and effects
    Main->>Scene: render()
```

## Race model and equations

The game uses a deliberately readable arcade model rather than a simulation-grade motorcycle solver.

### Track pose

The road is generated from a longitudinal coordinate `z`. The centreline is a sum of sinusoidal sections:

```text
x(z) = 28 sin(z / 300) + 15 sin(z / 760) + 7 sin(z / 125) + 3 sin(z / 52)
y(z) = 4.4 sin(z / 330) + 2.4 sin(z / 700) + 1.1 sin(z / 126) + 0.5 sin(z / 56)
```

Every road edge, camera target, scenery placement and vehicle placement uses the same track pose. This prevents the road, AI and camera from drifting apart.

### Speed

Speed is stored in metres per second and displayed in kilometres per hour:

```text
displayed_kmh = speed_ms × 3.6
```

The arcade update combines throttle acceleration, natural drag, weight-adjusted braking and Nitro acceleration, then clamps the result to the configured speed ceiling. Lateral motion applies bike grip, cornering radius, high-speed instability, curve force and a Nitro steering sensitivity multiplier. Leaving the asphalt reduces shoulder grip and increases speed loss; track crests feed suspension compression and a short landing/recovery response.

### Nitro

```text
NITRO_COST = 15 coins
NITRO_DURATION = 3.4 seconds
NITRO_DRAIN_RATE = 100 / 3.4 fuel units per second
```

A charge is created when:

```text
nitro_coin_progress >= NITRO_COST
```

Holding Shift only activates Nitro on a fresh press when a charge is available. Keeping Shift held cannot repeatedly consume queued charges.

### Score

Coin score is combo-aware:

```text
coin_points = 40 + floor(combo) × 12
```

Other score events include:

| Event | Score |
|---|---:|
| Distance | Speed-scaled continuous score |
| Coin | `40 + floor(combo) × 12` |
| Clean hazard pass | `+100` |
| Near miss | `+125` |
| Rival attack | `+350` |
| Checkpoint | `+500` |
| Finish | `+1000` |
| Roadblock impact | `-120` |

### Damage

Guardrails, roadblocks and traffic collisions add integrity damage. The race ends when:

```text
damage >= 100
```

## Visual and audio design

## Priority 1 gameplay depth

The track is divided into five authored sectors: Alpine Gate, Pine Descent, Night
Pass, Rival Ridge and Final Run. Sector data drives the minimap label, environment
theme, curve pressure, traffic multiplier, hazard identity and music intensity.
This keeps the visual chapter and gameplay chapter on the same source of truth.

Bike handling now combines acceleration, braking, cornering grip, high-speed
steering instability, surface grip, shoulder grip loss, Nitro steering sensitivity,
weight, suspension response and landing recovery. The three garage archetypes are
real gameplay choices rather than paint variants:

Hazards now have four gameplay identities: roadblocks cause heavy impact damage,
oil reduces speed but creates a lateral slide, cones occupy a narrow slalom
window, and debris is light but fast to clear. Clean passes award different
rewards; collisions apply type-specific damage and penalties.

The garage maps its motorcycle choices to three physics archetypes:

| Archetype | Strength | Trade-off |
|---|---|---|
| Falcon | Balanced acceleration, grip and recovery | No specialization |
| Viper | Highest top speed and acceleration | Poor cornering, stability and shoulder grip |
| Cobra | Strong braking, grip, suspension and recovery | Lower top speed and heavier response |

Rivals use four readable personalities: The Hunter attacks gaps and uses short
boosts, The Technician prefers clean racing lines, The Blocker defends the player's
lane, and The Rookie makes occasional mistakes. Their decisions react to player
proximity, sector line, defensive state and overtake pressure. Rubber-banding is
bounded, and overtaken rivals recover from behind instead of teleporting in front.

Each checkpoint now records sector time, average speed, clean/no-hit status, coins,
rival gap, current rank and a performance grade from C to S. Clean checkpoint
results add two seconds in Time Trial and show an in-race result card; checkpoint
history is also included in the finish summary. Sector transitions reset the
sector telemetry so the long race reads as a sequence of competitive chapters.

Time Trial starts with a 105-second clock. The same road, traffic and hazard
systems remain active, so the mode changes decision pressure instead of creating a
separate disconnected game.

## Priority 2 obstacles and traffic

Obstacles remain in the race because they create lane choice, risk around coin
routes, Nitro timing and a reason to earn clean-pass rewards. The hazard catalog
now contains distinct visual and mechanical identities:

| Hazard | Gameplay role |
|---|---|
| Roadblock | Direct collision risk and heavy speed loss |
| Oil patch | Reduced grip and lateral slide |
| Fallen branch | Fast lane-change reaction |
| Loose gravel | Sustained speed loss and unstable line |
| Traffic cones | Narrow slalom window |
| Moving barrier | Timing challenge with a sweeping lane position |
| Police block | High-risk forced route choice |

Traffic is no longer a static moving wall. Procedural traffic includes slow vans,
standard cars, sports cars and police vehicles, alongside rival bikes. Vehicles
use different speeds, lane changes and reactions: vans change lanes slowly, sports
cars overtake, police vehicles respond to the player's lane, and vehicles brake
when a hazard or traffic pack blocks their line. The race now surfaces near miss,
slipstream, overtake, blocked lane and emergency brake events through scoring and
short in-world notifications.

## Priority 3 visual quality and performance

Environment chapters now change world geometry as well as color grading:

| Chapter | Geometry and rendering language |
|---|---|
| Alpine Gate / Pine Descent | Snow peaks, evergreen corridor and clean road |
| Night Pass | Roadside lamps and reflective markers with stronger headlights |
| Rival Ridge | Storm rain streaks, wet reflective asphalt and dense fog |
| Final Run | Morning valley haze with a canyon rock-wall chapter |

The hero, rival and traffic GLB path remains asynchronous and fallback-safe. The
procedural models stay visible until an authored GLB is ready, while imported
meshes use distance LOD. Scenery instances now use runtime distance culling; only
nearby trees, rocks, rain, haze and chapter dressing remain active. The Vite asset
allowlist ships only runtime tree, garage, rider and audio files instead of the
complete source library.

## Priority 4 audio feedback

Audio is driven by gameplay state rather than being a single effect layer. Engine
idle/low/mid/high RPM layers, tire roll, wind, wet-road ambience, braking/skid,
gear shifts, impact variations, Nitro launch/release, combat, police siren,
checkpoint and finish cues are state-aware. Storm sectors raise rain ambience and
wet grip feedback; gravel and oil impacts use tire-skid texture while hard
barriers use metal-impact texture.

## Priority 6 engineering and test mode

CI runs syntax/asset validation, the production build, preview smoke checks and
real Playwright browser tests. The matrix covers Chromium, Firefox and mobile
Chromium with startup performance and accessibility checks. `/?test=1` enables a
development-only deterministic control surface for skipping countdown, starting
at a checkpoint, granting Nitro coins, forcing a hazard, setting damage and
forcing the finish overlay. These controls are not exposed in normal production
URLs.

## Phase 3 visual and audio quality

The repository now contains three deterministic GLB exports generated from the
same procedural source geometry used by the fallback path:

- `motoline-hero-bike.glb`
- `motoline-rival-bike.glb`
- `motoline-traffic-car.glb`

`npm run models` regenerates them. Runtime loading is asynchronous and safe: the
procedural model remains visible until the GLB is ready, and automatically stays
as the fallback if a model cannot load. Imported meshes receive distance LOD;
traffic also uses visibility culling. WebP textures are selected by the runtime
quality policy with anisotropic filtering, while the same hook is ready for a
future KTX2/Basis production texture pack.

Environment chapter dressing now has Alpine, Night, Morning, Storm and Canyon
geometry roots. Audio uses explicit menu, countdown, racing, braking, boosting,
crash, pause and finish states. It crossfades idle/low/mid/high engine loops and
layers tire roll, wind rush, rain, skid, gear shift, impact, metal scrape,
checkpoint, countdown, police and combat sounds over the existing music and
WebAudio synthesis.

## Phase 4 production platform

The client now has a privacy-first platform foundation. Crash diagnostics and
analytics are disabled until the player explicitly chooses `ALLOW REPORTING`;
the essential-only choice stores no remote telemetry. If configured, reports are
sent only to `VITE_CRASH_ENDPOINT` and analytics events only to
`VITE_ANALYTICS_ENDPOINT`. Payloads contain no account identity, score upload or
advertising identifier.

The CI browser matrix runs Chromium, Firefox and mobile Chromium projects. The
platform tests cover startup performance, accessible button naming and consent
behavior. Visible focus styles, reduced-motion support, live timer status and
keyboard-compatible controls are included in the accessibility baseline.

Connected competition is intentionally not faked on the static client. The
provider-neutral contract in `src/online.js` requires `VITE_API_BASE_URL` and a
real backend adapter before sign-in, cloud saves, server-authoritative result
submission, leaderboards or anti-cheat can be enabled. Those features require a
provider choice, database schema, authentication secrets, rate limiting, replay
validation and operational ownership.

### Visual layers

The scene is assembled from:

1. A mathematical road strip with asphalt, lane markings and wear.
2. Gravel shoulders and guardrails.
3. Procedural terrain and mountain silhouettes.
4. Instanced trees, rocks and roadside infrastructure.
5. Procedural bike, rider, cars and rival bikes.
6. A shader-driven sky dome.
7. Fog, lighting, bloom, glow and exhaust/impact particles.
8. A responsive HTML HUD over the WebGL canvas.

The race transitions through alpine light, night atmosphere and morning return without loading a new level.

### Audio layers

The runtime combines:

- A local OGG music loop.
- Local impact, checkpoint, finish and engine-rev clips.
- Synthesized engine oscillators.
- Synthesized wind noise.
- Procedural boost and finish cues.

The larger WAV/OGG library is retained as source material, but the Vite production allowlist only ships the clips used by the current runtime.

### Reference figures

These are art-direction references, not runtime 3D screenshots:

| Alpine direction | Garage direction | Environment direction |
|---|---|---|
| [Alpine race reference](public/assets/visuals/alpine-race.webp) | [Viper garage preview](public/assets/library/garage/motorcycles/viper-r7-yellow-hd.png) | [Forest combat reference](public/assets/visuals/forest-combat.webp) |
| [Alpine rivals reference](public/assets/visuals/alpine-rivals.webp) | [Falcon garage preview](public/assets/library/garage/motorcycles/falcon-red-preview.png) | [Canyon reference](public/assets/visuals/desert-canyon.webp) |

## Project structure

```text
MotoLine/
├── .github/workflows/ci.yml       # GitHub Actions continuous integration
├── docs/
│   ├── PROJECT_STRUCTURE.md        # canonical structure and asset policy
│   ├── PRODUCTION_READINESS.md     # implemented gates and external requirements
│   ├── SHOWCASE_RELEASE.md         # showcase acceptance checklist
│   ├── ULTIMATE_LEVEL_GAP_ANALYSIS.md
│   └── VISUAL_PRODUCTION_PLAN.md
├── public/assets/
│   ├── textures/                   # active road, gravel and grass textures
│   ├── ui/                         # logos, markers and finish graphics
│   ├── visuals/                    # presentation art and thumbnails
│   ├── models/                     # licensed GLB drop-in location
│   └── library/                    # organized runtime and reference source assets
├── scripts/
│   ├── asset-audit.mjs             # image/audio/model inventory checks
│   ├── check.mjs                   # syntax, required files and track checks
│   └── smoke.mjs                   # production preview HTTP smoke test
├── src/
│   ├── main.js                     # application composition and render loop
│   ├── game.js                     # race simulation and gameplay rules
│   ├── scenery.js                  # road, terrain and environment
│   ├── vehicles.js                 # procedural vehicle construction
│   ├── track.js                    # shared road mathematics
│   ├── materials.js / mesh.js      # rendering helpers
│   ├── effects.js / audio.js       # feedback systems
│   ├── input.js / ui.js             # interaction and presentation
│   ├── themes.js / config.js       # environment and constants
│   ├── assets.js                   # optional imported model path
│   └── storage.js                  # local persistence
├── index.html                      # page shell and HUD markup
├── style.css                       # complete presentation layer
├── vite.config.js                  # chunking and runtime asset allowlist
├── package.json                    # commands and dependencies
└── package-lock.json               # reproducible dependency versions
```

Generated folders are intentionally not source:

```text
node_modules/   installed dependencies; ignored by Git
dist/           generated production bundle; ignored by Git
.vite/          Vite cache; ignored by Git
coverage/       future test output; ignored by Git
```

## Asset organization

### Runtime assets

The production Vite configuration explicitly ships:

- `assets/ui`
- `assets/visuals`
- `assets/textures`
- `assets/models`
- `assets/library/environment/trees`
- `assets/library/garage/motorcycles`
- `assets/library/garage/riders`
- Selected OGG music and SFX files
- The single featured concept image used by the menu

### Reference/archive assets

The following remain available in source control for future production work but are not included in the deployment bundle unless added to the allowlist:

- Foliage, rock, sky and weather concept cutouts.
- Alternate music and WAV source files.
- Rain and mist overlays.
- Unused concept-art scenes and thumbnails.

This separation keeps the repository useful for art direction while keeping Vercel deployments smaller.

### Adding a real motorcycle model

1. Obtain a legally reusable or commissioned `player_bike.glb`.
2. Place it at `public/assets/models/player_bike.glb`.
3. Use Y-up, +Z-forward, 1 unit = 1 metre, ground-contact origin and approximately 2.5 m overall length.
4. Set this in `src/config.js`:

```js
bikeModelUrl: '/assets/models/player_bike.glb'
```

`src/assets.js` imports the GLB and falls back to the procedural bike if loading fails.

## Build, verification and CI

### Local commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run check` | Validate syntax, required files and track geometry |
| `npm run assets` | Validate visual references and inventory production models/audio |
| `npm run build` | Create the Vercel-ready production bundle |
| `npm run smoke` | Serve `dist/` and verify the application shell and key assets |
| `npm run test:browser` | Build the app and run Playwright gameplay tests |
| `npm run verify` | Run static checks, asset audit, build and smoke test |
| `npm run preview` | Preview the built bundle locally |

### Verification pipeline

```mermaid
flowchart LR
    P[Push or pull request] --> C[actions/checkout@v7]
    C --> N[Node 20.19.x and npm cache]
    N --> I[npm ci]
    I --> V[npm run verify]
    V --> S[Syntax and structure checks]
    V --> A[Asset audit]
    V --> B[Vite production build]
    V --> M[Preview HTTP smoke test]
    M --> W[Install Chromium]
    W --> T[Playwright gameplay tests]
    T --> R[Upload dist and test reports]
```

The workflow lives at [`.github/workflows/ci.yml`](.github/workflows/ci.yml). It runs on pushes and pull requests targeting `main`, `master` or `develop`. Vercel remains the continuous-deployment system.

### CI coverage and known boundaries

CI now validates the production bundle in Chromium with a dedicated lightweight
test mode. It covers boot, throttle input, the 15-coin Nitro economy, Shift
activation, pause/resume, and the finish summary. The test mode removes scenery,
post-processing and excess traffic only to keep headless WebGL deterministic;
the normal build still renders the complete game scene.

Touch/gyro hardware, device-specific GPU behavior, and mobile memory/frame-time
budgets remain manual or future device-matrix checks.

## Vercel deployment

Import the GitHub repository into Vercel with:

```text
Framework preset: Vite
Root directory: ./
Build command: npm run build
Output directory: dist
Install command: npm install
Node.js: 20.x or newer
```

No environment variables are currently required.

Deployment flow:

```mermaid
flowchart LR
    G[Git push] --> CI[GitHub Actions CI]
    G --> V[Vercel build]
    V --> D[Static dist deployment]
    D --> U[Browser game]
    CI -. validation signal .-> G
```

Vercel can deploy the static showcase now. A future backend would be a separate service and would require API URLs, secrets and environment-specific configuration.

## Design decisions

### Why procedural geometry?

Procedural geometry keeps the showcase self-contained, deterministic and playable without waiting for commissioned 3D assets. The tradeoff is lower visual fidelity than a fully authored production game.

### Why one continuous race?

One road makes camera movement, track progress, environment transitions, score and finish flow easy to understand. It creates a strong presentation arc without a level-loading screen.

### Why keep the obstacles?

Obstacles create line-choice tension. They remain because the player now receives a meaningful clean-pass bonus and a clear impact penalty.

### Why no passive Nitro regeneration?

Passive regeneration made coins feel decorative. Linking one Nitro charge to 15 coins gives collecting a concrete purpose and forces timing decisions.

### Why keep the source asset library?

The library is useful for art direction, future authored production work and licensing review. It is kept out of the deployment bundle by the Vite asset allowlist.

### Why Vite and Babylon.js?

Vite provides a static build/deployment workflow. Babylon.js provides direct browser scene, material, camera, light and particle primitives without requiring a separate engine runtime.

### Why local storage only?

The current product is a showcase, not an account-based service. Local persistence supports user comfort without introducing accounts, consent flows, data retention, authentication or backend security prematurely.

## Troubleshooting

### `npm ci` fails in CI

Confirm that `package-lock.json` is committed and that the runner uses Node 20.19 or newer.

### `actions/checkout` cannot find a remote ref

The repository uses SHA-256 Git objects. The CI workflow therefore uses `actions/checkout@v7`, which includes SHA-256 repository support. If an older workflow run reports `mismatched algorithms: client sha1; server sha256` or references a missing commit, push the updated workflow and start a new run rather than rerunning the stale run. A force-push or amended commit can also make an old run reference a commit that no longer exists on the branch.

### The Vercel page is blank

Check the Vercel settings:

```text
Build command: npm run build
Output directory: dist
```

Then inspect the browser console for WebGL or asset-loading errors. The application displays a red runtime error panel when 3D initialization fails.

### Audio does not play

Click Start Race first. Browser autoplay policies block audio before a user gesture.

### Performance is low

Press `1` for low graphics, `2` for medium graphics, or `3` for high graphics. The setting is saved locally. The largest future performance gains will come from authored LOD assets, texture compression and a mobile device test matrix.

### A custom model does not load

Confirm the file path, GLB licensing, Y-up orientation, +Z forward convention and ground-contact origin. The procedural bike should remain visible when import fails.

## Production boundary and roadmap

### Implemented foundation

- Playable static browser race.
- Shared track mathematics for road, scenery, traffic and camera.
- Earned Nitro economy.
- Score, combo, coins, hazards, rivals and checkpoints.
- Responsive HUD, touch controls and gyro option.
- Curated production asset build.
- Local persistence and CI verification.

### Next production gates

1. Replace generated showcase geometry with licensed authored bikes, rivals, traffic and environment kits where required.
2. Replace synthesized layers with commissioned engine, tire, impact and ambience recordings.
3. Select and configure a production backend for authentication, cloud save, authoritative results, leaderboards and anti-cheat.
4. Add legal privacy, retention, deletion, moderation and incident-response policy for connected accounts.

### Online-service requirements

A connected release would require authentication, session security, server-authoritative result validation, replay/ghost validation, anti-cheat controls, database-backed profiles and leaderboards, cloud saves, migration strategy, privacy policy, consent, deletion, retention, moderation and deployment monitoring.

## Licensing

Source code and generated textures in this showcase are project material. Babylon.js is distributed under Apache-2.0 and Vite under MIT. npm dependencies retain their respective licenses.

The supplied image/audio library must be reviewed for ownership or commercial-use permission before public commercial distribution. The project intentionally uses an optional licensed/commissioned GLB path and does not ship a production 3D motorcycle model by default.

No copyrighted Road Rash assets are copied or required.
