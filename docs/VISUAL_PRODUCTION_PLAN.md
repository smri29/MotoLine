# Motoline visual production plan

## Implemented foundation

The client now has a single visual journey driven by `src/themes.js`. One continuous race moves through clear alpine light, a smooth night atmosphere and a morning return. Each chapter controls the sky gradient, fog, ambient color, sun color, sun intensity and headlight response without adding a frame-heavy weather simulation.

The supplied graphics in `public/assets/library/` are organized into environment, garage, audio and reference collections. Verified transparent tree cutouts, motorcycle/rider previews, music and SFX are integrated; opaque concept images and rain overlays remain archived reference art until they receive a proper mask or a performance-safe authored treatment.

## Asset requirements for the next visual gate

| Category | Required production asset | Runtime integration |
|---|---|---|
| Player bike | Rigged GLB with detachable wheels and LODs | `src/assets.js` replacement path |
| Rider | Rigged GLB with lean, steer, attack and crash clips | animation controller |
| Traffic | Car, van, truck and police GLBs | pooled traffic entities |
| Environment | Modular road, bridge, tunnel, city, desert and coastal props | streamed track chunks |
| Surface | Albedo, normal, roughness and wetness maps | material variants |
| Lighting | HDRI sky and reflection probes | theme renderer |
| Audio | Engine layers, ambience, music and foley | audio buses and state mixer |

## Visual acceptance target

Every production track should be judged against the reference images for composition, silhouette, readability, road surface response, lighting mood, traffic density and HUD clarity. A screenshot match alone is not sufficient: the result must remain playable at 60 FPS on the desktop target and at an adaptive mobile quality level.

## Implementation order

1. Import the hero bike and rider with animation clips.
2. Add one authored Motoline mountain-road environment around the existing track spline.
3. Replace road and terrain materials with full PBR sets.
4. Add track streaming and LOD management.
5. Add authored landmark dressing and streamable environment chunks for the continuous journey.
6. Replace procedural audio with licensed/original recordings.
7. Profile, optimize and perform cross-browser/mobile QA.
