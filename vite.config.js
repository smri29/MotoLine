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
  'assets/library/environment/trees',
  'assets/library/garage/motorcycles',
  'assets/library/garage/riders',
  'assets/library/audio/music/redline_rush.ogg',
  'assets/library/audio/sfx/collision_impact.ogg',
  'assets/library/audio/sfx/checkpoint.ogg',
  'assets/library/audio/sfx/race_go.ogg',
  'assets/library/audio/sfx/engine_rev.ogg',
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
