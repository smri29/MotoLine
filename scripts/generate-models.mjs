import fs from 'node:fs/promises';
import path from 'node:path';
import {NullEngine,Scene} from '@babylonjs/core';
import {GLTF2Export} from '@babylonjs/serializers';
import {createBike,createCar} from '../src/vehicles.js';

const output=path.resolve(import.meta.dirname,'../public/assets/models');
await fs.mkdir(output,{recursive:true});

async function exportModel(file,make){
 const engine=new NullEngine({renderWidth:256,renderHeight:256,textureSize:256});
 const scene=new Scene(engine);make(scene);await scene.whenReadyAsync();
 const data=await GLTF2Export.GLBAsync(scene,file.replace(/\.glb$/,''),{meshCompressionMethod:'None'});
 const blob=data.files[file];if(!blob||typeof blob.arrayBuffer!=='function')throw new Error(`GLB export failed: ${file}`);
 await fs.writeFile(path.join(output,file),Buffer.from(await blob.arrayBuffer()));
 scene.dispose();engine.dispose();
}

await exportModel('motoline-hero-bike.glb',scene=>createBike(scene,'hero','#e33f45'));
await exportModel('motoline-rival-bike.glb',scene=>createBike(scene,'rival','#2e75b6'));
await exportModel('motoline-traffic-car.glb',scene=>createCar(scene,'traffic','#ca5141','car'));
console.log('Generated hero, rival and traffic GLB runtime assets.');
