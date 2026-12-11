# Motoline production-readiness checklist

## Implemented in this pass

- Production builds copy only runtime assets instead of the entire reference library.
- Babylon runtime and loader code are split into named build chunks.
- Graphics, mute state, selected paint and rider accent persist in a versioned local save.
- A preview smoke test verifies the built application shell and critical runtime assets.
- Existing syntax, geometry and asset checks remain part of `npm run verify`.

## Still requires external production inputs

These cannot be completed from the local repository without supplied assets, service credentials or product decisions:

- Licensed/commissioned GLB motorcycle, rider and traffic models.
- Recorded engine, tire, impact and environment audio.
- Server-authoritative API, authentication, database, leaderboard and anti-cheat.
- Hosting, telemetry provider, crash reporting and deployment secrets.
- Legal approval for every supplied asset, privacy policy and consent flows.

The code already exposes the main model integration path through `CONFIG.bikeModelUrl` and `replaceProceduralBike()` in `src/assets.js`.
