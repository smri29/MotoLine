import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const assets=path.join(root,'public','assets');
const graphics=path.join(assets,'library','reference','concepts');
const models=path.join(assets,'models');
const audio=path.join(assets,'library','audio');
const files=p=>fs.existsSync(p)?fs.readdirSync(p,{withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name):[];
function pngSize(file){const b=fs.readFileSync(file);if(b.readUInt32BE(0)!==0x89504e47)return null;return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};}
function recursiveFiles(dir,out=[]){if(!fs.existsSync(dir))return out;for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory())recursiveFiles(full,out);else out.push(full);}return out;}
const refs=files(graphics).filter(x=>x.toLowerCase().endsWith('.png')).sort();
const refInfo=refs.map(name=>{const size=pngSize(path.join(graphics,name));return {name,size};});
const modelFiles=files(models).filter(x=>/\.(glb|gltf)$/i.test(x));
const audioFiles=recursiveFiles(audio).filter(x=>/\.(wav|ogg|mp3|m4a)$/i.test(x));
const requiredModels=['motoline-hero-bike.glb','motoline-rival-bike.glb','motoline-traffic-car.glb'];
const missingModels=requiredModels.filter(name=>!modelFiles.includes(name));
if(missingModels.length)throw Error(`Required Phase 3 GLB assets are missing: ${missingModels.join(', ')}`);
for(const ref of refInfo){if(!ref.size||ref.size.width<1280||ref.size.height<720)throw Error(`Reference image is below 720p: ${ref.name}`);}
if(refs.length<4)throw Error('Expected at least four visual reference images.');
console.log(`PASS — ${refs.length} visual references validated at ${refInfo[0]?.size?.width}x${refInfo[0]?.size?.height}.`);
console.log(`INFO — production models: ${modelFiles.length}; production audio files: ${audioFiles.length}.`);
if(!modelFiles.length)console.log('NEXT — add licensed/commissioned GLB assets under public/assets/models/.');
if(!audioFiles.length)console.log('NEXT — add licensed/original WAV/OGG/MP3 assets under public/assets/audio/.');
