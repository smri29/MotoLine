import {Engine,Scene,FreeCamera,Vector3,Color3,Color4,HemisphericLight,DirectionalLight,ShadowGenerator} from '@babylonjs/core';
import {CONFIG,lerp,sectorAt} from './config.js';
import {makeMaterials} from './materials.js';
import {createScenery,createSky} from './scenery.js';
import {MotolineGame} from './game.js';
import {makeInput} from './input.js';
import {makeEffects} from './effects.js';
import {AudioManager} from './audio.js';
import {RaceUI} from './ui.js';
import {replaceProceduralBike,replaceTrafficModels} from './assets.js';
import {applyTextureQuality} from './quality.js';
import {THEMES,applySceneTheme} from './themes.js';
import {loadSave,savePatch} from './storage.js';
import {getConsent,setConsent} from './privacy.js';
import {initDiagnostics,reportEvent} from './telemetry.js';

const ui=new RaceUI(),canvas=document.getElementById('game'),save=loadSave();
initDiagnostics();
document.title='Motoline — Ride Beyond Limits';
const eyebrow=document.querySelector('.eyebrow');if(eyebrow)eyebrow.textContent='MOTOLINE / SEASON ZERO';
function showError(e){console.error(e);ui.error(e);}
async function initialize(){
 const params=new URLSearchParams(location.search),testMode=params.has('test');
 let selectedMode=CONFIG.modes[params.get('mode')]?params.get('mode'):CONFIG.modes[save.modeKey]?save.modeKey:'goated';
 let selectedBike=CONFIG.bikeArchetypes[params.get('bike')]?params.get('bike'):CONFIG.bikeArchetypes[save.bikeKey]?save.bikeKey:'balanced';
 const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,antialias:!testMode});
 engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio/1.08));
 const scene=new Scene(engine);
 scene.clearColor=new Color4(.58,.74,.75,1);
 scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.0017;
 scene.fogColor=new Color3(.69,.76,.73);
 scene.ambientColor=new Color3(.37,.45,.47);
 const skyFill=new HemisphericLight('Sky bounce',new Vector3(-.2,1,.1),scene);skyFill.intensity=.87;
 skyFill.groundColor=new Color3(.32,.30,.24);
 const sun=new DirectionalLight('Golden hour sun',new Vector3(.45,-.78,.55),scene);
 sun.position.set(-55,110,-85);sun.intensity=2.08;sun.diffuse=new Color3(1,.91,.76);sun.specular=new Color3(1,.85,.63);
 const camera=new FreeCamera('Velocity chase camera',new Vector3(0,5,-13),scene);
 camera.minZ=.09;camera.maxZ=1400;camera.fov=.78;scene.activeCamera=camera;
 const mats=makeMaterials(scene);
 const sky=testMode?null:createSky(scene);
 const scenery=testMode?{themes:{setTheme(){}}}:createScenery(scene,mats);
 const themeDressing=scenery.themes;
 const shadow=testMode?null:new ShadowGenerator(1024,sun);
 if(shadow){shadow.useBlurExponentialShadowMap=true;shadow.blurKernel=18;shadow.bias=.001;}
 const audio=new AudioManager(save.muted);
 let currentTheme='alpine';
 const setTheme=key=>{currentTheme=THEMES[key]?key:'alpine';const theme=applySceneTheme(scene,sun,sky,currentTheme);themeDressing.setTheme(currentTheme);audio.setWetness?.(currentTheme==='storm'?1:0);document.documentElement.style.setProperty('--theme-art',`url('${theme.art}')`);document.documentElement.style.setProperty('--theme-accent',theme.sun);return theme;};
 setTheme(currentTheme);
 let game,effects,input;
 const setQuality=level=>{
  const scale=level===3?Math.max(1,window.devicePixelRatio/1.08):level===2?Math.max(1.25,window.devicePixelRatio/1.35):Math.max(1.75,window.devicePixelRatio);
  engine.setHardwareScalingLevel(scale);
  applyTextureQuality(scene,level);
  if(effects)effects.quality(level);
  savePatch({quality:level});
  document.querySelectorAll('[data-quality]').forEach(b=>b.classList.toggle('active',Number(b.dataset.quality)===level));
  ui.toast(['','LOW GRAPHICS','MEDIUM GRAPHICS','HIGH GRAPHICS'][level]);
 };
 input=makeInput({pause:()=>game?.pause(),restart:()=>game?.restart(),mute:()=>{const on=audio.toggle();savePatch({muted:audio.muted});ui.toast(on?'SOUND ON':'SOUND MUTED');},quality:setQuality});
 game=new MotolineGame({scene,camera,input,ui,audio,effects:null,shadow,testMode,modeKey:selectedMode,bikeKey:selectedBike});
 applySceneTheme(scene,sun,sky,currentTheme,mats,game.bike);
 game.setTheme=setTheme;
 if(shadow)for(const m of game.bike.visual.getChildMeshes(false))if(m.isVisible)shadow.addShadowCaster(m);
 effects=testMode?{quality(){},setTheme(){},update(){},hit(){}}:makeEffects(scene,camera,game.bike);game.effects=effects;effects.setTheme?.(THEMES[currentTheme]);
 const recommendedQuality=()=>{const memory=navigator.deviceMemory||8,cores=navigator.hardwareConcurrency||8,mobile=matchMedia('(max-width: 800px)').matches;return memory<=3||cores<=4?1:mobile||memory<=6?2:3;};
 let bootQuality=save.quality||recommendedQuality();setQuality(bootQuality);
 if(!testMode&&CONFIG.bikeModelUrl)replaceProceduralBike(scene,game.bike,CONFIG.bikeModelUrl);
 if(!testMode&&CONFIG.modelUrls)replaceTrafficModels(scene,game.traffic,CONFIG.modelUrls);
 const startButton=document.getElementById('overlay-button');startButton.onclick=()=>{reportEvent('race_start',{mode:selectedMode,bike:selectedBike});game.start();};
 game.setMode(selectedMode);game.setBikeArchetype(selectedBike);
 document.querySelectorAll('[data-mode]').forEach(button=>{button.classList.toggle('selected',button.dataset.mode===selectedMode);button.addEventListener('click',()=>{selectedMode=button.dataset.mode;game.setMode(selectedMode);savePatch({modeKey:selectedMode});document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===selectedMode));});});
 document.querySelectorAll('[data-bike-archetype]').forEach(button=>{button.classList.toggle('selected',button.dataset.bikeArchetype===selectedBike);button.addEventListener('click',()=>{selectedBike=button.dataset.bikeArchetype;game.setBikeArchetype(selectedBike);savePatch({bikeKey:selectedBike});document.querySelectorAll('[data-bike-archetype]').forEach(b=>b.classList.toggle('selected',b.dataset.bikeArchetype===selectedBike));});});
 if(testMode)window.__motolineTest={state:()=>({speed:game.speed,coins:game.coins,nitro:game.nitro,nitroCharges:game.nitroCharges,missions:[...game.missionsDone],checkpointsPassed:game.checkpointsPassed,timeRemaining:game.timeRemaining,mode:game.modeKey,bike:game.bikeKey,sector:game.sectorKey,hazards:[...new Set(game.obstacles.map(item=>item.kind))],trafficTypes:[...new Set(game.traffic.map(item=>item.trafficType))],trafficEvents:{...game.trafficEvents}}),start:()=>game.debugStart(),startAtCheckpoint:(index=1)=>game.debugStartAtCheckpoint(index),grantCoins:(count=CONFIG.nitroCoinCost)=>game.debugGrantCoins(count),forceObstacle:(kind='roadblock')=>game.debugForceObstacle(kind),setDamage:(value=100)=>game.debugSetDamage(value),checkpoint:()=>{game.debugStart();game.z=game.nextGate+1;game.update(.016);},finish:()=>game.debugForceFinish()};
 document.getElementById('gyro')?.addEventListener('click',async()=>{const ok=await input.enableGyro();ui.toast(ok?'TILT STEERING ENABLED':'TILT STEERING UNAVAILABLE');});
 document.getElementById('privacy').onclick=()=>ui.showOverlay('PRIVACY & DATA','Motoline stores only local graphics preferences in this showcase build. It does not create accounts, collect telemetry, or upload race results. A connected release will require explicit consent and a published privacy policy.','BACK TO MENU',()=>ui.hideOverlay());
 const consentBanner=document.getElementById('consent-banner'),consent=getConsent();
 const closeConsent=choice=>{setConsent(choice);consentBanner?.classList.add('hidden');reportEvent('consent_updated',{analytics:Boolean(choice.analytics),crashReporting:Boolean(choice.crashReporting)});};
 consentBanner?.classList.toggle('hidden',consent.decided);
 document.querySelector('[data-consent="essential"]')?.addEventListener('click',()=>closeConsent({analytics:false,crashReporting:false}));
 document.querySelector('[data-consent="allow"]')?.addEventListener('click',()=>closeConsent({analytics:true,crashReporting:true}));
 document.getElementById('mute').onclick=()=>{const on=audio.toggle();savePatch({muted:audio.muted});ui.toast(on?'SOUND ON':'SOUND MUTED');};
 document.querySelectorAll('[data-quality]').forEach(b=>b.addEventListener('click',()=>setQuality(Number(b.dataset.quality))));
 const settingsPanel=document.getElementById('settings-panel');
 const toggleSettings=()=>settingsPanel?.classList.toggle('hidden');
 document.getElementById('settings')?.addEventListener('click',toggleSettings);
 document.getElementById('settings-close')?.addEventListener('click',()=>settingsPanel?.classList.add('hidden'));
 document.getElementById('settings-gyro')?.addEventListener('click',async()=>{const ok=await input.enableGyro();ui.toast(ok?'TILT STEERING ENABLED':'TILT STEERING UNAVAILABLE');});
 document.getElementById('settings-mute')?.addEventListener('click',()=>{const on=audio.toggle();savePatch({muted:audio.muted});ui.toast(on?'SOUND ON':'SOUND MUTED');});
 const garagePanel=document.getElementById('garage-panel');
 document.getElementById('garage')?.addEventListener('click',()=>garagePanel?.classList.toggle('hidden'));
 document.getElementById('garage-close')?.addEventListener('click',()=>garagePanel?.classList.add('hidden'));
 document.querySelectorAll('[data-garage-bike]').forEach(button=>button.addEventListener('click',()=>{const image=document.getElementById('garage-bike-hero');if(image)image.src=button.dataset.garageBike;const paint=button.dataset.paint||'#e33f45';const archetype=button.dataset.garageBike.includes('viper')?'sprint':button.dataset.garageBike.includes('cobra')?'grip':'balanced';selectedBike=archetype;game.setBikeArchetype(archetype);if(game?.bike?.paint)game.bike.paint.albedoColor=Color3.FromHexString(paint);savePatch({bikeKey:archetype,bikePaint:paint,bikePreview:button.dataset.garageBike});document.querySelectorAll('[data-bike-archetype]').forEach(b=>b.classList.toggle('selected',b.dataset.bikeArchetype===selectedBike));}));
 document.querySelectorAll('[data-garage-rider]').forEach(button=>button.addEventListener('click',()=>{const accent=button.dataset.accent||'#fbc25e';if(game?.bike?.suitPanel)game.bike.suitPanel.albedoColor=Color3.FromHexString(accent);savePatch({riderAccent:accent});}));
 const savedBike=document.querySelector(`[data-garage-bike][data-garage-bike="${CSS.escape(save.bikePreview)}"]`);
 if(savedBike&&!params.has('bike')) savedBike.click();
 if(!params.has('bike')&&CONFIG.bikeArchetypes[save.bikeKey]){selectedBike=save.bikeKey;game.setBikeArchetype(selectedBike);}
 if(game?.bike?.suitPanel) game.bike.suitPanel.albedoColor=Color3.FromHexString(save.riderAccent);
 const last={t:performance.now(),fps:0,sum:0,count:0};
 const environmentKeys=CONFIG.sectors.map(sector=>sector.theme);let environmentIndex=-1,fromKey='alpine',toKey='alpine',fromTheme=THEMES.alpine,toTheme=THEMES.alpine,atmosphereBlend=1,atmosphereApplyClock=1;
 const themeCache=Object.fromEntries(Object.entries(THEMES).map(([key,theme])=>[key,{clear:Color3.FromHexString(theme.clear),fog:Color3.FromHexString(theme.fog),ambient:Color3.FromHexString(theme.ambient),sun:Color3.FromHexString(theme.sun),dir:new Vector3(...theme.sunDir).normalize()}]));
 const blendClear=new Color3(),blendFog=new Color3(),blendAmbient=new Color3(),blendSun=new Color3(),blendDir=new Vector3();
 const blendColor=(a,b,t,out)=>{out.r=a.r+(b.r-a.r)*t;out.g=a.g+(b.g-a.g)*t;out.b=a.b+(b.b-a.b)*t;return out;};
 const syncEnvironment=dt=>{const currentSector=sectorAt(game.z),next=Math.max(0,environmentKeys.indexOf(currentSector.theme));if(next!==environmentIndex){if(environmentIndex<0){fromKey=environmentKeys[next];toKey=fromKey;fromTheme=THEMES[fromKey];toTheme=fromTheme;atmosphereBlend=1;}else{fromKey=toKey;toKey=environmentKeys[next];fromTheme=toTheme;toTheme=THEMES[toKey];atmosphereBlend=0;}environmentIndex=next;themeDressing.setTheme(currentSector.theme,currentSector.key);audio.setWetness?.(currentSector.wetness||0);}
  atmosphereBlend=environmentIndex===0&&fromTheme===toTheme?1:Math.min(1,atmosphereBlend+dt/7);
  atmosphereApplyClock+=dt;if(atmosphereApplyClock<.033)return;atmosphereApplyClock=0;
  const t=atmosphereBlend,from=themeCache[fromKey],to=themeCache[toKey],clear=blendColor(from.clear,to.clear,t,blendClear),fog=blendColor(from.fog,to.fog,t,blendFog),ambient=blendColor(from.ambient,to.ambient,t,blendAmbient),sunColor=blendColor(from.sun,to.sun,t,blendSun);blendDir.x=from.dir.x+(to.dir.x-from.dir.x)*t;blendDir.y=from.dir.y+(to.dir.y-from.dir.y)*t;blendDir.z=from.dir.z+(to.dir.z-from.dir.z)*t;blendDir.normalize();
  scene.clearColor.r=clear.r;scene.clearColor.g=clear.g;scene.clearColor.b=clear.b;scene.fogColor.copyFrom(fog);scene.ambientColor.copyFrom(ambient);scene.fogDensity=lerp(fromTheme.fogDensity,toTheme.fogDensity,t);sun.diffuse.copyFrom(sunColor);sun.specular.copyFrom(sunColor);sun.intensity=lerp(fromTheme.sunIntensity,toTheme.sunIntensity,t);sun.direction.copyFrom(blendDir);mats.road.roughness=lerp(fromTheme.roadRoughness,toTheme.roadRoughness,t);mats.road.metallic=lerp(fromTheme.roadMetallic,toTheme.roadMetallic,t);game.bike.headlight.intensity=lerp(fromTheme.headlights,toTheme.headlights,t);sky?.setBlend?.(fromTheme,toTheme,t);};
 engine.runRenderLoop(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-last.t)/1000);last.t=now;
  try{game.update(dt);syncEnvironment(dt);ui.tick();scene.render();last.sum+=dt;last.count++;
   if(last.sum>.65){last.sum=0;last.count=0;}}
  catch(e){engine.stopRenderLoop();showError(e);}
 });
 window.addEventListener('resize',()=>engine.resize());
 // Start menu deliberately stays visible; this frame renders a complete, visible 3D scene underneath.
}
initialize().catch(showError);
