import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {CONFIG} from '../src/config.js';
import {pose,trackX,trackY} from '../src/track.js';
const here=path.resolve(import.meta.dirname,'..');
const required=['index.html','style.css','vite.config.js','docs/PROJECT_STRUCTURE.md','docs/PRODUCTION_READINESS.md','src/main.js','src/scenery.js','src/mesh.js','src/vehicles.js','src/track.js','src/game.js','src/audio.js','src/assets.js','src/effects.js','src/ui.js','src/storage.js',
 'public/assets/textures/asphalt.webp','public/assets/textures/asphalt_normal.webp','public/assets/textures/gravel.webp','public/assets/textures/grass.webp'];
for(const f of required)if(!fs.existsSync(path.join(here,f)))throw Error('Missing: '+f);
for(const f of fs.readdirSync(path.join(here,'src')).filter(f=>f.endsWith('.js'))){execFileSync(process.execPath,['--check',path.join(here,'src',f)]);}
for(let z=0;z<=CONFIG.raceLength;z+=10){
 const a=pose(z,-CONFIG.roadHalfWidth),b=pose(z,CONFIG.roadHalfWidth),c=pose(z,0);
 for(const v of [a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z])if(!Number.isFinite(v))throw Error('NaN in track');
 const width=Math.hypot(a.x-b.x,a.z-b.z);
 if(Math.abs(width-CONFIG.roadHalfWidth*2)>.0001)throw Error('Invalid road width at '+z);
}
console.log('PASS — source syntax, texture assets, 3D track geometry and project structure.');
console.log('NOTE — this does not replace an npm build or a live WebGL/browser test.');
