# Motoline — ultimate-level gap analysis

## Current state

Motoline is a polished Babylon.js browser showcase with procedural 3D vehicles, a shared mathematical road centreline, one continuous clear-to-night-to-morning journey, coins, hazards, rivals, missions, score, hybrid audio and responsive HUD.

This is a solid prototype foundation, but it is not yet a production-ready online racing game. The current experience is limited more by content, simulation and services than by the JavaScript framework itself.

## What must improve next

### 1. Authored 3D content — highest visual impact

- Hero sport bike and rider: rigged GLB, PBR materials, wheel animation, lean, steering, attack and crash clips.
- Rival bikes: several silhouettes, liveries, rider poses and readable rank colors.
- Traffic: authored cars, vans, trucks, police vehicles and damage variants.
- Environments: modular road kits, bridges, tunnels, barriers, signs, buildings, vegetation and landmarks for each theme.
- LODs, instancing and texture atlases so the game can target 60 FPS.

The supplied PNG/WEBP images are excellent art direction and UI references, but they are not replacements for these production meshes.

### 2. Road and riding simulation

- Replace the current arcade acceleration with a tuned bike model: traction, lean angle, braking distance, suspension, surface grip and wet-road response.
- Author track splines with explicit turn radii, elevation, banking, apex markers, hazards and shortcut rules.
- Drive the 3D road, minimap, camera, AI racing line and collision boundaries from the same spline data.
- Add proper collision volumes for guardrails, roadblocks and traffic rather than only lateral-distance checks.

### 3. Audio production

The current WebAudio layer provides an original prototype engine, wind, music pulse and event cues. Production quality requires:

- layered recorded engine loops by RPM/load;
- gear shifts, throttle lift, brakes, tire scrub, impacts, metal, gravel and water foley;
- theme ambience and dynamic music stems;
- positional mixing, ducking and device-volume controls;
- licensed or commissioned audio files under `public/assets/audio/`.

### 4. Online game services

The current global race is local UI only. A real connected release needs:

- account creation, login/logout, session security and account deletion;
- server-authoritative race result submission;
- anti-cheat validation and replay/ghost verification;
- global and friends leaderboards;
- daily/weekly missions, seasonal progression and cloud save;
- privacy policy, consent, data retention and moderation processes.

### 5. Production engineering

- Asset import validation, compression, LOD checks and automated preview renders.
- Track streaming and pooled traffic entities.
- Web Worker or server API for online features.
- Error reporting, analytics with consent, save migration and feature flags.
- Browser/device matrix testing, accessibility, touch/gyro permission handling and 60-FPS profiling.

## Should the engine or stack change?

Not yet. Babylon.js is suitable for this browser-first game. The next performance and quality gains come from authored assets, track data, audio, collision, AI and backend services; switching engines now would recreate the same gaps at much higher cost.

Consider a different engine only if the product target changes:

- Stay with Babylon.js for web-first delivery, fast iteration and direct JavaScript/TypeScript integration.
- Consider Unity for a cross-platform desktop/mobile game with a larger production asset and tooling ecosystem, accepting a separate web build and deployment strategy.
- Consider Unreal Engine for a native AAA visual target, accepting a major rewrite and a browser experience that is no longer the natural primary target.

## Recommended gates

1. **Playable race gate:** authored hero bike, one authored track, tuned handling, AI racing line, collision and full audio pass.
2. **Content gate:** four environment packages, traffic roster, missions, results flow and quality/performance budgets.
3. **Connected gate:** authentication, cloud profiles, leaderboards, anti-cheat and legal/privacy surfaces.
4. **Release gate:** device QA, accessibility, crash reporting, monetization policy if applicable, licensing audit and deployment automation.
