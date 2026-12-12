import {Texture} from '@babylonjs/core';

// Runtime asset policy: source textures are WebP-compressed today; the same
// hook is where KTX2/Basis assets can be selected when the production pack is
// supplied, without changing gameplay code.
export function applyTextureQuality(scene,quality=3){
 const anisotropy=quality===1?1:quality===2?4:8;
 for(const texture of scene.textures){
  if(texture.isCube||texture.isRenderTarget)continue;
  texture.anisotropicFilteringLevel=anisotropy;
  texture.updateSamplingMode(quality===1?Texture.BILINEAR_SAMPLINGMODE:Texture.TRILINEAR_SAMPLINGMODE);
 }
}
