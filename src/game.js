import {Vector3,MeshBuilder,StandardMaterial,Color3,TransformNode} from '@babylonjs/core';
import {createBike,createCar} from './vehicles.js';
import {configureModelLOD,tintImportedModel} from './assets.js';
import {CONFIG,clamp,lerp,seededRandom,sectorAt} from './config.js';
import {trackX,trackY,trackDY,trackDX,trackAngle,trackBank,pose} from './track.js';

const RACE_LANES=[-6.1,-2.6];
const ONCOMING_LANES=[2.6,6.1];
const IMPACT_DAMAGE=20;
const RIVAL_PROFILES=[
 {key:'hunter',label:'THE HUNTER',skill:1.08,aggression:1.35,defense:.55,mistake:.035},
 {key:'technician',label:'THE TECHNICIAN',skill:1.02,aggression:.72,defense:.82,mistake:.012},
 {key:'blocker',label:'THE BLOCKER',skill:.98,aggression:.9,defense:1.38,mistake:.02},
 {key:'rookie',label:'THE ROOKIE',skill:.9,aggression:.68,defense:.62,mistake:.09},
];

export class MotolineGame {
 constructor({scene,camera,input,ui,audio,effects,shadow,testMode=false,modeKey='goated',bikeKey='balanced'}){
  Object.assign(this,{scene,camera,input,ui,audio,effects,shadow,testMode});
  this.modeKey=CONFIG.modes[modeKey]?modeKey:'goated';this.bikeKey=CONFIG.bikeArchetypes[bikeKey]?bikeKey:'balanced';this.bikeSpec=CONFIG.bikeArchetypes[this.bikeKey];
  this.bike=createBike(scene,'racer',this.bikeSpec.paint);
  this.mode=this.modeKey;
  this.pickups=[];this.obstacles=[];this.createRaceObjects();
  this.traffic=[];this.makeTraffic();
  this.reset();
 }
 scoreMultiplier(){return 1+Math.min(5,Math.floor(this.combo))*.1;}
 addPoints(amount,type='bonus',scaled=true){
  const awarded=scaled?Math.round(amount*this.scoreMultiplier()):Math.round(amount);
  this.score=Math.max(0,this.score+awarded);
  if(this.scoreBreakdown)this.scoreBreakdown[type]=(this.scoreBreakdown[type]||0)+awarded;
  return awarded;
 }
 createRaceObjects(){
  const coinMat=new StandardMaterial('coin gold',this.scene);coinMat.diffuseColor=new Color3(1,.61,.12);coinMat.emissiveColor=new Color3(.34,.12,.015);coinMat.specularColor=new Color3(1,.85,.42);
  const coinEdge=new StandardMaterial('coin edge',this.scene);coinEdge.diffuseColor=new Color3(.98,.38,.04);coinEdge.emissiveColor=new Color3(.22,.04,.01);
  for(let i=0;i<CONFIG.coinCount;i++){const z=CONFIG.coinStart+i*CONFIG.coinSpacing,lane=RACE_LANES[i%RACE_LANES.length],p=pose(z,lane),root=new TransformNode(`coin ${i}`,this.scene);root.position.set(p.x,p.y+1.12,p.z);root.rotation.y=p.a;const disk=MeshBuilder.CreateCylinder(`coin face ${i}`,{diameter:.82,height:.13,tessellation:32},this.scene);disk.parent=root;disk.material=coinMat;disk.rotation.x=Math.PI/2;const rim=MeshBuilder.CreateTorus(`coin rim ${i}`,{diameter:.82,thickness:.075,tessellation:24},this.scene);rim.parent=root;rim.material=coinEdge;rim.rotation.x=Math.PI/2;this.pickups.push({mesh:root,z,lane,taken:false});}
  const hazardMat=new StandardMaterial('road hazard red',this.scene);hazardMat.diffuseColor=new Color3(.86,.08,.035);hazardMat.emissiveColor=new Color3(.22,.015,.005);
  const hazardGold=new StandardMaterial('road hazard yellow',this.scene);hazardGold.diffuseColor=new Color3(1,.62,.08);hazardGold.emissiveColor=new Color3(.18,.06,.005);
  const oilMat=new StandardMaterial('oil slick black',this.scene);oilMat.diffuseColor=new Color3(.035,.045,.05);oilMat.specularColor=new Color3(.6,.65,.7);
  const debrisMat=new StandardMaterial('road debris orange',this.scene);debrisMat.diffuseColor=new Color3(.55,.22,.06);debrisMat.emissiveColor=new Color3(.08,.02,.005);
  const gravelMat=new StandardMaterial('loose gravel',this.scene);gravelMat.diffuseColor=new Color3(.38,.32,.23);gravelMat.specularColor=new Color3(.12,.1,.08);
  const policeBlue=new StandardMaterial('police blue',this.scene);policeBlue.diffuseColor=new Color3(.08,.26,.72);policeBlue.emissiveColor=new Color3(.02,.08,.32);
  for(let i=0;i<18;i++){
   const z=420+i*285,lane=RACE_LANES[i%RACE_LANES.length],p=pose(z,lane),kind=['roadblock','oil','branch','gravel','cones','movingBarrier','policeBlock'][i%7],root=new TransformNode(`${kind} hazard ${i}`,this.scene);
   root.position.set(p.x,p.y,p.z);root.rotation.y=p.a;
   if(kind==='roadblock'){
    const barrier=MeshBuilder.CreateBox(`hard barrier ${i}`,{width:3.5,height:1.12,depth:.48},this.scene);barrier.parent=root;barrier.material=hazardMat;barrier.position.y=.58;
    for(const x of [-1.2,0,1.2]){const stripe=MeshBuilder.CreateBox(`barrier warning stripe ${i}`,{width:.32,height:1.18,depth:.52},this.scene);stripe.parent=root;stripe.material=hazardGold;stripe.position.set(x,.58,-.02);stripe.rotation.z=-.52;}
    const lamp=MeshBuilder.CreateSphere(`barrier beacon ${i}`,{diameter:.2,segments:10},this.scene);lamp.parent=root;lamp.material=hazardGold;lamp.position.set(0,1.35,-.02);
   }else if(kind==='oil'){
    const slick=MeshBuilder.CreateCylinder(`oil slick ${i}`,{diameter:3.9,height:.025,tessellation:32},this.scene);slick.parent=root;slick.material=oilMat;slick.scaling.x=1.35;slick.rotation.z=.12;
   }else if(kind==='branch'){
    const branch=MeshBuilder.CreateCylinder(`fallen branch ${i}`,{diameter:.24,height:3.8,tessellation:10},this.scene);branch.parent=root;branch.material=debrisMat;branch.rotation.z=1.12;branch.position.y=.18;
    for(const x of [-.7,.55]){const twig=MeshBuilder.CreateCylinder(`branch twig ${i}`,{diameter:.1,height:1.1,tessellation:8},this.scene);twig.parent=root;twig.material=debrisMat;twig.rotation.z=x;twig.position.set(x*.55,.2,x*.35);}
   }else if(kind==='gravel'){
    const gravel=MeshBuilder.CreateCylinder(`loose gravel patch ${i}`,{diameter:4.7,height:.035,tessellation:24},this.scene);gravel.parent=root;gravel.material=gravelMat;gravel.scaling.x=1.3;
    for(let pebble=0;pebble<12;pebble++){const stone=MeshBuilder.CreateSphere(`gravel stone ${i}-${pebble}`,{diameter:.12+(pebble%3)*.04,segments:6},this.scene);stone.parent=root;stone.material=debrisMat;stone.position.set((pebble%4-1.5)*.65,.08,Math.floor(pebble/4)*.32-.45);}
   }else if(kind==='movingBarrier'){
    const barrier=MeshBuilder.CreateBox(`moving barrier ${i}`,{width:3.1,height:1.05,depth:.5},this.scene);barrier.parent=root;barrier.material=hazardMat;barrier.position.y=.55;
    for(const x of [-1.1,0,1.1]){const stripe=MeshBuilder.CreateBox(`moving barrier stripe ${i}`,{width:.3,height:1.1,depth:.55},this.scene);stripe.parent=root;stripe.material=hazardGold;stripe.position.set(x,.56,0);stripe.rotation.z=-.55;}
   }else if(kind==='policeBlock'){
    for(const x of [-1.6,1.6]){const car=MeshBuilder.CreateBox(`police block unit ${i}`,{width:1.25,height:.8,depth:2.25},this.scene);car.parent=root;car.material=policeBlue;car.position.set(x,.55,0);}
    const light=MeshBuilder.CreateBox(`police block lightbar ${i}`,{width:4.8,height:.16,depth:.2},this.scene);light.parent=root;light.material=hazardGold;light.position.y=1.25;
   }else if(kind==='cones'){
    for(const x of [-1.35,0,1.35]){const cone=MeshBuilder.CreateCylinder(`traffic cone ${i}`,{diameterTop:.08,diameterBottom:.42,height:.8,tessellation:12},this.scene);cone.parent=root;cone.material=hazardGold;cone.position.set(x,.4,Math.sin(x)*.35);}
   }else{
    for(const x of [-.8,.6]){const piece=MeshBuilder.CreateBox(`debris piece ${i}`,{width:.7,height:.25,depth:.42},this.scene);piece.parent=root;piece.material=debrisMat;piece.position.set(x,.18,x*.3);piece.rotation.z=x*.4;}
   }
   this.obstacles.push({mesh:root,z,lane,baseLane:lane,kind,hit:false,passed:false,radius:kind==='oil'?2.6:kind==='gravel'?2.5:kind==='policeBlock'?2.8:kind==='movingBarrier'?2.25:kind==='branch'?2.15:kind==='cones'?2.2:1.8,damage:kind==='oil'?8:kind==='gravel'?5:kind==='branch'?12:kind==='movingBarrier'?24:kind==='policeBlock'?28:20,speedLoss:kind==='gravel'?.72:kind==='oil'?.82:kind==='branch'?.66:kind==='movingBarrier'?.5:kind==='policeBlock'?.42:.58});
  }
 }
 setMode(modeKey=this.modeKey){this.modeKey=CONFIG.modes[modeKey]?modeKey:'goated';this.mode=this.modeKey;this.reset();this.ui.configureMode(CONFIG.modes[this.modeKey]);}
 setBikeArchetype(bikeKey){if(!CONFIG.bikeArchetypes[bikeKey])return;this.bikeKey=bikeKey;this.bikeSpec=CONFIG.bikeArchetypes[bikeKey];if(this.bike?.paint)this.bike.paint.albedoColor=Color3.FromHexString(this.bikeSpec.paint);tintImportedModel(this.bike,this.bikeSpec.paint?Color3.FromHexString(this.bikeSpec.paint):null);}
 makeTraffic(){
  const rng=seededRandom(8892),colors=['#ca5141','#f2efdc','#226b7f','#be9341','#6e7f90','#bf6958','#414b61'];
  const trafficCount=this.testMode?8:CONFIG.trafficCount;
  for(let i=0;i<trafficCount;i++){
   const direction=i%3===0?-1:1;
   const rival=i%4===0&&direction>0;
   const trafficType=rival?'rival':i%11===1?'police':i%7===0?'van':i%5===0?'sports':'car';
   const entity=rival?createBike(this.scene,'opponent '+i,colors[i%colors.length]):createCar(this.scene,`${trafficType} traffic ${i}`,colors[i%colors.length],trafficType);
   configureModelLOD(entity.root,300);
   const baseSpeed=rival?66+rng()*12:45+rng()*22;
   const profile=rival?RIVAL_PROFILES[this.traffic?.filter(x=>x.rival).length%RIVAL_PROFILES.length]:null;
   const lane=direction<0?ONCOMING_LANES[i%ONCOMING_LANES.length]:RACE_LANES[i%RACE_LANES.length];
   const t={entity,rival,direction,z:260+i*185+rng()*68,lane,desiredLane:lane,speed:baseSpeed,baseSpeed,seed:i*.51,nearMissAt:-10,skill:(.82+rng()*.22)*(profile?.skill||1),behavior:rival?'rival':'civilian',trafficType,laneTimer:0,profile,mistakeUntil:0,attackCooldown:0,emergencyBrakeUntil:0,lastPlayerPass:-10,passedPlayer:false,slipstreamAt:-10};
   this.traffic.push(t);
    // Shadows for only nearby moving vehicles are added by distance in place(), not every instance.
    }
  }
  reset(){
  this.z=CONFIG.startingZ;this.offset=-3.8;this.speed=0;this.topSpeed=0;this.elapsed=0;this.score=0;this.scoreBreakdown={distance:0,coins:0,combat:0,checkpoints:0,nearMiss:0,hazards:0,missions:0,bonuses:0,traffic:0};this.coins=0;this.combo=0;this.bestCombo=0;this.nearMisses=0;this.cleanHazards=0;this.nitro=0;this.nitroCoinProgress=0;this.nitroCharges=0;this.nitroChargesEarned=0;this.boosting=false;this.boostKeyWasDown=false;this.boostSeconds=0;this.cleanCheckpoints=0;this.missionsDone=[false,false,false];this.hits=0;this.attackCooldown=0;this.attackFlash=0;this.cameraShake=0;this.trafficEvents={nearMiss:0,slipstream:0,overtake:0,blockedLane:0,emergencyBrake:0};this.trafficToastAt=-10;
  this.modeConfig=CONFIG.modes[this.modeKey];this.timeRemaining=this.modeConfig.timeLimit;
  this.sector=sectorAt(this.z);this.sectorKey=this.sector.key;this.sectorsCompleted=0;this.sectorStartZ=this.z;this.sectorStartTime=0;this.sectorStartCoins=0;this.sectorStartHits=0;this.sectorResults=[];
  this.lean=0;this.lateralSpeed=0;this.damage=0;this.crashes=0;this.edgeHitCooldown=0;this.lastHit=-10;this.nextGate=CONFIG.checkpointEvery;this.checkpointsPassed=0;this.checkpointScore=0;this.checkpointResults=[];this.checkpointStartZ=this.z;this.checkpointStartTime=0;this.checkpointStartCoins=0;this.checkpointStartHits=0;this.checkpointStartRank=this.rank;this.suspensionCompression=0;this.airborneTime=0;this.verticalVelocity=0;this.lastTrackSlope=trackDY(this.z);
  this.rank=1+this.traffic.filter(t=>t.rival&&t.direction>0).length;this.checkpointStartRank=this.rank;
  this.running=false;this.paused=true;this.finished=false;this.ending=false;this.finishSuccess=false;this.finishTimer=0;this.gas=false;this.brake=false;this.countdown=0;this.countdownBeat=0;
  const rng=seededRandom(8892);
  for(let i=0;i<this.traffic.length;i++){const t=this.traffic[i];t.z=260+i*185+rng()*68;t.direction=i%3===0?-1:1;t.lane=t.direction<0?ONCOMING_LANES[i%ONCOMING_LANES.length]:RACE_LANES[i%RACE_LANES.length];t.desiredLane=t.lane;t.speed=t.baseSpeed;t.hitUntil=0;t.nearMissAt=-10;t.laneTimer=0;t.mistakeUntil=0;t.attackCooldown=0;t.aiBoostUntil=0;t.emergencyBrakeUntil=0;t.lastPlayerPass=-10;t.passedPlayer=false;t.slipstreamAt=-10;t.sirenAt=-10;}
  this.pickups.forEach(x=>{x.taken=false;x.mesh.setEnabled(true);});this.obstacles.forEach(x=>{x.hit=false;x.passed=false;x.mesh.setEnabled(true);x.lane=x.baseLane;x.motionPhase=0;});
  this.audio?.setSectorIntensity?.(this.sector.music);this.place(0);this.ui.update(this);this.audio?.setActive(false);
 }
 checkpointGrade({clean,avgSpeed,coins}){if(!clean)return 'C';if(avgSpeed>=220&&coins>=2)return 'S';if(avgSpeed>=180||coins>=2)return 'A';if(avgSpeed>=135)return 'B';return 'C';}
 makeCheckpointSummary(){
  const elapsed=Math.max(.1,this.elapsed-this.checkpointStartTime),distance=Math.max(1,this.z-this.checkpointStartZ);
  const avgSpeed=distance/elapsed*3.6,coins=Math.max(0,this.coins-this.checkpointStartCoins),clean=this.crashes===this.checkpointStartHits;
  const ahead=this.traffic.filter(t=>t.rival&&t.direction>0&&t.z>this.z).sort((a,b)=>a.z-b.z)[0];
  const rivalGap=ahead?Math.max(0,(ahead.z-this.z)/Math.max(1,this.speed)):0;
  return {index:this.checkpointsPassed+1,sector:this.sector.label,time:this.ui.formatTime(elapsed),avgSpeed:Math.round(avgSpeed),clean,coins,rivalGap:Math.max(0,rivalGap),rank:this.rank,grade:this.checkpointGrade({clean,avgSpeed,coins})};
 }
 recordSectorResult(){
  const elapsed=Math.max(.1,this.elapsed-this.sectorStartTime),distance=Math.max(1,this.z-this.sectorStartZ);
  this.sectorResults.push({sector:this.sector.label,time:this.ui.formatTime(elapsed),avgSpeed:Math.round(distance/elapsed*3.6),clean:this.crashes===this.sectorStartHits,coins:this.coins-this.sectorStartCoins,rank:this.rank});
 }
 completeMission(index,label){if(this.missionsDone[index])return;this.missionsDone[index]=true;this.addPoints(CONFIG.missionReward,'missions',false);this.ui.toast(`${label} COMPLETE`);this.ui.reward(`+${CONFIG.missionReward}`);}
 updateMissionState(){
  if(this.nitroChargesEarned>=1)this.completeMission(0,'NITRO CHARGE');
  if(this.cleanCheckpoints>=3)this.completeMission(1,'CLEAN SECTORS');
  if(this.boostSeconds>=8)this.completeMission(2,'BOOST RUN');
 }
 debugGrantCoins(count=CONFIG.nitroCoinCost){for(let i=0;i<count;i++){this.coins++;this.nitroCoinProgress++;if(this.nitroCoinProgress>=CONFIG.nitroCoinCost){this.nitroCoinProgress-=CONFIG.nitroCoinCost;this.nitroCharges++;this.nitroChargesEarned++;}}this.updateMissionState();this.ui.update(this);}
 debugStart(){this.running=true;this.paused=false;this.countdown=0;this.audio.setState?.('racing');this.ui.hideOverlay();this.ui.update(this);}
 debugStartAtCheckpoint(index=1){this.debugStart();const gate=clamp(Math.floor(index),1,6)*CONFIG.checkpointEvery;this.z=gate-2;this.nextGate=gate;this.place(0);this.ui.update(this);}
 debugForceObstacle(kind='roadblock'){const item=this.obstacles.find(obstacle=>obstacle.kind===kind)||this.obstacles[0];item.z=this.z+2.2;item.lane=this.offset;item.baseLane=this.offset;item.hit=false;item.passed=false;item.mesh.setEnabled(true);return item.kind;}
 debugSetDamage(value=100){this.damage=clamp(Number(value)||0,0,100);this.ui.update(this);}
 debugForceFinish(){this.debugStart();this.z=CONFIG.raceLength-20;this.nextGate=CONFIG.raceLength+1;this.update(.016);}
 async start(){
  try{await this.audio.unlock();}catch(e){console.warn('Audio unavailable:',e.message);}
  this.running=true;this.paused=false;this.countdown=3.2;this.countdownBeat=4;this.ui.hideOverlay();this.audio.setActive(true);this.audio.setState?.('countdown');this.audio.playSfx?.('countdown_tick',.42);this.ui.toast('3');
 }
 pause(){
  if(this.finished||this.ending)return;
  if(!this.running){this.start();return;}
  this.paused=!this.paused;this.audio.setActive(!this.paused);if(this.paused)this.audio.setState?.('paused');
  if(this.paused)this.ui.showOverlay('RACE PAUSED','Take your time. Your next checkpoint is up the mountain.','RESUME RACE',()=>this.pause());
  else this.ui.hideOverlay();
 }
 restart(){this.reset();this.start();}
 finish(success){
  if(this.ending||this.finished)return;
  this.ending=true;this.finishSuccess=success;this.finishTimer=0;this.gas=false;this.brake=false;this.boosting=false;this.audio.setActive(true);if(success)this.audio.finish?.();this.ui.toast(success?'FINISH LINE':'BIKE DOWN');
 }
 completeFinish(){
  const success=this.finishSuccess;if(success&&(!this.sectorResults.length||this.sectorResults[this.sectorResults.length-1].sector!==this.sector.label))this.recordSectorResult();this.ending=false;this.finished=true;this.paused=true;this.running=false;this.audio.setActive(false);
  const expired=this.timeRemaining!==null&&this.timeRemaining<=0;
  const lastCheckpoint=this.checkpointResults[this.checkpointResults.length-1],lastSector=this.sectorResults[this.sectorResults.length-1];
  this.ui.showOverlay(success?'RACE COMPLETE':'RACE OVER',success?
   `Finished in ${this.ui.formatTime(this.elapsed)}\nScore ${this.score.toLocaleString()}  •  Rank ${this.rank}\nCheckpoints ${this.checkpointsPassed}/${Math.floor((CONFIG.raceLength-22)/CONFIG.checkpointEvery)}  •  Bonus ${this.checkpointScore.toLocaleString()}\nLast sector ${lastSector?.sector||this.sector.label}  •  Avg ${lastSector?.avgSpeed||0} KM/H\nLast grade ${lastCheckpoint?.grade||'—'}  •  Clean ${this.cleanCheckpoints}\nTop speed ${Math.round(this.topSpeed*3.6)} KM/H  •  Coins ${this.coins}\nTraffic: ${this.trafficEvents.overtake} overtakes  •  ${this.trafficEvents.slipstream} slipstreams\nNear misses ${this.nearMisses}  •  Impacts ${this.crashes}  •  Best combo x${Math.max(1,Math.floor(this.bestCombo)+1)}`:
   (expired?'The clock reached zero. Push harder next run.':'Your motorcycle sustained too much damage. Try a cleaner racing line.'),'RACE AGAIN',()=>this.restart());
 }
 update(dt){
  dt=Math.min(.055,Math.max(0,dt));
  if(this.ending){
   this.finishTimer+=dt;this.gas=false;this.brake=false;this.boosting=false;this.speed=Math.max(0,this.speed-(this.finishSuccess?24:34)*dt);this.lateralSpeed*=Math.exp(-5.5*dt);this.z+=this.speed*dt;this.place(dt);this.effects?.update(this.speed,0,false,dt);this.audio.update(this.speed,false,false,false);this.ui.update(this);if(this.finishTimer>=1.25)this.completeFinish();return;
  }
  if(this.paused||this.finished){this.effects?.update(0,0);return;}
  if(this.countdown>0){
   this.countdown=Math.max(0,this.countdown-dt);
   const beat=Math.ceil(this.countdown);
   if(beat!==this.countdownBeat){this.countdownBeat=beat;if(beat>0){this.audio.playSfx?.('countdown_tick',.42);this.ui.toast(String(beat));}else{this.audio.playSfx?.('race_go',.65);this.ui.toast('GO');}}
   this.audio.setState?.('countdown');
   this.audio.update(0,false,false,false);this.ui.update(this);return;
  }
  // The clock starts on GO, not when the rider opens the start gate.
  this.elapsed+=dt;
  if(this.timeRemaining!==null)this.timeRemaining-=dt;
  this.gas=this.input.isDown('gas');this.brake=this.input.isDown('brake');
  const boostHeld=this.input.isDown('boost');
  if(boostHeld&&!this.boostKeyWasDown&&this.nitro<=0&&this.nitroCharges>0&&this.speed>CONFIG.nitroMinSpeed){this.nitroCharges--;this.nitro=100;this.ui.toast('NITRO ENGAGED');}
  this.boostKeyWasDown=boostHeld;
  this.boosting=boostHeld&&this.nitro>0&&this.speed>CONFIG.nitroMinSpeed;
  if(this.boosting)this.nitro=clamp(this.nitro-(100/this.bikeSpec.nitroDuration)*dt,0,100);
  if(this.boosting)this.boostSeconds+=dt;
  this.attackCooldown=Math.max(0,this.attackCooldown-dt);this.attackFlash=Math.max(0,this.attackFlash-dt);this.cameraShake=Math.max(0,this.cameraShake-dt*1.8);if(this.boosting)this.cameraShake=Math.max(this.cameraShake,.035);
  const steer=this.input.steer?this.input.steer():(this.input.isDown('right')?1:0)-(this.input.isDown('left')?1:0);
  const ratio=clamp(this.speed/this.bikeSpec.topSpeed,0,1.3);
  const surface=this.offset>CONFIG.roadHalfWidth-.55?this.bikeSpec.shoulderGrip:1;
  const acceleration=this.gas?this.bikeSpec.accel/(this.bikeSpec.weight||1):-(7+ratio*12)/(this.bikeSpec.weight||1);
  const braking=this.brake?this.bikeSpec.brake*(.82+this.bikeSpec.grip*.18):0;
  this.speed=clamp(this.speed+(acceleration+((this.boosting?28:0)*this.bikeSpec.weight)-braking)*dt,0,this.bikeSpec.topSpeed+(this.boosting?9:0));
  this.topSpeed=Math.max(this.topSpeed,this.speed);
  const steeringGrip=this.boosting?this.bikeSpec.nitroSteering:1;
  const instability=1+Math.max(0,ratio-.62)*(1.22-this.bikeSpec.steeringStability)*1.55;
  const steeringForce=(18+ratio*38)*this.bikeSpec.cornering*steeringGrip/instability;
  this.lateralSpeed+=steer*steeringForce*dt;
  this.lateralSpeed*=Math.exp(-this.bikeSpec.handling*this.bikeSpec.grip*surface*dt);
  const curve=(trackDX(this.z+8)-trackDX(this.z-8))/16*(this.sector.curve||1);
  this.lateralSpeed-=curve*this.speed*this.speed*.025*this.bikeSpec.cornering*dt;
  this.offset+=this.lateralSpeed*dt;
   const asphaltLimit=CONFIG.roadHalfWidth-.55,guardrailLimit=CONFIG.shoulderHalfWidth-.35;
   this.edgeHitCooldown=Math.max(0,this.edgeHitCooldown-dt);
   if(Math.abs(this.offset)>asphaltLimit){const shoulderDepth=Math.min(1,(Math.abs(this.offset)-asphaltLimit)/2.2);this.speed=Math.max(0,this.speed-(24+shoulderDepth*34)*(1.15-this.bikeSpec.shoulderGrip)*dt);this.lateralSpeed*=Math.pow(.97-this.bikeSpec.shoulderGrip*.02,dt*60);this.suspensionCompression=clamp(this.suspensionCompression+shoulderDepth*dt*2,0,1);}
   // Motoline uses left-side race traffic: the yellow centre line is a hard
   // boundary, so a rival or player can never drift into oncoming traffic.
   if(this.offset>-.62){this.offset=-.62;this.lateralSpeed=Math.min(0,this.lateralSpeed);}
   if(Math.abs(this.offset)>guardrailLimit){
    this.offset=Math.sign(this.offset)*guardrailLimit;this.lateralSpeed=-Math.sign(this.offset)*Math.abs(this.lateralSpeed)*.55;
    if(this.edgeHitCooldown<=0){this.edgeHitCooldown=.7;this.crashes++;this.damage=clamp(this.damage+IMPACT_DAMAGE,0,100);this.speed*=.58*(.9+this.bikeSpec.recovery*.1);this.lateralSpeed*=.55;this.cameraShake=Math.max(this.cameraShake,.12);this.audio.impact();this.effects?.hit();}
   }
   const slope=trackDY(this.z);
   const crest=Math.abs(slope-this.lastTrackSlope)>0.11&&this.speed>34;
   if(crest&&!this.airborneTime){this.airborneTime=.18+Math.min(.16,Math.abs(slope)*.2);this.verticalVelocity=Math.max(0,this.speed*.012);}
   if(this.airborneTime>0){this.airborneTime=Math.max(0,this.airborneTime-dt);this.verticalVelocity=Math.max(0,this.verticalVelocity-18*dt);this.suspensionCompression=clamp(this.suspensionCompression+dt*.9,0,1);if(this.airborneTime===0){this.speed*=.985+.015*this.bikeSpec.recovery;this.lateralSpeed*=.78+.18*this.bikeSpec.recovery;this.ui.toast('LANDING  /  RECOVERED');}}
   this.suspensionCompression=lerp(this.suspensionCompression,0,Math.min(1,dt*(3.5+this.bikeSpec.suspension*3)));this.lastTrackSlope=slope;
  this.z+=this.speed*dt;
   if(this.input.isDown('attack')&&this.attackCooldown<=0){this.attackCooldown=.8;for(const t of this.traffic){if(!t.rival||Math.abs(t.z-this.z)>8||Math.abs(t.lane-this.offset)>3)continue;t.speed=Math.max(10,t.speed-18);t.hitUntil=this.elapsed+.65;this.addPoints(350,'combat');this.combo=Math.min(8,this.combo+1.4);this.attackFlash=.22;this.cameraShake=Math.max(this.cameraShake,.12);this.audio.combat?.();this.effects?.hit();break;}}
   this.addPoints(Math.max(0,this.speed*dt*(this.boosting?3.2:1.8)),'distance');this.combo=this.gas?Math.min(8,this.combo+dt*(this.boosting?1.1:.5)):Math.max(0,this.combo-dt);this.bestCombo=Math.max(this.bestCombo,this.combo);
  for(const item of this.pickups){if(!item.taken&&Math.abs(item.z-this.z)<3&&Math.abs(item.lane-this.offset)<1.8){item.taken=true;item.mesh.setEnabled(false);this.coins++;this.nitroCoinProgress++;const points=CONFIG.coinBasePoints+Math.floor(this.combo)*12;this.addPoints(points,'coins',false);this.ui.reward(`+${points}`);if(this.nitroCoinProgress>=CONFIG.nitroCoinCost){this.nitroCoinProgress-=CONFIG.nitroCoinCost;this.nitroCharges++;this.nitroChargesEarned++;this.ui.toast(`NITRO READY  x${this.nitroCharges}`);}this.audio.coin?.();}}
  for(const item of this.obstacles){
   if(item.kind==='movingBarrier'){item.motionPhase+=dt;item.lane=item.baseLane+Math.sin(this.elapsed*1.65+item.z*.01)*2.25;const barrierPose=pose(item.z,item.lane);item.mesh.position.set(barrierPose.x,barrierPose.y,barrierPose.z);item.mesh.rotation.y=barrierPose.a;}
   const distance=Math.abs(item.z-this.z),laneDistance=Math.abs(item.lane-this.offset);
   if(!item.hit&&distance<2.7&&laneDistance<item.radius){item.hit=true;this.crashes++;this.damage=clamp(this.damage+item.damage,0,100);this.speed*=item.speedLoss;this.lateralSpeed+=item.kind==='oil'?Math.sign(this.offset-item.lane||1)*13:item.kind==='branch'?Math.sign(this.offset-item.lane||1)*18:item.kind==='gravel'?Math.sign(this.offset-item.lane||1)*4:Math.sign(this.offset-item.lane||1)*7;const penalty=item.kind==='gravel'?45:item.kind==='oil'?70:item.kind==='branch'?95:item.kind==='movingBarrier'?180:item.kind==='policeBlock'?240:120;this.score=Math.max(0,this.score-penalty);this.ui.toast(`${item.kind.toUpperCase()} HIT  -${penalty}`);this.audio.impact(item.kind);this.effects?.hit();}
   if(!item.passed&&this.z>item.z+3){item.passed=true;if(!item.hit&&Math.abs(item.lane-this.offset)<3.8){this.cleanHazards++;const reward=item.kind==='roadblock'?100:item.kind==='oil'?140:item.kind==='branch'?125:item.kind==='gravel'?110:item.kind==='cones'?120:item.kind==='movingBarrier'?190:item.kind==='policeBlock'?220:160;this.addPoints(reward,'hazards',false);this.combo=Math.min(8,this.combo+.35);this.ui.reward(`CLEAN ${item.kind.toUpperCase()}  +${reward}`);}}
  }
   for(const item of this.pickups){if(!item.taken){item.mesh.rotation.y+=dt*3.4;item.mesh.position.y=pose(item.z,item.lane).y+1.12+Math.sin(this.elapsed*3+item.z)*.09;}}
   for(const t of this.traffic){
   if(t.direction>0){
    const gap=this.z-t.z,catchup=gap>0?clamp(gap/42,0,1)*18:0,rubberBand=gap>75?10*t.skill:0;
    t.laneTimer=Math.max(0,t.laneTimer-dt);
    const blockingObstacle=this.obstacles.find(item=>item.z>t.z&&item.z-t.z<28&&Math.abs(item.lane-t.lane)<item.radius+1.2&&!item.hit);
    if(!t.rival&&blockingObstacle){
     if(t.emergencyBrakeUntil<this.elapsed){t.emergencyBrakeUntil=this.elapsed+1.1;t.speed*=.62;this.trafficEvents.emergencyBrake++;if(this.elapsed-this.trafficToastAt>1.2){this.trafficToastAt=this.elapsed;this.ui.toast('TRAFFIC EMERGENCY BRAKE');}}
     const alternate=RACE_LANES.find(candidate=>Math.abs(candidate-blockingObstacle.lane)>blockingObstacle.radius+1.1&&Math.abs(candidate-t.lane)<4);
     if(alternate!==undefined)t.desiredLane=alternate;else{this.trafficEvents.blockedLane++;if(this.elapsed-this.trafficToastAt>1.2){this.trafficToastAt=this.elapsed;this.ui.toast('TRAFFIC BLOCKED LANE');}}
    }
    if(!t.rival&&t.trafficType==='police'&&Math.abs(gap)<24)t.desiredLane=this.offset<RACE_LANES[1]?RACE_LANES[1]:RACE_LANES[0];
    if(!t.rival&&t.trafficType==='sports'&&gap>10&&gap<65&&t.lane===this.offset)t.desiredLane=t.lane===RACE_LANES[0]?RACE_LANES[1]:RACE_LANES[0];
    if(!t.rival&&t.trafficType==='van'&&t.laneTimer<=0){t.laneTimer=3.4;t.desiredLane=RACE_LANES[(Math.floor(Math.abs(t.seed)+this.elapsed/5))%RACE_LANES.length];}
    if(t.rival){
     const profile=t.profile||RIVAL_PROFILES[0],lineSeed=Math.floor((this.z+t.seed*90)/260)%RACE_LANES.length;
     const cleanLine=RACE_LANES[Math.abs(lineSeed)%RACE_LANES.length];
     t.desiredLane=cleanLine;
     if(t.laneTimer<=0){t.laneTimer=1.8+(Math.abs(t.seed)%1)*1.8;t.desiredLane=cleanLine;}
     // Rivals choose a response rather than switching lanes on a fixed timer.
     if(Math.abs(gap)<38){
      if(profile.key==='blocker'&&gap<18)t.desiredLane=Math.abs(this.offset-RACE_LANES[0])<1.5?RACE_LANES[0]:RACE_LANES[1];
      else if((profile.key==='hunter'||profile.key==='rookie')&&gap>-18)t.desiredLane=t.lane===RACE_LANES[0]?RACE_LANES[1]:RACE_LANES[0];
      else if(profile.key==='technician')t.desiredLane=cleanLine;
     }
     if(profile.key==='rookie'&&this.elapsed>t.mistakeUntil&&Math.sin(this.elapsed*1.7+t.seed)>0.985){t.mistakeUntil=this.elapsed+2.4;t.desiredLane=RACE_LANES[(lineSeed+1)%RACE_LANES.length];t.speed*=.76;}
     if(gap>28&&profile.aggression>1&&t.aiBoostUntil<this.elapsed)t.aiBoostUntil=this.elapsed+1.4;
    }
    const aiBoost=t.rival&&t.aiBoostUntil>this.elapsed?10* (t.profile?.aggression||1):0;
    const packAhead=this.traffic.some(other=>other!==t&&other.direction>0&&other.z>t.z&&other.z-t.z<15&&Math.abs(other.lane-t.lane)<1.4);
    const packBrake=packAhead&&!t.rival?-5:0;
    const targetSpeed=clamp((t.baseSpeed+catchup+rubberBand+aiBoost+packBrake+Math.sin(this.elapsed*1.4+t.seed)*1.5)*(this.sector.traffic||1),36,94);
    t.speed=lerp(t.speed,targetSpeed,Math.min(1,dt*(1.8+t.skill*.8)));
    t.lane=lerp(t.lane,t.desiredLane,Math.min(1,dt*(.9+t.skill*.45)));
   }
    t.z+=t.speed*dt*t.direction;
    if(t.direction>0&&t.z<this.z-110){
     if(t.rival){
      // A rival that has been overtaken stays behind and must fight back; it never
      // teleports in front of the player and creates a fake position reversal.
      t.z=Math.max(CONFIG.startingZ+18,this.z-94-(Math.abs(t.seed)%1)*22);t.speed=Math.max(t.speed,t.baseSpeed);t.passedPlayer=false;
     }else {t.z=this.z+480+(Math.abs(t.seed)%1)*180;t.passedPlayer=false;}
    }
    if(t.direction<0&&t.z<this.z-120)t.z=Math.min(CONFIG.raceLength-40,this.z+620+(Math.abs(t.seed)%1)*260);
   const lane=t.lane+(t.direction>0?Math.sin(t.z*.007+t.seed)*.18:Math.sin(t.z*.005+t.seed)*.12);
   if(t.trafficType==='police'&&Math.abs(t.z-this.z)<34&&this.elapsed-t.sirenAt>4){t.sirenAt=this.elapsed;this.audio.police?.();}
   const collision=Math.abs(t.z-this.z)<(t.rival?2.45:3.55)&&Math.abs(lane-this.offset)<(t.rival?1.30:2.08);
   const sameLane=Math.abs(lane-this.offset)<1.55;
   if(t.direction>0&&t.z>this.z&&t.z-this.z<17&&t.z-this.z>4&&sameLane&&this.speed>28){if(this.elapsed-t.slipstreamAt>2.8){t.slipstreamAt=this.elapsed;this.trafficEvents.slipstream++;this.addPoints(70,'traffic',false);this.combo=Math.min(8,this.combo+.25);this.ui.toast('SLIPSTREAM  +70');}this.speed=Math.min(this.bikeSpec.topSpeed+(this.boosting?9:0),this.speed+dt*1.8);}
   if(t.direction>0&&t.z<this.z-8&&!t.passedPlayer){t.passedPlayer=true;t.lastPlayerPass=this.elapsed;this.trafficEvents.overtake++;this.addPoints(t.rival?180:90,'traffic',false);if(this.elapsed-this.trafficToastAt>1.1){this.trafficToastAt=this.elapsed;this.ui.toast(`${t.rival?'RIVAL':'TRAFFIC'} OVERTAKEN  +${t.rival?180:90}`);}}
   if(!collision&&Math.abs(t.z-this.z)<5.2&&Math.abs(lane-this.offset)<2.9&&this.elapsed-t.nearMissAt>1.2){t.nearMissAt=this.elapsed;this.nearMisses++;this.trafficEvents.nearMiss++;this.addPoints(125,'nearMiss',false);this.combo=Math.min(8,this.combo+.4);this.ui.toast('NEAR MISS  +125');}
   if(collision&&this.elapsed-this.lastHit>1.5){
     this.lastHit=this.elapsed;this.hits++;this.crashes++;this.damage=clamp(this.damage+IMPACT_DAMAGE,0,100);this.cameraShake=Math.max(this.cameraShake,t.rival?.10:.16);
    this.speed*=.47;this.lateralSpeed+=Math.sign(this.offset-lane||1)*9;
    this.audio.impact();this.effects?.hit();
   }
  }
  this.rank=1+this.traffic.filter(t=>t.rival&&t.direction>0&&t.z>this.z).length;
  const nextSector=sectorAt(this.z);if(nextSector.key!==this.sectorKey){this.recordSectorResult();this.sectorsCompleted++;this.sector=nextSector;this.sectorKey=nextSector.key;this.sectorStartZ=this.z;this.sectorStartTime=this.elapsed;this.sectorStartCoins=this.coins;this.sectorStartHits=this.crashes;this.audio.setSectorIntensity?.(nextSector.music);this.ui.toast(`${nextSector.label}  /  SECTOR ${this.sectorsCompleted+1}`);}
  if(this.z>=this.nextGate){
   const summary=this.makeCheckpointSummary(),checkpointReward=this.addPoints(500,'checkpoints',false);this.checkpointsPassed++;summary.index=this.checkpointsPassed;this.checkpointResults.push(summary);this.checkpointScore+=checkpointReward;
   if(summary.clean){this.cleanCheckpoints++;if(this.timeRemaining!==null)this.timeRemaining+=2;}
   this.checkpointStartZ=this.z;this.checkpointStartTime=this.elapsed;this.checkpointStartCoins=this.coins;this.checkpointStartHits=this.crashes;this.checkpointStartRank=this.rank;
   this.combo=Math.min(8,this.combo+.5);this.audio.checkpoint();this.ui.showCheckpointSummary?.({...summary,reward:checkpointReward,timeBonus:summary.clean&&this.timeRemaining!==null?2:0});this.ui.toast(`CHECKPOINT ${this.checkpointsPassed}  +${checkpointReward}${summary.clean&&this.timeRemaining!==null?'  +2s':''}`);this.nextGate+=CONFIG.checkpointEvery;
  }
  this.lean=lerp(this.lean,clamp(-steer*.24-this.lateralSpeed*.025,-.42,.42),Math.min(1,dt*7.5));
  this.place(dt);
  this.effects?.update(this.speed,steer,this.boosting,dt);
  this.audio.update(this.speed,this.gas,this.brake,this.boosting);
  this.updateMissionState();
  this.ui.update(this);
  if(this.damage>=100)this.finish(false);
  else if(this.timeRemaining!==null&&this.timeRemaining<=0)this.finish(false);
  else if(this.z>=CONFIG.raceLength-22){this.addPoints(1000,'bonuses');this.finish(true);}
 }
 place(dt){
  const p=pose(this.z,this.offset),bank=Math.sin(this.elapsed*12)*Math.min(.012,this.speed/2500);
  this.bike.root.position.set(p.x,p.y+.04,p.z);this.bike.root.rotation.y=trackAngle(this.z)+this.lateralSpeed*.005;this.bike.root.rotation.z=p.bank;
  this.bike.lean.rotation.z=this.lean+bank;
  this.bike.lean.rotation.x=lerp(this.bike.lean.rotation.x,this.brake?.055:this.gas?-.045:0,Math.min(1,dt*4));
  this.bike.wheels.forEach(w=>w.rotation.x+=this.speed*dt/.54);
  for(const t of this.traffic){
   const visible=t.z>this.z-90&&t.z<this.z+410&&t.z<CONFIG.raceLength+50;
   t.entity.root.setEnabled(visible);
   if(!visible)continue;
   const lane=t.lane+(t.direction>0?Math.sin(t.z*.007+t.seed)*.18:Math.sin(t.z*.005+t.seed)*.12),q=pose(t.z,lane);
   t.entity.root.position.set(q.x,q.y+.04,q.z);t.entity.root.rotation.y=trackAngle(t.z)+(t.direction<0?Math.PI:0);t.entity.root.rotation.z=trackBank(t.z);
   if(t.rival)t.entity.lean.rotation.z=t.hitUntil>this.elapsed?Math.sin(this.elapsed*28+t.seed)*.18:Math.sin(this.elapsed*1.2+t.seed)*.058;
  }
  // Chasing along the actual path while letting the camera respond smoothly to speed and steering.
  const backZ=Math.max(0,this.z-(13.3+this.speed*.035)),behind=pose(backZ,this.offset*.75);
  const shake=this.cameraShake;const target=new Vector3(behind.x+Math.sin(this.elapsed*47)*shake,behind.y+4.8+this.speed*.009+Math.cos(this.elapsed*39)*shake*.55,behind.z);
  const ahead=pose(this.z+27+this.speed*.12,this.offset*.55);
  const focal=new Vector3(ahead.x,ahead.y+1.0,ahead.z);
  if(dt===0)this.camera.position.copyFrom(target);
  else this.camera.position=Vector3.Lerp(this.camera.position,target,1-Math.exp(-4.8*dt));
  this.camera.setTarget(focal);
  this.camera.fov=lerp(this.camera.fov,.78+Math.min(.16,this.speed/80*.16)+(this.boosting?.055:0),Math.min(1,dt*2.2));
  if(this.shadow?.getLight()){const light=this.shadow.getLight();light.position.set(p.x-55,p.y+100,p.z-85);}
 }
}
