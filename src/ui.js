import {CONFIG,clamp} from './config.js';
import {trackX} from './track.js';
const $=id=>document.getElementById(id);
export class RaceUI{
 constructor(){
  this.els={speed:$('speed'),distance:$('distance'),timer:$('timer'),rank:$('rank'),health:$('health'),healthBar:$('healthbar'),progress:$('progressbar'),gate:$('gate'),gear:$('gear'),score:$('score'),coins:$('coins'),mode:$('mode'),combo:$('combo'),comboMultiplier:$('combo-multiplier'),nitro:$('nitrobar'),nitroStatus:$('nitro-status'),nitroCost:$('nitro-cost'),toast:$('toast'),reward:$('reward'),overlay:$('overlay'),overlayTitle:$('overlay-title'),overlayMessage:$('overlay-message'),overlayButton:$('overlay-button'),fps:$('fps'),mapPath:$('maproad'),mapPlayer:$('map-player'),mapSector:$('map-sector'),checkpointPanel:$('checkpoint-panel'),checkpointNumber:$('checkpoint-number'),checkpointSector:$('checkpoint-sector'),checkpointTime:$('checkpoint-time'),checkpointSpeed:$('checkpoint-speed'),checkpointClean:$('checkpoint-clean'),checkpointCoins:$('checkpoint-coins'),checkpointGap:$('checkpoint-gap'),checkpointGrade:$('checkpoint-grade'),missions:[$('mission1'),$('mission2'),$('mission3')]};
  document.body.classList.add('menu-open');
  this.toastExpire=0;
  this.buildMap();
 }
 buildMap(){if(!this.els.mapPath)return;const points=[];for(let z=0;z<=CONFIG.raceLength;z+=70){const x=66+clamp(trackX(z)/74,-.48,.48)*66,y=174-(z/CONFIG.raceLength)*160;points.push(`${z===0?'M':'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);}this.els.mapPath.setAttribute('d',points.join(' '));}
 updateMap(z,sectorLabel){if(!this.els.mapPlayer)return;const x=66+clamp(trackX(z)/74,-.48,.48)*66,y=174-(clamp(z/CONFIG.raceLength,0,1))*160;this.els.mapPlayer.style.left=`${(x/132)*100}%`;this.els.mapPlayer.style.top=`${(y/180)*100}%`;if(this.els.mapSector)this.els.mapSector.textContent=sectorLabel||'ALPINE';}
 formatTime(t){const v=Math.max(0,Math.floor(t));return `${String(Math.floor(v/60)).padStart(2,'0')}:${String(v%60).padStart(2,'0')}`;}
 update(g){
  this.els.speed.textContent=String(Math.round(g.speed*3.6)).padStart(3,'0');
  this.els.distance.textContent=((g.z-CONFIG.startingZ)/1000).toFixed(2);
  this.els.timer.textContent=this.formatTime(g.elapsed);
  this.els.timer.classList.toggle('urgent',g.timeRemaining!==null&&g.timeRemaining<15);
  if(g.timeRemaining!==null)this.els.timer.textContent=this.formatTime(Math.ceil(Math.max(0,g.timeRemaining)));
  this.els.rank.textContent=`${g.rank} / ${1+g.traffic.filter(t=>t.rival&&t.direction>0).length}`;
  this.els.gear.textContent=g.speed<1?'N':String(Math.min(6,Math.max(1,Math.ceil(g.speed/13))));
  const hp=Math.round(Math.max(0,100-g.damage));this.els.health.textContent=`${hp}%`;this.els.healthBar.style.width=`${hp}%`;
  this.els.healthBar.style.background=hp<35?'#f05c46':'linear-gradient(90deg,#e6a451,#ffe39a)';
  this.els.progress.style.width=`${(clamp(g.z/CONFIG.raceLength,0,1)*100).toFixed(2)}%`;
  this.els.gate.textContent=g.nextGate<CONFIG.raceLength?`${Math.max(0,(g.nextGate-g.z)/1000).toFixed(1)} KM`:'FINAL RUN';
  if(this.els.score)this.els.score.textContent=Math.floor(g.score).toLocaleString();
  if(this.els.coins)this.els.coins.textContent=String(g.coins).padStart(2,'0');
  if(this.els.mode)this.els.mode.textContent=g.modeConfig?.label||CONFIG.race.label;
  if(this.els.combo){this.els.combo.classList.toggle('active',g.combo>=.8);this.els.combo.querySelector('strong').textContent=`x${Math.max(1,Math.floor(g.combo)+1)}`;this.els.combo.querySelector('span').textContent=`+${Math.floor(g.score%1000).toLocaleString()}`;if(this.els.comboMultiplier)this.els.comboMultiplier.textContent=`SCORE x${g.scoreMultiplier().toFixed(1)}`;}
  if(this.els.nitro){const ready=g.nitro>0||g.nitroCharges>0;const width=g.boosting||g.nitro>0?g.nitro:(g.nitroCharges>0?100:(g.nitroCoinProgress/CONFIG.nitroCoinCost)*100);this.els.nitro.style.width=`${width}%`;this.els.nitro.parentElement.classList.toggle('boosting',g.boosting);this.els.nitro.parentElement.classList.toggle('ready',ready&&!g.boosting);}
  if(this.els.nitroCost)this.els.nitroCost.textContent=g.nitroCharges>0?`READY x${g.nitroCharges}`:`${g.nitroCoinProgress} / ${CONFIG.nitroCoinCost}`;
  if(this.els.nitroStatus)this.els.nitroStatus.textContent=g.boosting?'ACTIVE':g.nitro>0?'READY':g.nitroCharges>0?'READY':'COLLECT COINS';
  if(this.els.missions?.length){const values=[`${Math.min(1,g.nitroChargesEarned||0)} / 1`,`${Math.min(3,g.cleanCheckpoints||0)} / 3`,`${Math.min(8,Math.floor(g.boostSeconds))} / 8s`];this.els.missions.forEach((el,i)=>{if(el)el.querySelector('i').textContent=values[i];el?.classList.toggle('complete',Boolean(g.missionsDone?.[i]));});}
  this.updateMap(g.z,g.sector?.label);
 }
 toast(s){this.els.toast.textContent=s;this.els.toast.classList.add('visible');this.toastExpire=performance.now()+2100;}
 showCheckpointSummary(summary){const e=this.els;if(!e.checkpointPanel)return;e.checkpointNumber.textContent=String(summary.index).padStart(2,'0');e.checkpointSector.textContent=summary.sector;e.checkpointTime.textContent=summary.time;e.checkpointSpeed.textContent=String(summary.avgSpeed).padStart(3,'0');e.checkpointClean.textContent=summary.clean?'YES':'NO';e.checkpointClean.classList.toggle('good',summary.clean);e.checkpointCoins.textContent=String(summary.coins);e.checkpointGap.textContent=summary.rivalGap?`+${summary.rivalGap.toFixed(1)}s`:'—';e.checkpointGrade.textContent=summary.grade;e.checkpointGrade.dataset.grade=summary.grade;e.checkpointPanel.classList.remove('visible');void e.checkpointPanel.offsetWidth;e.checkpointPanel.classList.add('visible');clearTimeout(this.checkpointTimer);this.checkpointTimer=setTimeout(()=>e.checkpointPanel.classList.remove('visible'),4200);}
 reward(s){if(!this.els.reward)return;this.els.reward.textContent=s;this.els.reward.classList.remove('visible');void this.els.reward.offsetWidth;this.els.reward.classList.add('visible');clearTimeout(this.rewardTimer);this.rewardTimer=setTimeout(()=>this.els.reward.classList.remove('visible'),1050);}
 tick(){if(this.toastExpire&&performance.now()>this.toastExpire){this.els.toast.classList.remove('visible');this.toastExpire=0;}}
 hideOverlay(){this.els.overlay.classList.add('hidden');document.body.classList.remove('menu-open');}
 showOverlay(title,msg,button,onClick){this.els.overlay.classList.remove('hidden');document.body.classList.add('menu-open');this.els.overlayTitle.textContent=title;this.els.overlayMessage.textContent=msg;this.els.overlayButton.textContent=button;this.els.overlayButton.onclick=onClick;}
 showFPS(fps){this.els.fps.textContent=`${Math.round(fps)} FPS`;}
 configureMode(mode=CONFIG.race){if(this.els.mode)this.els.mode.textContent=mode.label||CONFIG.race.label;}
 error(err){$('error').classList.remove('hidden');$('error').textContent='3D initialization error: '+(err?.stack||err?.message||err);}
}
