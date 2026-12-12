import {SceneLoader,TransformNode} from '@babylonjs/core';
/**
 * Optional asset pipeline. Production models belong in public/assets/models.
 * Default procedural bike remains playable without downloaded assets.
 * GLB: 1 unit = 1 metre, +Z forward, pivot at ground center, object scale ~2.5m length.
 */
export async function replaceProceduralBike(scene,bike,url){
 if(!url)return false;
 const parts=url.split('/'),file=parts.pop(),folder=parts.join('/')+'/';
 try{
  await import('@babylonjs/loaders/glTF');
  const result=await SceneLoader.ImportMeshAsync('',folder,file,scene);
  const model=new TransformNode('Imported glTF motorcycle',scene);model.parent=bike.lean;
  for(const mesh of result.meshes){if(mesh===result.meshes[0]&&mesh.parent)continue;if(!mesh.parent)mesh.parent=model;mesh.isPickable=false;}
  bike.visual.setEnabled(false);bike.importedModel=model;tintImportedModel(bike, bike.paint?.albedoColor);configureModelLOD(model,900);
  return true;
 }catch(error){console.warn(`GLB not loaded, using playable procedural fallback: ${url}`,error);return false;}
}
export function configureModelLOD(root,farDistance=300){
 for(const mesh of root.getChildMeshes?.(false)||[]){if(typeof mesh.addLODLevel==='function')mesh.addLODLevel(farDistance,null);}
}
export function tintImportedModel(entity,color){if(!color)return;for(const mesh of entity.importedModel?.getChildMeshes?.(false)||[]){const material=mesh.material;if(material?.albedoColor)material.albedoColor.copyFrom(color);else if(material?.diffuseColor)material.diffuseColor.copyFrom(color);}}
export async function replaceTrafficModels(scene,traffic,urls){
 const cache=new Map();
 async function load(url){
  if(!cache.has(url)){const parts=url.split('/'),file=parts.pop(),folder=parts.join('/')+'/';cache.set(url,SceneLoader.LoadAssetContainerAsync('',folder+file,scene));}
  return cache.get(url);
 }
 await Promise.all(traffic.map(async(t,i)=>{
  const url=t.rival?urls.rival:urls.traffic;if(!url||(!t.rival&&i>8))return;
  try{const container=await load(url),entries=container.instantiateModelsToScene(name=>`${t.entity.root.name} ${name}`,true),model=new TransformNode(`${t.entity.root.name} GLB`,scene);for(const node of entries.rootNodes)node.parent=model;model.parent=t.entity.root;t.entity.visual.setEnabled(false);configureModelLOD(model,t.rival?340:250);}catch(error){console.warn(`GLB traffic fallback for ${url}`,error);}
 }));
}
