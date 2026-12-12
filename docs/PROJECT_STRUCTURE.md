# Project structure

Motoline is a static Vite application with a procedural Babylon.js runtime.

```text
src/
  main.js       engine bootstrap, render loop, theme transitions and wiring
  game.js       race state, physics, scoring, traffic, hazards and pickups
  scenery.js    road, terrain, vegetation, infrastructure and sky dressing
  vehicles.js   procedural bikes, riders and traffic vehicles
  mesh.js       shared procedural geometry helpers
  materials.js  shared materials and generated sign textures
  effects.js    post-processing, particles and impact feedback
  audio.js      WebAudio layers and local music/SFX playback
  input.js      keyboard, touch and gyro input
  ui.js         HUD, overlays, rewards and race feedback
  themes.js     environment theme definitions and application
  track.js      mathematical road centreline and pose helpers
  assets.js     optional licensed GLB replacement path
  quality.js    runtime texture sampling and quality policy
  privacy.js    versioned consent state
  telemetry.js  consent-aware crash and analytics diagnostics
  online.js     provider-neutral connected-service contract
  storage.js    versioned local settings/loadout persistence
  config.js     gameplay and engine constants

public/assets/
  ui, visuals, textures       active interface and presentation assets
  library/garage               active garage preview assets
  library/environment/trees    active alpha-cutout scenery assets
  library/audio                organized source library; only selected OGG files ship
  library/reference             concept/archive art; not part of the runtime bundle
  models                       drop-in location for licensed GLB files

scripts/
  check.mjs       syntax, required-file and track geometry checks
  asset-audit.mjs source asset validation
  generate-models.mjs deterministic GLB export from procedural source geometry
  smoke.mjs       built preview HTTP smoke test

docs/              release, visual, production and structure documentation
vite.config.js     runtime asset allowlist and production chunking
index.html         application shell
style.css          HUD, menus and responsive presentation styles
```

`dist/`, `node_modules/`, `.vite/` and `coverage/` are generated directories and are intentionally ignored by Git. The source asset library remains in the repository because it is the documented reference/archive source; the Vite build allowlist prevents those files from being deployed accidentally.
