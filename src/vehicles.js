import {MeshBuilder,TransformNode,Color3,PBRMaterial,StandardMaterial,Vector3,Mesh,Quaternion,PointLight} from '@babylonjs/core';
import {box,sphere,cyl} from './mesh.js';
import {pbr,unlit} from './materials.js';
function tire(scene,name,parent,material,x,y,z,r=.51){
 const wheel=new TransformNode(name+' wheel pivot',scene);wheel.parent=parent;wheel.position.set(x,y,z);
 const rubber=cyl(scene,name+' rubber',wheel,material,r,r,.3,0,0,0,24);rubber.rotation.z=Math.PI/2;
 const disk=pbr(scene,name+' steel hub','#6c7a82',.32,.7),black=pbr(scene,name+' brake center','#181d23',.65,.3);
 for(const side of [-1,1]){
  const hub=cyl(scene,name+' alloy rim',wheel,disk,r*.59,r*.59,.055,side*.166,0,0,20);hub.rotation.z=Math.PI/2;
  const bolt=cyl(scene,name+' axle',wheel,black,.125,.125,.36,0,0,0,14);bolt.rotation.z=Math.PI/2;
 }
 // Visible spokes and central axle distinguish the silhouette from primitive boxes.
 for(let a=0;a<8;a++){
  const spoke=box(scene,name+' alloy spoke',wheel,disk,.04,r*.86,.047,.183,0,0);spoke.rotation.x=a*Math.PI/8;
 }
 return wheel;
}
function rod(scene,name,parent,mat,from,to,radius=.045){
 const a=new Vector3(...from),b=new Vector3(...to),v=b.subtract(a);
 const c=cyl(scene,name,parent,mat,radius,radius,v.length(),0,0,0,10);c.position.copyFrom(a.add(b).scale(.5));
 const direction=v.normalize();
 const up=new Vector3(0,1,0);const axis=Vector3.Cross(up,direction);const dot=Vector3.Dot(up,direction);
 if(axis.lengthSquared()>1e-7)c.rotationQuaternion=Quaternion.RotationAxis(axis.normalize(),Math.acos(Math.max(-1,Math.min(1,dot))));
 else if(dot<0)c.rotationQuaternion=Quaternion.RotationAxis(Vector3.Forward(),Math.PI);
 return c;
}
export function createBike(scene,name='player',paintHex='#f3b33e',mats=null){
 const root=new TransformNode(`${name} root`,scene);
 const lean=new TransformNode(`${name} lean + suspension`,scene);lean.parent=root;
 const visual=new TransformNode(`${name} procedural visual`,scene);visual.parent=lean;
 const paint=pbr(scene,name+' pearl metallic fairing',paintHex,.26,.42);
 const darker=pbr(scene,name+' secondary black metal','#1a2730',.37,.65);
 const matte=pbr(scene,name+' graphite composite','#151a20',.95,.04);
 const steel=pbr(scene,name+' machined aluminium','#b7c2c6',.24,.87);
 const rubber=pbr(scene,name+' vulcanized tires','#111315',1);
 const emissive=unlit(scene,name+' stop lamp','#f64c3c');
 const warm=unlit(scene,name+' headlamp','#fff3cf');
 const racingSuit=pbr(scene,name+' rider technical suit',name==='racer'?'#172c3b':'#24363c',.93);
 const suitPanel=pbr(scene,name+' rider suit seams',name==='racer'?'#fbc25e':paintHex,.73);
 const gloves=pbr(scene,name+' rider gloves','#11181d',.9);
 const helmet=pbr(scene,name+' helmet clearcoat','#ecf0ee',.20,.15);
 const visor=pbr(scene,name+' helmet tinted visor','#102b36',.13,.42);
 const wheels=[tire(scene,name+' rear',visual,rubber,0,.53,-1.13,.55),tire(scene,name+' front',visual,rubber,0,.53,1.14,.54)];
 // Twin spars / swingarm / front fork / engine block.
 box(scene,name+' swingarm',visual,darker,.30,.16,1.25,0,.66,-.65);
 rod(scene,name+' silver fork L',visual,steel,[-.19,1.38,.72],[-.19,.52,1.15],.077);
 rod(scene,name+' silver fork R',visual,steel,[.19,1.38,.72],[.19,.52,1.15],.077);
 rod(scene,name+' swingarm L',visual,steel,[-.22,.65,-.28],[-.23,.53,-1.15],.059);
 rod(scene,name+' swingarm R',visual,steel,[.22,.65,-.28],[.23,.53,-1.15],.059);
 const engine=box(scene,name+' engine block',visual,steel,.52,.54,.69,0,.80,-.06);engine.rotation.x=.07;
 for(const x of [-.28,.28]){const caseCover=sphere(scene,name+' engine head',visual,darker,.35,x,.79,-.03,12);caseCover.scaling.z=.7;}
 // The fuel tank/fairing use blended ellipsoids instead of flat rectangular primitives.
 const tank=sphere(scene,name+' sculpted fuel tank',visual,paint,1,0,1.32,.04,24);
 tank.scaling.set(.76,.48,1.02);
 const cowling=sphere(scene,name+' aerofairing',visual,paint,1.0,0,1.22,.68,24);cowling.scaling.set(.76,.55,.83);
 const hood=sphere(scene,name+' aerodynamic nose',visual,darker,.77,0,1.14,1.00,18);hood.scaling.set(.84,.75,.95);
 for(const x of [-.51,.51]){const flank=sphere(scene,name+' side fairing',visual,paint,.42,x,.96,.30,14);flank.scaling.set(.85,1.1,2.5);}
 const seat=box(scene,name+' stitched leather saddle',visual,matte,.67,.17,.79,0,1.30,-.59);
 const tail=sphere(scene,name+' streamlined tail cowl',visual,paint,.7,0,1.28,-.92,20);tail.scaling.set(.91,.42,.85);
 const lamp=box(scene,name+' red rear lamp',visual,emissive,.44,.13,.095,0,1.26,-1.27);
 const plate=box(scene,name+' license bracket',visual,steel,.41,.16,.048,0,.99,-1.30);
 const pipe=cyl(scene,name+' chrome muffler',visual,steel,.12,.16,1.22,.46,.74,-.66,12);pipe.rotation.x=Math.PI/2;
 const pipeEnd=cyl(scene,name+' exhaust end',visual,matte,.087,.087,.012,.46,.74,-1.29,12);pipeEnd.rotation.x=Math.PI/2;
 const handle=box(scene,name+' race handlebars',visual,steel,1.08,.08,.12,0,1.67,.73);
 for(const x of [-.49,.49]){
  box(scene,name+' handle grips',visual,gloves,.24,.115,.15,x,1.68,.72);
  const mirror=box(scene,name+' small mirrors',visual,darker,.19,.10,.09,x*1.34,1.80,.80);mirror.rotation.y=x*.27;
 }
 const windshield=sphere(scene,name+' smoked windshield',visual,visor,.7,0,1.62,.96,16);windshield.scaling.set(.72,.53,.15);
 const headlamp=sphere(scene,name+' projector headlight',visual,warm,.22,0,1.23,1.42,12);headlamp.scaling.z=.5;
 const headlight=new PointLight(name+' headlight',new Vector3(0,1.24,1.43),scene);headlight.parent=visual;headlight.diffuse=new Color3(1,.82,.58);headlight.specular=new Color3(1,.9,.72);headlight.range=34;headlight.intensity=.15;
 // Rider: anatomically grouped body; leans with bike. Full skeleton/animations can replace this later.
 const pelvis=box(scene,name+' rider hips',visual,racingSuit,.62,.29,.47,0,1.56,-.49);
 const chest=box(scene,name+' rider armored back',visual,racingSuit,.73,.69,.48,0,2.00,-.29);chest.rotation.x=.24;
 const spine=box(scene,name+' rider stripe',visual,suitPanel,.17,.62,.035,0,2.03,-.54);spine.rotation.x=.24;
 for(const side of [-1,1]){
  const arm=box(scene,name+' bent race arm',visual,racingSuit,.22,.65,.26,side*.50,1.88,.22);arm.rotation.x=.59;arm.rotation.z=side*.45;
  box(scene,name+' motorcycle glove',visual,gloves,.22,.2,.24,side*.49,1.64,.70);
  const thigh=box(scene,name+' leaned thigh',visual,racingSuit,.27,.66,.29,side*.34,1.37,-.55);thigh.rotation.x=.43;thigh.rotation.z=side*.17;
  const boot=box(scene,name+' racing boot',visual,gloves,.23,.43,.36,side*.39,.95,-.72);boot.rotation.x=-.30;
  box(scene,name+' knee armor',visual,suitPanel,.13,.26,.20,side*.38,1.29,-.25);
 }
 const helmetShell=sphere(scene,name+' polished full-face helmet',visual,helmet,.72,0,2.55,-.12,24);helmetShell.scaling.set(.95,1.0,1.02);
 const face=sphere(scene,name+' black helmet visor',visual,visor,.6,0,2.56,.142,20);face.scaling.set(.85,.48,.19);
 box(scene,name+' racing helmet stripe',visual,suitPanel,.09,.36,.045,0,2.77,-.45);
 const brakeLight=lamp;
 return {root,lean,visual,wheels,brakeLight,paint,suitPanel,headlight};
}
export function createCar(scene,name,bodyHex='#c85742',type='car'){
 const root=new TransformNode(name+' root',scene),visual=new TransformNode(name+' body',scene);visual.parent=root;
 const paint=pbr(scene,name+' car coated paint',bodyHex,.28,.45);
 const dark=pbr(scene,name+' car trim','#101b22',.75,.15);
 const window=pbr(scene,name+' smoked car glass','#172e3b',.17,.35);
 const chrome=pbr(scene,name+' chrome highlights','#a6b1b3',.27,.75);
 const red=unlit(scene,name+' car brake lamps','#ee4b3b');
 const lamp=unlit(scene,name+' car headlights','#ffefc0');
 const isVan=type==='van',isSports=type==='sports',isPolice=type==='police',width=isVan?2.35:isSports?2.02:2.14,height=isVan?1.1:isSports?.48:.62,length=isVan?5.5:isSports?4.5:4.25;
 box(scene,name+' underbody',visual,dark,width*.92,.25,length,0,.56,0);
 box(scene,name+' body shell',visual,paint,width,height,length,0,1.03,0);
 const hood=box(scene,name+' sculpted front hood',visual,paint,width*.98,.26,length*.30,0,1.36,length*.34);hood.rotation.x=-.055;
 const cabin=box(scene,name+' windows',visual,window,width*.80,isVan?1.28:isSports?.52:.72,length*.53,0,isVan?2.05:isSports?1.55:1.69,-.06);
 const roof=box(scene,name+' painted roof',visual,paint,width*.84,.16,length*.48,0,isVan?2.75:isSports?1.78:2.1,-.12);
 if(isPolice){
  const redLight=unlit(scene,name+' police red light','#f23b46'),blueLight=unlit(scene,name+' police blue light','#3478ff');
  box(scene,name+' police lightbar red',visual,redLight,.22,.13,.18,-.2,2.22,-.05);
  box(scene,name+' police lightbar blue',visual,blueLight,.22,.13,.18,.2,2.22,-.05);
 }
 for(const x of [-width/2+.1,width/2-.1]){
   for(const z of [-length*.32,length*.32])tire(scene,name+' tire',visual,dark,x,.54,z,.47);
   box(scene,name+' rear running light',visual,red,.32,.20,.085,x*.72,1.0,-length*.50-.04);
   box(scene,name+' front running light',visual,lamp,.30,.17,.08,x*.72,1.05,length*.50+.04);
   box(scene,name+' side mirror',visual,chrome,.21,.13,.3,x*1.09,1.65,length*.20);
 }
 box(scene,name+' rear bumper',visual,chrome,width*.89,.16,.15,0,.70,-length*.51);
 box(scene,name+' front bumper',visual,dark,width*.88,.18,.15,0,.69,length*.51);
 return {root,visual,width,length,type};
}
