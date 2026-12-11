import { PBRMaterial, Color3, Texture, StandardMaterial, DynamicTexture, Color4 } from '@babylonjs/core';
export const hex=(v)=>Color3.FromHexString(v);
export function pbr(scene,name,color,roughness=.75,metallic=0){
 const m=new PBRMaterial(name,scene);m.albedoColor=hex(color);m.roughness=roughness;m.metallic=metallic;
 m.backFaceCulling=false;return m;
}
export function unlit(scene,name,color){const m=new StandardMaterial(name,scene);m.diffuseColor=hex(color);m.emissiveColor=hex(color);m.disableLighting=true;m.backFaceCulling=false;return m;}
export function makeMaterials(scene){
 const road=pbr(scene,'Fine-grained asphalt','#d4d6d9',.97,.02);
 road.albedoTexture=new Texture('/assets/textures/asphalt.webp',scene);
 road.bumpTexture=new Texture('/assets/textures/asphalt_normal.webp',scene);road.bumpTexture.level=.28;
 road.albedoTexture.wrapU=Texture.WRAP_ADDRESSMODE;road.albedoTexture.wrapV=Texture.WRAP_ADDRESSMODE;
 const dirt=pbr(scene,'Gravel shoulder','#d6c5a1',1,0);dirt.albedoTexture=new Texture('/assets/textures/gravel.webp',scene);
 const grass=pbr(scene,'Mountain turf','#c0d8bd',1,0);grass.albedoTexture=new Texture('/assets/textures/grass.webp',scene);
 const white=unlit(scene,'Reflective white paint','#fff8e9'),yellow=unlit(scene,'Gold stripe','#eacb7d');
 const guard=pbr(scene,'Guardrail anodized steel','#8b9aa4',.35,.7);
 const post=pbr(scene,'Rail mounts','#647077',.6,.45);
 const bark=pbr(scene,'Tree bark','#725741',.99,0);
 const pines=['#174f43','#215b48','#35684c','#3c7857','#1d514c'].map((c,i)=>pbr(scene,'Pine canopy '+i,c,.97));
 const rock=pbr(scene,'Cold granite','#747a77',1);
 const rock2=pbr(scene,'Warm granite','#9a9383',1);
 return {road,dirt,grass,white,yellow,guard,post,bark,pines,rock,rock2,black:pbr(scene,'Black tires','#0c1015',1),rubber:pbr(scene,'Rubber trim','#202832',.92),chrome:pbr(scene,'Satin chrome','#b9c4d1',.23,.9),headlight:unlit(scene,'Warm light','#ffe8a9'),tailLight:unlit(scene,'Red tail lamp','#f54232')};
}
export function signTexture(scene,title,subtitle='',kind='dark'){
 const tex=new DynamicTexture('highway sign '+title,{width:1024,height:512},scene,true);
 const ctx=tex.getContext();ctx.fillStyle=kind==='warning'?'#e9b84c':'#173b43';ctx.fillRect(0,0,1024,512);
 ctx.strokeStyle=kind==='warning'?'#232b2b':'#e0efde';ctx.lineWidth=24;ctx.strokeRect(20,20,984,472);
 ctx.fillStyle=kind==='warning'?'#182c36':'#f5f6ed';ctx.textAlign='center';ctx.font='bold 89px Arial';ctx.fillText(title,512,215);
 ctx.font='bold 46px Arial';ctx.fillText(subtitle,512,335);tex.update();return tex;
}
