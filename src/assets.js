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
  bike.visual.setEnabled(false);
  return true;
 }catch(error){console.warn(`GLB not loaded, using playable procedural fallback: ${url}`,error);return false;}
}
