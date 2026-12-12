import {Color3,Color4} from '@babylonjs/core';

export const THEMES=Object.freeze({
 alpine:{label:'GOATED RUN',subtitle:'Clear morning',art:'/assets/visuals/alpine-race.webp',clear:'#79a4aa',fog:'#aab9af',fogDensity:.00085,ambient:'#607c7c',sun:'#ffe6b0',sunIntensity:2.1,exposure:1.1,contrast:1.19,bloom:.15,lens:0.03,roadRoughness:.82,roadMetallic:.04,headlights:.15,sky:{low:'#f8b878',mid:'#6ca3b4',upper:'#112e4b'},sunDir:[-.41,.27,.87]},
 night:{label:'GOATED RUN',subtitle:'Night pass',art:'/assets/visuals/alpine-race.webp',clear:'#182a38',fog:'#3c5360',fogDensity:.00092,ambient:'#304654',sun:'#9bb7d4',sunIntensity:.38,exposure:1.02,contrast:1.2,bloom:.15,lens:.02,roadRoughness:.72,roadMetallic:.07,headlights:2.4,sky:{low:'#283c52',mid:'#172b47',upper:'#050c1a'},sunDir:[-.22,.48,.72]},
  morning:{label:'GOATED RUN',subtitle:'Morning return',art:'/assets/visuals/alpine-race.webp',clear:'#9bb9b1',fog:'#c4c8b4',fogDensity:.00072,ambient:'#778579',sun:'#fff0c2',sunIntensity:2.35,exposure:1.16,contrast:1.15,bloom:.12,lens:.02,roadRoughness:.8,roadMetallic:.04,headlights:.25,sky:{low:'#f9c27e',mid:'#8bbbc5',upper:'#31577a'},sunDir:[-.48,.31,.83]},
  storm:{label:'GOATED RUN',subtitle:'Storm front',art:'/assets/visuals/alpine-race.webp',clear:'#344d5a',fog:'#647b82',fogDensity:.00155,ambient:'#42575d',sun:'#9fb8c2',sunIntensity:.58,exposure:.92,contrast:1.08,bloom:.08,lens:.01,roadRoughness:.34,roadMetallic:.22,headlights:2.1,sky:{low:'#536d78',mid:'#2b4655',upper:'#101c28'},sunDir:[-.32,.54,.72]},
});

const color=v=>Color3.FromHexString(v);
export function applySceneTheme(scene,sun,sky,key='alpine',materials=null,bike=null){
 const theme=THEMES[key]||THEMES.alpine;
 scene.clearColor=Color4.FromHexString(`${theme.clear}ff`);
 scene.fogColor=color(theme.fog);scene.fogDensity=theme.fogDensity;scene.ambientColor=color(theme.ambient);
 sun.diffuse=color(theme.sun);sun.specular=color(theme.sun);sun.intensity=theme.sunIntensity;
 sun.direction.set(...theme.sunDir);
 if(materials?.road){materials.road.roughness=theme.roadRoughness;materials.road.metallic=theme.roadMetallic;}
 if(materials?.dirt)materials.dirt.roughness=theme.roadRoughness+.08;
 if(bike?.headlight)bike.headlight.intensity=theme.headlights;
 sky?.setTheme?.(theme);
 return theme;
}
