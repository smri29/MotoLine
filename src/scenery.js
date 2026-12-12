import {Color3,Vector3,TransformNode,Mesh,MeshBuilder,VertexData,StandardMaterial,ShaderMaterial,Effect,Texture,Color4} from '@babylonjs/core';
import {CONFIG,seededRandom} from './config.js';
import {pose,trackX,trackY,ROAD} from './track.js';
import {pbr,signTexture,unlit} from './materials.js';
import {strip,sideRibbon,box,cyl,sphere} from './mesh.js';

function terrain(scene,mat,side){
 const lanes=[11.0,15.8,23,38,60,96,160];const heights=[-.14,-.55,-.75,1.1,7.3,17.0,25.0];
 const positions=[],indices=[],normals=[],uvs=[];const stride=lanes.length;
 for(let z=0;z<=CONFIG.raceLength+120;z+=20){
  for(let n=0;n<stride;n++){
   const lateral=lanes[n]*side, p=pose(z,lateral);
   const undulate=(Math.sin(z/65+n*.8+side)*2.6+Math.sin(z/117+n*1.3)*4)*(n/stride);
   const elevation=heights[n]+undulate;
   positions.push(p.x,p.y+elevation,p.z);uvs.push(lateral/18,z/18);normals.push(0,1,0);
  }
 }
 const rows=positions.length/(3*stride);
 for(let r=0;r<rows-1;r++)for(let c=0;c<stride-1;c++){
  const a=r*stride+c,b=a+1,d=a+stride,e=d+1;indices.push(a,d,b,b,d,e);
 }
 const m=new Mesh(`${side<0?'west':'east'} forested hillside`,scene),data=new VertexData();
 data.positions=positions;data.indices=indices;data.uvs=uvs;data.normals=normals;data.applyToMesh(m);
 m.material=mat;m.receiveShadows=true;m.alwaysSelectAsActiveMesh=true;
 return m;
}
function distantRidges(scene,materials){
 const mountains=[[-1,195,26,-.03],[-1,350,57,-.16],[1,190,38,-.025],[1,355,68,-.18]];
 for(let layer=0;layer<mountains.length;layer++){
  const [side,reach,height,factor]=mountains[layer],points=[],indices=[],normals=[];
  for(let z=-180;z<=CONFIG.raceLength+250;z+=35){
   const center=trackX(z)+side*reach;
   const crest=height+22*Math.sin(z/135+layer*1.43)+11*Math.sin(z/57+layer*2.2)+7*Math.sin(z/31);
   points.push(center,trackY(z)-28,z,center,trackY(z)+crest,z);
   normals.push(0,1,0,0,1,0);
  }
  for(let k=2;k<points.length/3;k+=2)indices.push(k-2,k,k-1,k-1,k,k+1);
  const m=new Mesh(`mountain skyline ${layer}`,scene),d=new VertexData();d.positions=points;d.indices=indices;d.normals=normals;d.applyToMesh(m);m.material=materials[layer];m.alwaysSelectAsActiveMesh=true;
 }
}
function makeVegetation(scene,mats){
 const trunk=cyl(scene,'pine trunk source',null,mats.bark,.19,.31,2.2,0,0,0,8);trunk.isVisible=false;
 const crowns=[];
 for(let j=0;j<mats.pines.length;j++){
  const stack=[];
  for(let k=0;k<3;k++){
   const cone=cyl(scene,`pine ${j} level ${k} source`,null,mats.pines[j],0,1.6-k*.2,2.6-k*.15,0,0,0,8);
   cone.isVisible=false;stack.push(cone);
  }
  crowns.push(stack);
 }
 const rocks=[];for(const mat of [mats.rock,mats.rock2]){
  const r=MeshBuilder.CreateIcoSphere(`stone source ${rocks.length}`,{radius:1,subdivisions:1,flat:true},scene);r.material=mat;r.isVisible=false;rocks.push(r);
 }
 const bush=MeshBuilder.CreateIcoSphere('shrub source',{radius:1,subdivisions:1,flat:true},scene);bush.material=mats.pines[3];bush.isVisible=false;
 const rng=seededRandom(6543);
 for(let z=16;z<CONFIG.raceLength+130;z+=22){
  for(const side of [-1,1]){
   if(rng()<.18)continue;
   const dist=17+rng()*63, zz=z+rng()*16, sz=.8+rng()*1.9;
   const p=pose(zz,side*dist),extra=dist>38?(dist-38)*.13:0;
   const footY=p.y+extra+1.5*Math.sin(zz/65+dist/30);
   if(rng()<.87){
    const variant=Math.floor(rng()*crowns.length),t=trunk.createInstance('pine trunk');
    t.position.set(p.x,footY+sz*.97,p.z);t.scaling.setAll(sz);
    for(let k=0;k<3;k++){
     const c=crowns[variant][k].createInstance('conifer foliage');
     c.position.set(p.x,footY+sz*(2.7+k*1.1),p.z);c.scaling.set(sz*(1-k*.12),sz*(1-k*.05),sz*(1-k*.12));
    }
   }else{
    const stone=rocks[Math.floor(rng()*2)].createInstance('granite boulder');stone.position.set(p.x,footY+.4*sz,p.z);
    stone.scaling.set(sz*1.65,sz*.52,sz*1.18);stone.rotation.y=rng()*Math.PI*2;
   }
   if(rng()<.2){const r=bush.createInstance('low shrubs');r.position.set(p.x+3*side,footY+.4,p.z+4);r.scaling.set(.7+sz*.3,.6,.8+sz*.4);}
  }
 }
}
function makeAssetBillboards(scene){
 // Only use verified alpha-cutout trees. The other supplied PNGs contain white backgrounds
 // and must never enter the 3D scene as billboards.
 const treeFiles=['low-poly-evergreen-tree-4.png','low-poly-evergreen-tree-asset-1.png','stylized-evergreen-tree-asset-4.png','stylized-evergreen-tree-game-asset-3.png','stylized-tiered-evergreen-tree-2.png','stylized-tiered-pine-tree-asset-1.png'];
 const treeMaterials=treeFiles.map((file,i)=>{const material=new StandardMaterial(`asset tree material ${i}`,scene);const texture=new Texture(`/assets/library/environment/trees/${file}`,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE);texture.hasAlpha=true;material.diffuseTexture=texture;material.useAlphaFromDiffuseTexture=true;material.backFaceCulling=false;material.transparencyMode=1;material.emissiveColor=new Color3(.12,.16,.12);return material;});
 const prototypes=treeMaterials.map((material,i)=>{const mesh=MeshBuilder.CreatePlane(`asset tree prototype ${i}`,{width:5.5,height:8.6},scene);mesh.material=material;mesh.billboardMode=Mesh.BILLBOARDMODE_Y;mesh.isVisible=false;mesh.isPickable=false;return mesh;});
 const plant=(z,side,distance,scale,seed,label)=>{const p=pose(z+side*seed,side*distance),tree=prototypes[Math.abs(seed+Math.floor(z))%prototypes.length].createInstance(label);tree.position.set(p.x,p.y+4.2*scale,p.z);tree.scaling.set(scale,-scale,scale);tree.isPickable=false;};
 // Four depth bands create a full forest corridor while instances keep the frame time stable.
 for(let z=30;z<CONFIG.raceLength+80;z+=29)for(const side of [-1,1]){const i=Math.floor(z/29);plant(z,side,16+(i%7)*3.8,.62+(i%5)*.11,i,'roadside tree');plant(z+9,side,20+(i%5)*3.5,.48+(i%4)*.09,i+19,'roadside tree cluster');}
 for(let z=44;z<CONFIG.raceLength+100;z+=18)for(const side of [-1,1]){const i=Math.floor(z/18);plant(z,side,30+(i%9)*5.5,.22+(i%5)*.042,i+3,'midground tree');plant(z+6,side,39+(i%7)*5,.18+(i%4)*.036,i+23,'midground tree cluster');}
 for(let z=60;z<CONFIG.raceLength+120;z+=13)for(const side of [-1,1]){const i=Math.floor(z/13);plant(z,side,57+(i%11)*7,.115+(i%5)*.024,i+7,'distant tree');plant(z+5,side,72+(i%8)*7,.09+(i%4)*.02,i+31,'distant tree cluster');}
 for(let z=80;z<CONFIG.raceLength+140;z+=9)for(const side of [-1,1]){const i=Math.floor(z/9);plant(z,side,96+(i%12)*10,.06+(i%5)*.012,i+11,'far forest tree');plant(z+4,side,126+(i%9)*12,.045+(i%4)*.01,i+41,'far forest tree cluster');}
 // Wide hillside coverage: these bands sit well outside the road so the open terrain
 // reads as a continuous forest rather than two decorated roadside strips.
 for(let z=62;z<CONFIG.raceLength+150;z+=14)for(const side of [-1,1]){const i=Math.floor(z/14);plant(z,side,165+(i%8)*16,.052+(i%4)*.012,i+53,'wide forest tree');plant(z+5,side,235+(i%7)*20,.038+(i%4)*.009,i+71,'wide forest tree');plant(z+10,side,320+(i%6)*25,.026+(i%3)*.007,i+89,'horizon forest tree');}
}
function roadsideInfrastructure(scene,mats){
 // First task: an always-visible, double-sided asphalt surface. This repairs the invisible-road failure mode of v0.2.
 const L=CONFIG.raceLength+120;
 terrain(scene,mats.grass,-1);terrain(scene,mats.grass,1);
 strip(scene,'gravel shoulder W',-11.05,-ROAD,0,L,5,mats.dirt,-.032,1,7);
 strip(scene,'gravel shoulder E',ROAD,11.05,0,L,5,mats.dirt,-.032,1,7);
 strip(scene,'BLACKTOP | high-resolution asphalt',-ROAD,ROAD,0,L,4,mats.road,0,1,12);
 strip(scene,'white outside left',-ROAD+.40,-ROAD+.20,0,L,5,mats.white,.031,1,12);
 strip(scene,'white outside right',ROAD-.42,ROAD-.20,0,L,5,mats.white,.031,1,12);
 // Two-way highway markings: a double yellow no-passing centre and short white lane guides.
 for(let z=16;z<L-16;z+=22){strip(scene,`broken yellow divider left ${z}`,-.29,-.08,z,z+10,5,mats.yellow,.035,1,12);strip(scene,`broken yellow divider right ${z}`,.08,.29,z,z+10,5,mats.yellow,.035,1,12);}
 for(const lane of [-4.35,4.35])for(let z=28;z<L-16;z+=34)strip(scene,`two way lane guide ${lane} ${z}`,lane-.07,lane+.07,z,z+15,5,mats.white,.032,1,12);
 // Light tirewear / patched areas, drawn just above the road, subtle contrast.
 const wear=pbr(scene,'Rubber road markings','#31383a',.98);
 for(const offset of [-3.9,3.9])strip(scene,`rubber polish ${offset}`,offset-.23,offset+.23,0,L,9,wear,.009,1,32);
 // Steel crash barriers: keep edge legible even with scenery behind it.
 for(const s of [-1,1]){
  const x=s*10.9;
  sideRibbon(scene,`continuous alloy crash rail ${s}`,x,0,L,8,.85,.32,mats.guard);
  sideRibbon(scene,`secondary crash rail ${s}`,x,0,L,8,.40,.13,mats.post);
  const proto=box(scene,`guardrail source ${s}`,null,mats.post,.17,1.28,.16,0,0,0);proto.isVisible=false;
  for(let z=0;z<L;z+=14){const p=pose(z,x);const post=proto.createInstance('guardrail post');post.position.set(p.x,p.y+.55,p.z);post.rotation.y=pose(z,0).a;}
 }
 // Road reflectors visible at night / toward sunset.
 const marker=box(scene,'edge reflector prototype',null,mats.headlight,.14,.15,.35);marker.isVisible=false;
 for(let z=8;z<L;z+=32)for(const side of [-1,1]){
   const p=pose(z,side*9.4),r=marker.createInstance('reflector');r.position.set(p.x,p.y+.12,p.z);
 }
 // Irrigation channels and rice terraces give the lower valleys a distinct local landscape.
 for(const side of [-1,1])for(let z=150;z<L-120;z+=520){
  strip(scene,`rice terrace grass ${side} ${z}`,side>0?15.5:25,side>0?31:21,z,z+420,2,mats.grass,.08,1,18);
 }
}
function signs(scene,mats){
 const gantry=pbr(scene,'Gate steel','#4a5d63',.45,.3);
 for(let z=320;z<CONFIG.raceLength-250;z+=750){
  const p=pose(z,16.8),root=new TransformNode('direction sign '+z,scene);root.position.set(p.x,p.y,p.z);
  root.rotation.y=pose(z,0).a;
  const mat=new StandardMaterial('sign face '+z,scene);
  const text=z<1600?'NORTH RIDGE':z<3150?'PINE VALLEY':z<4650?'STONE PASS':'SUMMIT FINISH';
  mat.diffuseTexture=signTexture(scene,text,`${Math.max(1,Math.round((CONFIG.raceLength-z)/1000))} KM   •   HIGHWAY 07`);
  mat.emissiveColor=new Color3(.22,.22,.22);mat.backFaceCulling=false;
  box(scene,'support',root,gantry,.19,4.8,.22,-1.7,2.4,0);
  const plate=MeshBuilder.CreatePlane('motorway directional marker',{width:6.3,height:3.05,sideOrientation:Mesh.DOUBLESIDE},scene);
  plate.parent=root;plate.position.set(-1.7,5.0,0);plate.material=mat;
 }
 for(let z=430;z<CONFIG.raceLength;z+=650){
  const p=pose(z,-13),root=new TransformNode('warning marker '+z,scene);root.position.set(p.x,p.y,p.z);root.rotation.y=pose(z,0).a;
  const m=new StandardMaterial('warning sign material '+z,scene);m.diffuseTexture=signTexture(scene,'CURVES','KEEP CONTROL','warning');m.backFaceCulling=false;m.emissiveColor=new Color3(.12,.12,.12);
  box(scene,'warning post',root,gantry,.16,3.1,.18,0,1.5,0);
  const plate=MeshBuilder.CreatePlane('warning board',{width:3,height:1.5,sideOrientation:Mesh.DOUBLESIDE},scene);
  plate.parent=root;plate.material=m;plate.position.y=3.4;
 }
 const gold=unlit(scene,'Gate neon','#ffbc56'),steel=pbr(scene,'Arch frames','#1b2b32',.28,.45);
 for(let z=CONFIG.checkpointEvery;z<CONFIG.raceLength;z+=CONFIG.checkpointEvery){
  const p=pose(z,0),node=new TransformNode('CHECKPOINT '+z,scene);node.position.set(p.x,p.y,p.z);node.rotation.y=pose(z,0).a;
  for(const x of [-9.75,9.75]){
   box(scene,'checkpoint vertical',node,steel,.58,8,.65,x,4,0);
   box(scene,'neon vertical',node,gold,.12,7.1,.7,x,4, -.37);
  }
  box(scene,'checkpoint lintel',node,steel,20.1,.8,.85,0,8,0);
  box(scene,'checkpoint illuminated accent',node,gold,19.7,.13,.88,0,7.84,-.08);
 }
 const finish=CONFIG.raceLength-22,p=pose(finish,0),node=new TransformNode('FINISH LINE',scene);node.position.set(p.x,p.y,p.z);node.rotation.y=pose(finish,0).a;
 for(const x of [-9.3,9.3])box(scene,'finish gate support',node,steel,.8,9,.7,x,4.5,0);
 box(scene,'finish gantry',node,gold,19.2,1,1,0,9,0);
 const checkerDark=pbr(scene,'finish checker dark','#101820',.78,.05);
 for(let i=0;i<8;i++){const tile=box(scene,'finish checker tile',node,i%2?mats.white:checkerDark,2.15,.045,.95,-7.525+i*2.15,.045,0);tile.receiveShadows=true;}
 const finishText=new StandardMaterial('finish banner',scene);finishText.diffuseTexture=new Texture('/assets/ui/checkered.svg',scene);finishText.emissiveColor=new Color3(.15,.15,.15);finishText.backFaceCulling=false;
 const banner=MeshBuilder.CreatePlane('finish banner face',{width:10.5,height:1.65,sideOrientation:Mesh.DOUBLESIDE},scene);banner.parent=node;banner.position.set(0,7.15,-.58);banner.material=finishText;
}
function createThemeDressing(scene,mats){
 const roots={alpine:new TransformNode('theme dressing alpine',scene),night:new TransformNode('theme dressing night',scene),morning:new TransformNode('theme dressing morning',scene),storm:new TransformNode('theme dressing storm',scene),canyon:new TransformNode('theme dressing canyon',scene)};Object.values(roots).forEach(root=>root.setEnabled(false));
 const alpineLight=unlit(scene,'alpine roadside light','#47dff0'),nightLight=unlit(scene,'night roadside light','#9bb7ff'),morningLight=unlit(scene,'morning roadside light','#ffd47a');
 for(let z=80;z<1860;z+=170){const p=pose(z,0),lamp=new TransformNode(`alpine roadside light ${z}`,scene);lamp.parent=roots.alpine;lamp.position.set(p.x,p.y,p.z);lamp.rotation.y=p.a;for(const x of [-10.8,10.8]){box(scene,'alpine light pole',lamp,mats.post,.08,4.3,.08,x,2.15,0);box(scene,'alpine light',lamp,alpineLight,.35,.08,.35,x,4.3,0);}}
 for(let z=1860;z<3730;z+=150){const p=pose(z,0),lamp=new TransformNode(`night roadside light ${z}`,scene);lamp.parent=roots.night;lamp.position.set(p.x,p.y,p.z);lamp.rotation.y=p.a;for(const x of [-10.8,10.8]){box(scene,'night light pole',lamp,mats.post,.1,4.8,.1,x,2.4,0);box(scene,'night light',lamp,nightLight,.42,.1,.42,x,4.8,0);}}
 for(let z=3730;z<CONFIG.raceLength;z+=165){const p=pose(z,0),lamp=new TransformNode(`morning roadside light ${z}`,scene);lamp.parent=roots.morning;lamp.position.set(p.x,p.y,p.z);lamp.rotation.y=p.a;for(const x of [-10.8,10.8]){box(scene,'morning light pole',lamp,mats.post,.08,4.1,.08,x,2.05,0);box(scene,'morning light',lamp,morningLight,.38,.08,.38,x,4.1,0);}}
 const snow=pbr(scene,'fresh snow','#e9f3ee',.88,.03),snowShadow=pbr(scene,'snow blue shadow','#aabfc4',.92,.02);
 for(let z=90;z<CONFIG.raceLength;z+=420){for(const side of [-1,1]){const p=pose(z,side*67),peak=MeshBuilder.CreateCylinder(`alpine snow peak ${side} ${z}`,{diameterTop:0,diameterBottom:26,height:24,tessellation:5},scene);peak.parent=roots.alpine;peak.position.set(p.x,p.y+12,p.z);peak.material=side<0?snow:snowShadow;peak.rotation.y=(z%360)*.01;}}
 const reflective=unlit(scene,'night reflective marker','#a7d6ff');
 for(let z=1960;z<3700;z+=210){const p=pose(z,-10.2),marker=box(scene,`night reflective sign ${z}`,roots.night,reflective,.08,.42,.12,0,1.15,0);marker.position.set(p.x,p.y+1.15,p.z);marker.rotation.y=p.a;}
 const haze=new StandardMaterial('morning valley haze',scene);haze.diffuseColor=new Color3(.82,.9,.84);haze.alpha=.12;haze.transparencyMode=1;haze.backFaceCulling=false;
 for(let z=3860;z<CONFIG.raceLength;z+=180){const p=pose(z,32),mist=MeshBuilder.CreatePlane(`morning valley haze ${z}`,{width:32,height:9,sideOrientation:Mesh.DOUBLESIDE},scene);mist.parent=roots.morning;mist.position.set(p.x,p.y+5,p.z);mist.rotation.y=p.a;mist.material=haze;}
 const rainMat=new StandardMaterial('storm rain streaks',scene);rainMat.diffuseColor=new Color3(.42,.68,.82);rainMat.alpha=.28;rainMat.transparencyMode=1;rainMat.backFaceCulling=false;
 for(let z=2260;z<4450;z+=28){for(let side of [-1,1]){const p=pose(z,side*(12+(z%5)*2)),drop=MeshBuilder.CreateBox(`storm rain ${side} ${z}`,{width:.025,height:2.2,depth:.025},scene);drop.parent=roots.storm;drop.position.set(p.x,p.y+7+(z%3),p.z);drop.rotation.z=.12;drop.material=rainMat;}}
 const canyonRock=pbr(scene,'canyon sandstone','#8a563d',1,.08),canyonShadow=pbr(scene,'canyon shadow','#4b3028',1,.02);
 for(let z=4530;z<CONFIG.raceLength+80;z+=95){for(const side of [-1,1]){const p=pose(z,side*(18+(z%4)*2)),rock=MeshBuilder.CreateIcoSphere(`canyon rock wall ${side} ${z}`,{radius:1,subdivisions:1},scene);rock.parent=roots.canyon;rock.position.set(p.x,p.y+6,p.z);rock.scaling.set(7+(z%3),9+(z%4),5+(z%2));rock.material=side<0?canyonRock:canyonShadow;}}
 return {setTheme(key,sectorKey=''){for(const [name,root] of Object.entries(roots))root.setEnabled(name===key||(name==='canyon'&&sectorKey==='finalRun'));}};
}
function enableSceneryCulling(scene){
 const words=['tree','conifer foliage','boulder','granite','snow peak','canyon rock','storm rain','valley haze','reflective sign'];
 const candidates=scene.meshes.filter(mesh=>words.some(word=>mesh.name.toLowerCase().includes(word)));
 let clock=0;
 scene.onBeforeRenderObservable.add(()=>{
  clock+=scene.getEngine().getDeltaTime();if(clock<220)return;clock=0;
  const camera=scene.activeCamera;if(!camera)return;
  for(const mesh of candidates){const z=mesh.getAbsolutePosition().z,visible=Math.abs(z-camera.position.z)<540;mesh.setEnabled(visible);}
 });
 return candidates.length;
}
export function createScenery(scene,mats){
 roadsideInfrastructure(scene,mats);
 const ridgeMaterials=['#456659','#758578','#526e61','#9b9b86'].map((c,i)=>pbr(scene,'Mountain rock '+i,c,1));
 distantRidges(scene,ridgeMaterials);
 makeAssetBillboards(scene);
 signs(scene,mats);
 const themes=createThemeDressing(scene,mats);enableSceneryCulling(scene);
 return {themes};
}
export function createSky(scene){
 Effect.ShadersStore.motolineSkyVertexShader=`precision highp float; attribute vec3 position; uniform mat4 worldViewProjection; varying vec3 vDirection; void main(void){vDirection=normalize(position);gl_Position=worldViewProjection*vec4(position,1.0);}`;
 Effect.ShadersStore.motolineSkyFragmentShader=`precision highp float; varying vec3 vDirection; uniform vec3 sunDir; uniform vec3 lowColor; uniform vec3 middleColor; uniform vec3 upperColor; void main(void){
  vec3 d=normalize(vDirection);float h=clamp(d.y*.80+.36,0.0,1.0);
  vec3 base=mix(lowColor,middleColor,smoothstep(.05,.48,h));base=mix(base,upperColor,smoothstep(.42,1.0,h));
  float halo=pow(max(dot(d,sunDir),0.),14.);float disc=pow(max(dot(d,sunDir),0.),1300.);
  base+=vec3(1.0,.58,.21)*halo*.42+vec3(1.0,.94,.70)*disc*.95;
  gl_FragColor=vec4(base,1.);}`;
 const shader=new ShaderMaterial('Atmospheric sunset shader',scene,{vertex:'motolineSky',fragment:'motolineSky'},
  {attributes:['position'],uniforms:['worldViewProjection','sunDir','lowColor','middleColor','upperColor']});
 shader.backFaceCulling=false;shader.disableDepthWrite=true;shader.setVector3('sunDir',new Vector3(-.41,.27,.87).normalize());
 shader.setColor3('lowColor',new Color3(.97,.68,.47));shader.setColor3('middleColor',new Color3(.42,.67,.77));shader.setColor3('upperColor',new Color3(.07,.22,.39));
 const sphere=MeshBuilder.CreateSphere('SKY 3D DOME',{diameter:1450,segments:32,sideOrientation:Mesh.BACKSIDE},scene);
 sphere.material=shader;sphere.infiniteDistance=true;sphere.isPickable=false;sphere.applyFog=false;
 const skyCache=new Map(),blendLow=new Color3(),blendMiddle=new Color3(),blendUpper=new Color3(),blendDir=new Vector3();
 const cached=theme=>{if(!skyCache.has(theme)){skyCache.set(theme,{low:Color3.FromHexString(theme.sky.low),mid:Color3.FromHexString(theme.sky.mid),upper:Color3.FromHexString(theme.sky.upper),dir:new Vector3(...theme.sunDir).normalize()});}return skyCache.get(theme);};
 const setSkyTheme=theme=>{const v=cached(theme);shader.setVector3('sunDir',v.dir);shader.setColor3('lowColor',v.low);shader.setColor3('middleColor',v.mid);shader.setColor3('upperColor',v.upper);};
 sphere.setTheme=setSkyTheme;
 sphere.setBlend=(from,to,t)=>{const a=cached(from),b=cached(to),mix=(x,y,out)=>{out.r=x.r+(y.r-x.r)*t;out.g=x.g+(y.g-x.g)*t;out.b=x.b+(y.b-x.b)*t;return out;};blendDir.x=a.dir.x+(b.dir.x-a.dir.x)*t;blendDir.y=a.dir.y+(b.dir.y-a.dir.y)*t;blendDir.z=a.dir.z+(b.dir.z-a.dir.z)*t;blendDir.normalize();shader.setVector3('sunDir',blendDir);shader.setColor3('lowColor',mix(a.low,b.low,blendLow));shader.setColor3('middleColor',mix(a.mid,b.mid,blendMiddle));shader.setColor3('upperColor',mix(a.upper,b.upper,blendUpper));};
 return sphere;
}
