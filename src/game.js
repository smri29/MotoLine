import {Vector3,MeshBuilder,StandardMaterial,Color3,TransformNode} from '@babylonjs/core';
import {createBike,createCar} from './vehicles.js';
import {configureModelLOD,tintImportedModel} from './assets.js';
import {CONFIG,clamp,lerp,seededRandom,sectorAt} from './config.js';
import {trackX,trackY,trackDX,trackAngle,trackBank,pose} from './track.js';

const RACE_LANES=[-6.1,-2.6];
const ONCOMING_LANES=[2.6,6.1];
const IMPACT_DAMAGE=20;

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
  for(let i=0;i<18;i++){
   const z=420+i*285,lane=RACE_LANES[i%RACE_LANES.length],p=pose(z,lane),kind=['roadblock','oil','cones','debris'][i%4],root=new TransformNode(`${kind} hazard ${i}`,this.scene);
   root.position.set(p.x,p.y,p.z);root.rotation.y=p.a;
   if(kind==='roadblock'){
    const barrier=MeshBuilder.CreateBox(`hard barrier ${i}`,{width:3.5,height:1.12,depth:.48},this.scene);barrier.parent=root;barrier.material=hazardMat;barrier.position.y=.58;
    for(const x of [-1.2,0,1.2]){const stripe=MeshBuilder.CreateBox(`barrier warning stripe ${i}`,{width:.32,height:1.18,depth:.52},this.scene);stripe.parent=root;stripe.material=hazardGold;stripe.position.set(x,.58,-.02);stripe.rotation.z=-.52;}
    const lamp=MeshBuilder.CreateSphere(`barrier beacon ${i}`,{diameter:.2,segments:10},this.scene);lamp.parent=root;lamp.material=hazardGold;lamp.position.set(0,1.35,-.02);
   }else if(kind==='oil'){
    const slick=MeshBuilder.CreateCylinder(`oil slick ${i}`,{diameter:3.9,height:.025,tessellation:32},this.scene);slick.parent=root;slick.material=oilMat;slick.scaling.x=1.35;slick.rotation.z=.12;
   }else if(kind==='cones'){
    for(const x of [-1.35,0,1.35]){const cone=MeshBuilder.CreateCylinder(`traffic cone ${i}`,{diameterTop:.08,diameterBottom:.42,height:.8,tessellation:12},this.scene);cone.parent=root;cone.material=hazardGold;cone.position.set(x,.4,Math.sin(x)*.35);}
   }else{
    for(const x of [-.8,.6]){const piece=MeshBuilder.CreateBox(`debris piece ${i}`,{width:.7,height:.25,depth:.42},this.scene);piece.parent=root;piece.material=debrisMat;piece.position.set(x,.18,x*.3);piece.rotation.z=x*.4;}
   }
   this.obstacles.push({mesh:root,z,lane,kind,hit:false,passed:false,radius:kind==='oil'?2.6:kind==='cones'?2.2:1.8,damage:kind==='oil'?10:20});
  }
 }
 setMode(modeKey=this.modeKey){this.modeKey=CONFIG.modes[modeKey]?modeKey:'goated';this.mode=this.modeKey;this.reset();this.ui.configureMode(CONFIG.modes[this.modeKey]);}
 setBikeArchetype(bikeKey){if(!CONFIG.bikeArchetypes[bikeKey])return;this.bikeKey=bikeKey;this.bikeSpec=CONFIG.bikeArchetypes[bikeKey];if(this.bike?.paint)this.bike.paint.albedoColor=Color3.FromHexString(this.bikeSpec.paint);tintImportedModel(this.bike,this.bikeSpec.paint?Color3.FromHexString(this.bikeSpec.paint):null);}
 makeTraffic(){
  const rng=seededRandom(8892),colors=['#ca5141','#f2efdc','#226b7f','#be9341','#6e7f90','#bf6958','#414b61'];
  const trafficCount=this.testMode?2:CONFIG.trafficCount;
  for(let i=0;i<trafficCount;i++){
   const direction=i%3===0?-1:1;
   const rival=i%4===0&&direction>0;
   const entity=rival?createBike(this.scene,'opponent '+i,colors[i%colors.length]):createCar(this.scene,'motor traffic '+i,colors[i%colors.length],i%7===0?'van':'car');
   configureModelLOD(entity.root,300);
   const baseSpeed=rival?66+rng()*12:45+rng()*22;
   const lane=direction<0?ONCOMING_LANES[i%ONCOMING_LANES.length]:RACE_LANES[i%RACE_LANES.length];
   const t={entity,rival,direction,z:260+i*185+rng()*68,lane,desiredLane:lane,speed:baseSpeed,baseSpeed,seed:i*.51,nearMissAt:-10,skill:.82+rng()*.22,behavior:rival?'rival':'civilian',laneTimer:0};
   this.traffic.push(t);
    // Shadows for only nearby moving vehicles are added by distance in place(), not every instance.
    }
  }
  reset(){
  this.z=CONFIG.startingZ;this.offset=-3.8;this.speed=0;this.topSpeed=0;this.elapsed=0;this.score=0;this.scoreBreakdown={distance:0,coins:0,combat:0,checkpoints:0,nearMiss:0,hazards:0,missions:0,bonuses:0};this.coins=0;this.combo=0;this.bestCombo=0;this.nearMisses=0;this.cleanHazards=0;this.nitro=0;this.nitroCoinProgress=0;this.nitroCharges=0;this.nitroChargesEarned=0;this.boosting=false;this.boostKeyWasDown=false;this.boostSeconds=0;this.cleanCheckpoints=0;this.missionsDone=[false,false,false];this.hits=0;this.attackCooldown=0;this.attackFlash=0;this.cameraShake=0;
  this.modeConfig=CONFIG.modes[this.modeKey];this.timeRemaining=this.modeConfig.timeLimit;
  this.sector=sectorAt(this.z);this.sectorKey=this.sector.key;this.sectorsCompleted=0;
  this.lean=0;this.lateralSpeed=0;this.damage=0;this.crashes=0;this.edgeHitCooldown=0;this.lastHit=-10;this.nextGate=CONFIG.checkpointEvery;this.checkpointsPassed=0;this.checkpointScore=0;
  this.rank=1+this.traffic.filter(t=>t.rival&&t.direction>0).length;
  this.running=false;this.paused=true;this.finished=false;this.ending=false;this.finishSuccess=false;this.finishTimer=0;this.gas=false;this.brake=false;this.countdown=0;this.countdownBeat=0;
  const rng=seededRandom(8892);
  for(let i=0;i<this.traffic.length;i++){const t=this.traffic[i];t.z=260+i*185+rng()*68;t.direction=i%3===0?-1:1;t.lane=t.direction<0?ONCOMING_LANES[i%ONCOMING_LANES.length]:RACE_LANES[i%RACE_LANES.length];t.desiredLane=t.lane;t.speed=t.baseSpeed;t.hitUntil=0;t.nearMissAt=-10;t.laneTimer=0;}
  this.pickups.forEach(x=>{x.taken=false;x.mesh.setEnabled(true);});this.obstacles.forEach(x=>{x.hit=false;x.passed=false;x.mesh.setEnabled(true);});
  this.place(0);this.ui.update(this);this.audio?.setActive(false);
 }
 completeMission(index,label){if(this.missionsDone[index])return;this.missionsDone[index]=true;this.addPoints(CONFIG.missionReward,'missions',false);this.ui.toast(`${label} COMPLETE`);this.ui.reward(`+${CONFIG.missionReward}`);}
 updateMissionState(){
  if(this.nitroChargesEarned>=1)this.completeMission(0,'NITRO CHARGE');
  if(this.cleanCheckpoints>=3)this.completeMission(1,'CLEAN SECTORS');
  if(this.boostSeconds>=8)this.completeMission(2,'BOOST RUN');
 }
 debugGrantCoins(count=CONFIG.nitroCoinCost){for(let i=0;i<count;i++){this.coins++;this.nitroCoinProgress++;if(this.nitroCoinProgress>=CONFIG.nitroCoinCost){this.nitroCoinProgress-=CONFIG.nitroCoinCost;this.nitroCharges++;this.nitroChargesEarned++;}}this.updateMissionState();this.ui.update(this);}
 debugStart(){this.running=true;this.paused=false;this.countdown=0;this.audio.setState?.('racing');this.ui.hideOverlay();this.ui.update(this);}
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
  const success=this.finishSuccess;this.ending=false;this.finished=true;this.paused=true;this.running=false;this.audio.setActive(false);
  const expired=this.timeRemaining!==null&&this.timeRemaining<=0;
  this.ui.showOverlay(success?'RACE COMPLETE':'RACE OVER',success?
   `Finished in ${this.ui.formatTime(this.elapsed)}\nScore ${this.score.toLocaleString()}  •  Rank ${this.rank}\nCheckpoints ${this.checkpointsPassed}/${Math.floor((CONFIG.raceLength-22)/CONFIG.checkpointEvery)}  •  Bonus ${this.checkpointScore.toLocaleString()}\nTop speed ${Math.round(this.topSpeed*3.6)} KM/H  •  Coins ${this.coins}\nNitro charges ${this.nitroChargesEarned}  •  Clean sectors ${this.cleanCheckpoints}\nNear misses ${this.nearMisses}  •  Impacts ${this.crashes}  •  Best combo x${Math.max(1,Math.floor(this.bestCombo)+1)}`:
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
  const ratio=this.speed/this.bikeSpec.topSpeed;
  this.speed=clamp(this.speed+(this.gas?this.bikeSpec.accel:-(7+ratio*12))*dt+(this.boosting?28:0)*dt-(this.brake?this.bikeSpec.brake:0)*dt,0,this.bikeSpec.topSpeed+(this.boosting?9:0));
  this.topSpeed=Math.max(this.topSpeed,this.speed);
  this.lateralSpeed+=steer*(18+ratio*38)*dt;
  this.lateralSpeed*=Math.exp(-this.bikeSpec.handling*dt);
  const curve=(trackDX(this.z+8)-trackDX(this.z-8))/16;
  this.lateralSpeed-=curve*this.speed*this.speed*.025*dt;
  this.offset+=this.lateralSpeed*dt;
   const asphaltLimit=CONFIG.roadHalfWidth-.55,guardrailLimit=CONFIG.shoulderHalfWidth-.35;
   this.edgeHitCooldown=Math.max(0,this.edgeHitCooldown-dt);
   if(Math.abs(this.offset)>asphaltLimit){this.speed=Math.max(0,this.speed-24*dt);this.lateralSpeed*=.97;}
   // Motoline uses left-side race traffic: the yellow centre line is a hard
   // boundary, so a rival or player can never drift into oncoming traffic.
   if(this.offset>-.62){this.offset=-.62;this.lateralSpeed=Math.min(0,this.lateralSpeed);}
   if(Math.abs(this.offset)>guardrailLimit){
    this.offset=Math.sign(this.offset)*guardrailLimit;this.lateralSpeed=-Math.sign(this.offset)*Math.abs(this.lateralSpeed)*.55;
    if(this.edgeHitCooldown<=0){this.edgeHitCooldown=.7;this.crashes++;this.damage=clamp(this.damage+IMPACT_DAMAGE,0,100);this.speed*=.58;this.cameraShake=Math.max(this.cameraShake,.12);this.audio.impact();this.effects?.hit();}
   }
  this.z+=this.speed*dt;
   if(this.input.isDown('attack')&&this.attackCooldown<=0){this.attackCooldown=.8;for(const t of this.traffic){if(!t.rival||Math.abs(t.z-this.z)>8||Math.abs(t.lane-this.offset)>3)continue;t.speed=Math.max(10,t.speed-18);t.hitUntil=this.elapsed+.65;this.addPoints(350,'combat');this.combo=Math.min(8,this.combo+1.4);this.attackFlash=.22;this.cameraShake=Math.max(this.cameraShake,.12);this.audio.impact();this.effects?.hit();break;}}
   this.addPoints(Math.max(0,this.speed*dt*(this.boosting?3.2:1.8)),'distance');this.combo=this.gas?Math.min(8,this.combo+dt*(this.boosting?1.1:.5)):Math.max(0,this.combo-dt);this.bestCombo=Math.max(this.bestCombo,this.combo);
  for(const item of this.pickups){if(!item.taken&&Math.abs(item.z-this.z)<3&&Math.abs(item.lane-this.offset)<1.8){item.taken=true;item.mesh.setEnabled(false);this.coins++;this.nitroCoinProgress++;const points=CONFIG.coinBasePoints+Math.floor(this.combo)*12;this.addPoints(points,'coins',false);this.ui.reward(`+${points}`);if(this.nitroCoinProgress>=CONFIG.nitroCoinCost){this.nitroCoinProgress-=CONFIG.nitroCoinCost;this.nitroCharges++;this.nitroChargesEarned++;this.ui.toast(`NITRO READY  x${this.nitroCharges}`);}this.audio.coin?.();}}
  for(const item of this.obstacles){if(!item.hit&&Math.abs(item.z-this.z)<2.7&&Math.abs(item.lane-this.offset)<item.radius){item.hit=true;this.crashes++;this.damage=clamp(this.damage+item.damage,0,100);this.speed*=item.kind==='oil'?.82:.58;this.lateralSpeed+=item.kind==='oil'?Math.sign(this.offset-item.lane||1)*13:Math.sign(this.offset-item.lane||1)*7;this.score=Math.max(0,this.score-(item.kind==='oil'?70:120));this.ui.toast(`${item.kind.toUpperCase()} HIT  -${item.kind==='oil'?70:120}`);this.audio.impact();this.effects?.hit();}if(!item.passed&&this.z>item.z+3){item.passed=true;if(!item.hit&&Math.abs(item.lane-this.offset)<3.8){this.cleanHazards++;const reward=item.kind==='roadblock'?100:item.kind==='oil'?140:item.kind==='cones'?120:160;this.addPoints(reward,'hazards',false);this.combo=Math.min(8,this.combo+.35);this.ui.reward(`CLEAN ${item.kind.toUpperCase()}  +${reward}`);}}}
   for(const item of this.pickups){if(!item.taken){item.mesh.rotation.y+=dt*3.4;item.mesh.position.y=pose(item.z,item.lane).y+1.12+Math.sin(this.elapsed*3+item.z)*.09;}}
   for(const t of this.traffic){
   if(t.direction>0){
    const gap=this.z-t.z,catchup=gap>0?clamp(gap/42,0,1)*18:0,rubberBand=gap>75?10*t.skill:0;
    t.laneTimer=Math.max(0,t.laneTimer-dt);
    if(t.rival){
     const lineSeed=Math.floor((this.z+t.seed*90)/260)%RACE_LANES.length;t.desiredLane=RACE_LANES[Math.abs(lineSeed)%RACE_LANES.length];
     if(Math.abs(gap)<34&&Math.abs(t.lane-this.offset)<2.4)t.desiredLane=t.lane===RACE_LANES[0]?RACE_LANES[1]:RACE_LANES[0];
     if(t.laneTimer<=0){t.laneTimer=2.2+(Math.abs(t.seed)%1)*1.8;t.desiredLane=RACE_LANES[(lineSeed+Math.floor(Math.abs(t.seed)*3))%RACE_LANES.length];}
    }
    const targetSpeed=clamp((t.baseSpeed+catchup+rubberBand+Math.sin(this.elapsed*1.4+t.seed)*1.5)*(this.sector.traffic||1),36,94);
    t.speed=lerp(t.speed,targetSpeed,Math.min(1,dt*(1.8+t.skill*.8)));
    t.lane=lerp(t.lane,t.desiredLane,Math.min(1,dt*(.9+t.skill*.45)));
   }
    t.z+=t.speed*dt*t.direction;
    if(t.direction>0&&t.z<this.z-110){
     if(t.rival){
      // A rival that has been overtaken stays behind and must fight back; it never
      // teleports in front of the player and creates a fake position reversal.
      t.z=Math.max(CONFIG.startingZ+18,this.z-94-(Math.abs(t.seed)%1)*22);t.speed=Math.max(t.speed,t.baseSpeed);
     }else t.z=this.z+480+(Math.abs(t.seed)%1)*180;
    }
    if(t.direction<0&&t.z<this.z-120)t.z=Math.min(CONFIG.raceLength-40,this.z+620+(Math.abs(t.seed)%1)*260);
   const lane=t.lane+(t.direction>0?Math.sin(t.z*.007+t.seed)*.18:Math.sin(t.z*.005+t.seed)*.12);
   const collision=Math.abs(t.z-this.z)<(t.rival?2.45:3.55)&&Math.abs(lane-this.offset)<(t.rival?1.30:2.08);
   if(!collision&&Math.abs(t.z-this.z)<5.2&&Math.abs(lane-this.offset)<2.9&&this.elapsed-t.nearMissAt>1.2){t.nearMissAt=this.elapsed;this.nearMisses++;this.addPoints(125,'nearMiss',false);this.combo=Math.min(8,this.combo+.4);this.ui.toast('NEAR MISS  +125');}
   if(collision&&this.elapsed-this.lastHit>1.5){
     this.lastHit=this.elapsed;this.hits++;this.crashes++;this.damage=clamp(this.damage+IMPACT_DAMAGE,0,100);this.cameraShake=Math.max(this.cameraShake,t.rival?.10:.16);
    this.speed*=.47;this.lateralSpeed+=Math.sign(this.offset-lane||1)*9;
    this.audio.impact();this.effects?.hit();
   }
  }
  this.rank=1+this.traffic.filter(t=>t.rival&&t.direction>0&&t.z>this.z).length;
  const nextSector=sectorAt(this.z);if(nextSector.key!==this.sectorKey){this.sectorsCompleted++;this.sector=nextSector;this.sectorKey=nextSector.key;this.ui.toast(`${nextSector.label}  /  SECTOR ${this.sectorsCompleted+1}`);}
  if(this.z>=this.nextGate){const checkpointReward=this.addPoints(500,'checkpoints',false);this.checkpointsPassed++;this.checkpointScore+=checkpointReward;if(this.damage===0){this.cleanCheckpoints++;if(this.timeRemaining!==null)this.timeRemaining+=2;}this.combo=Math.min(8,this.combo+.5);this.audio.checkpoint();this.ui.toast(`CHECKPOINT ${this.checkpointsPassed}  +${checkpointReward}${this.timeRemaining!==null&&this.damage===0?'  +2s':''}`);this.nextGate+=CONFIG.checkpointEvery;}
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
