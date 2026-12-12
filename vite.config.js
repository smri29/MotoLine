import {defineConfig} from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname);
const publicRoot = path.join(root, 'public');

// Only ship assets used by the playable client. The library also contains large
// reference/archive files which should remain in source control, not in every
// deployment artifact.
const runtimeAssets = [
  'assets/ui',
  'assets/visuals',
  'assets/textures',
  'assets/models',
  'assets/library/reference/concepts/motoline-10.png',
  'assets/library/environment/trees/low-poly-evergreen-tree-4.png',
  'assets/library/environment/trees/low-poly-evergreen-tree-asset-1.png',
  'assets/library/environment/trees/stylized-evergreen-tree-asset-4.png',
  'assets/library/environment/trees/stylized-evergreen-tree-game-asset-3.png',
  'assets/library/environment/trees/stylized-tiered-evergreen-tree-2.png',
  'assets/library/environment/trees/stylized-tiered-pine-tree-asset-1.png',
  'assets/library/garage/motorcycles/viper-r7-yellow-hd.png',
  'assets/library/garage/motorcycles/viper-yellow-preview.png',
  'assets/library/garage/motorcycles/falcon-red-preview.png',
  'assets/library/garage/motorcycles/cobra-blue-preview.png',
  'assets/library/garage/motorcycles/venom-green-preview.png',
  'assets/library/garage/riders/red-racing-preview.png',
  'assets/library/garage/riders/black-racing-preview.png',
  'assets/library/garage/riders/yellow-racing-preview.png',
  'assets/library/audio/music/redline_rush.ogg',
  'assets/library/audio/sfx/collision_impact.ogg',
  'assets/library/audio/sfx/checkpoint.ogg',
  'assets/library/audio/sfx/race_go.ogg',
  'assets/library/audio/sfx/engine_rev.ogg',
  'assets/library/audio/sfx/engine_idle.ogg',
  'assets/library/audio/sfx/engine_low_rpm.ogg',
  'assets/library/audio/sfx/engine_mid_rpm.ogg',
  'assets/library/audio/sfx/engine_high_rpm.ogg',
  'assets/library/audio/sfx/gear_shift.ogg',
  'assets/library/audio/sfx/police_siren.ogg',
  'assets/library/audio/sfx/rain_ambience.ogg',
  'assets/library/audio/sfx/road_tire_roll.ogg',
  'assets/library/audio/sfx/tire_skid.ogg',
  'assets/library/audio/sfx/wind_rush.ogg',
  'assets/library/audio/sfx/metal_scrape.ogg',
  'assets/library/audio/sfx/combat_hit.ogg',
  'assets/library/audio/sfx/countdown_tick.ogg',
];

function copyRuntimeAssets() {
  return {
    name: 'copy-runtime-assets',
    apply: 'build',
    generateBundle() {
      for (const relative of runtimeAssets) {
        const source = path.join(publicRoot, relative);
        if (!fs.existsSync(source)) continue;
        const entries = fs.statSync(source).isDirectory() ? walk(source) : [source];
        for (const file of entries) {
          const fileRelative = path.relative(publicRoot, file).replaceAll(path.sep, '/');
          this.emitFile({type: 'asset', fileName: fileRelative, source: fs.readFileSync(file)});
        }
      }
    },
  };
}

function walk(directory) {
  const result = [];
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...walk(file));
    else result.push(file);
  }
  return result;
}

export default defineConfig({
  publicDir: false,
  plugins: [copyRuntimeAssets()],
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          babylon: ['@babylonjs/core'],
          loaders: ['@babylonjs/loaders'],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
