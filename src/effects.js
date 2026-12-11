import {ParticleSystem,DynamicTexture,Color4,Vector3,DefaultRenderingPipeline,GlowLayer} from '@babylonjs/core';
function smokeTexture(scene){
 const tex=new DynamicTexture('smoke particle radial', {width:64,height:64},scene,false);
 const g=tex.getContext(),grad=g.createRadialGradient(32,32,1,32,32,30);
 grad.addColorStop(0,'rgba(255,255,255,0.85)');grad.addColorStop(.4,'rgba(255,255,255,0.47)');grad.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=grad;g.fillRect(0,0,64,64);tex.hasAlpha=true;tex.update();return tex;
}
export function makeEffects(scene,camera,bike){
 let pipeline=null;
 try{
  pipeline=new DefaultRenderingPipeline('Motoline filmic pipeline',true,scene,[camera]);
  pipeline.fxaaEnabled=true;pipeline.bloomEnabled=true;pipeline.bloomThreshold=.84;pipeline.bloomWeight=.075;pipeline.bloomKernel=24;
  pipeline.chromaticAberrationEnabled=false;
  pipeline.imageProcessingEnabled=true;pipeline.imageProcessing.contrast=1.19;pipeline.imageProcessing.exposure=1.10;
 }catch(e){console.warn('Post-processing fallback:',e.message);}
 const glow=new GlowLayer('Light accents glow',scene,{blurKernelSize:22});glow.intensity=.30;
 const tex=smokeTexture(scene);
 const particles=new ParticleSystem('Exhaust trail',180,scene);
 particles.particleTexture=tex;particles.emitter=new Vector3(0,0,0);
 particles.minEmitBox=new Vector3(-.08,0,-.08);particles.maxEmitBox=new Vector3(.08,.1,.08);
 particles.color1=new Color4(.84,.83,.77,.20);particles.color2=new Color4(.50,.59,.55,.12);particles.colorDead=new Color4(.42,.45,.44,0);
 particles.minSize=.08;particles.maxSize=.40;particles.minLifeTime=.20;particles.maxLifeTime=.68;
 particles.emitRate=0;particles.blendMode=ParticleSystem.BLENDMODE_STANDARD;
 particles.direction1=new Vector3(-.2,.03,-1.4);particles.direction2=new Vector3(.3,.7,-2.7);
 particles.minEmitPower=.3;particles.maxEmitPower=1.8;particles.updateSpeed=.014;particles.gravity=new Vector3(0,.6,0);
 particles.start();
 const sparks=new ParticleSystem('Impact sparks',120,scene);sparks.particleTexture=tex;sparks.minEmitBox=new Vector3(-.12,.15,-.12);sparks.maxEmitBox=new Vector3(.12,.45,.12);sparks.direction1=new Vector3(-3,1,-3);sparks.direction2=new Vector3(3,4,3);sparks.minEmitPower=2;sparks.maxEmitPower=5;sparks.minSize=.035;sparks.maxSize=.14;sparks.minLifeTime=.12;sparks.maxLifeTime=.4;sparks.color1=new Color4(1,.78,.24,1);sparks.color2=new Color4(1,.28,.06,.8);sparks.colorDead=new Color4(.3,.1,.02,0);sparks.emitRate=0;sparks.start();
 // The playable release keeps atmospheric transitions shader-driven. Heavy rain
 // particles and wet spray competed with the road, forest and traffic draw calls.
 const state={quality:3,pipeline,glow,particles,sparks,speed:0};
 return {
  update(speed,steer=0,boosting=false,dt=0){state.speed=speed;
   const p=bike.root.position;
   particles.emitter=new Vector3(p.x+.43,p.y+.82,p.z-1.34);
   particles.emitRate=state.quality>1?(boosting?Math.min(150,36+speed*1.4):speed>2?Math.min(75,6+speed*.65):0):0;
  },
  setTheme(theme){if(pipeline){pipeline.imageProcessing.exposure=theme.exposure;pipeline.imageProcessing.contrast=theme.contrast;pipeline.bloomWeight=Math.min(.11,theme.bloom*.42);pipeline.imageProcessing.vignetteEnabled=true;pipeline.imageProcessing.vignetteWeight=.48;pipeline.chromaticAberrationEnabled=false;}},
  hit(){sparks.emitter=bike.root.position.clone();sparks.manualEmitCount=state.quality===1?10:22;sparks.start();setTimeout(()=>sparks.stop(),220);document.body.classList.add('impact');setTimeout(()=>document.body.classList.remove('impact'),300);},
  quality(level){
   state.quality=level;
   if(pipeline){pipeline.bloomEnabled=level===3;pipeline.fxaaEnabled=level>=2;pipeline.chromaticAberrationEnabled=false;}
   glow.isEnabled=level>=2;sparks.capacity=level===1?45:90;particles.capacity=level===1?90:level===2?140:180;particles.emitRate=0;
  }
 };
}
