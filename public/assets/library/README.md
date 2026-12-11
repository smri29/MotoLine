# Motoline asset library

Assets only. No game source or new game version.

## Graphics
- One newly generated HD yellow sport motorcycle PNG with alpha channel.
- Six separate motorcycle thumbnails and eight rider costume thumbnails extracted from earlier Motoline concept art. These are small menu previews, not transparent full-body sprites or 3D models.
- For real playable motorcycles and customizable riders, use rigged GLB assets; this pack contains no meshes.

## Audio
- 21 original programmatically synthesized SFX and three original electronic instrumental music loops. Each is supplied as 44.1 kHz 16-bit PCM WAV and Ogg Vorbis. These are usable showcase audio assets; they are not recorded motorcycle performances or a final commercial mix.
- Use OGG for browser delivery and WAV for editing or fallback.
- `audio/manifest.json` gives duration, loop intention and file path. Loop sound effects have short fades; crossfade engine loops to minimize seams. Music loops are constructed on a 16-bar grid; use decoded AudioBuffers for precise looping.
- For engines, blend idle/low/mid/high RPM layers using gain and adjust playbackRate modestly. Use independent volume buses for music, engine, ambience and UI. Unlock audio on a user click.
- Music: redline_rush (150 BPM), neon_pursuit (132 BPM), garage_afterhours (108 BPM).

## Runtime policy
The library is already organized under `public/assets/library/`; there are no batch folders in the playable project. Motoline uses the verified music, event SFX, vehicle previews and transparent environment cutouts. Rain recordings and overlay images are retained as archived references and are not loaded by the race runtime because the showcase build prioritizes stable frame pacing.
