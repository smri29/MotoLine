import {CONFIG,clamp} from './config.js';
const $=id=>document.getElementById(id);
export class RaceUI{
 constructor(){
  this.els={speed:$('speed'),distance:$('distance'),timer:$('timer'),rank:$('rank'),health:$('health'),healthBar:$('healthbar'),progress:$('progressbar'),gate:$('gate'),gear:$('gear'),score:$('score'),coins:$('coins'),mode:$('mode'),combo:$('combo'),nitro:$('nitrobar'),nitroStatus:$('nitro-status'),nitroCost:$('nitro-cost'),toast:$('toast'),reward:$('reward'),overlay:$('overlay'),overlayTitle:$('overlay-title'),overlayMessage:$('overlay-message'),overlayButton:$('overlay-button'),fps:$('fps'),missions:[$('mission1'),$('mission2'),$('mission3')]};
  document.body.classList.add('menu-open');
  this.toastExpire=0;
 }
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
  if(this.els.mode)this.els.mode.textContent=CONFIG.race.label;
  if(this.els.combo){this.els.combo.classList.toggle('active',g.combo>=.8);this.els.combo.querySelector('strong').textContent=`x${Math.max(1,Math.floor(g.combo)+1)}`;this.els.combo.querySelector('span').textContent=`+${Math.floor(g.score%1000).toLocaleString()}`;}
  if(this.els.nitro){const ready=g.nitro>0||g.nitroCharges>0;const width=g.boosting||g.nitro>0?g.nitro:(g.nitroCharges>0?100:(g.nitroCoinProgress/CONFIG.nitroCoinCost)*100);this.els.nitro.style.width=`${width}%`;this.els.nitro.parentElement.classList.toggle('boosting',g.boosting);this.els.nitro.parentElement.classList.toggle('ready',ready&&!g.boosting);}
  if(this.els.nitroCost)this.els.nitroCost.textContent=g.nitroCharges>0?`READY x${g.nitroCharges}`:`${g.nitroCoinProgress} / ${CONFIG.nitroCoinCost}`;
  if(this.els.nitroStatus)this.els.nitroStatus.textContent=g.boosting?'ACTIVE':g.nitro>0?'READY':g.nitroCharges>0?'READY':'COLLECT COINS';
  if(this.els.missions?.length){const values=[`${g.nitroCoinProgress} / ${CONFIG.nitroCoinCost}`,`${Math.max(0,3-(g.crashes||0))} / 3`,`${Math.floor(g.boostSeconds)} / 8s`];this.els.missions.forEach((el,i)=>{if(el)el.querySelector('i').textContent=values[i];el?.classList.toggle('complete',[g.nitroCharges>0||g.nitro>0,(g.crashes||0)<=0&&g.z>CONFIG.startingZ+200,g.boostSeconds>=8][i]);});}
 }
 toast(s){this.els.toast.textContent=s;this.els.toast.classList.add('visible');this.toastExpire=performance.now()+2100;}
 reward(s){if(!this.els.reward)return;this.els.reward.textContent=s;this.els.reward.classList.remove('visible');void this.els.reward.offsetWidth;this.els.reward.classList.add('visible');clearTimeout(this.rewardTimer);this.rewardTimer=setTimeout(()=>this.els.reward.classList.remove('visible'),1050);}
 tick(){if(this.toastExpire&&performance.now()>this.toastExpire){this.els.toast.classList.remove('visible');this.toastExpire=0;}}
 hideOverlay(){this.els.overlay.classList.add('hidden');document.body.classList.remove('menu-open');}
 showOverlay(title,msg,button,onClick){this.els.overlay.classList.remove('hidden');document.body.classList.add('menu-open');this.els.overlayTitle.textContent=title;this.els.overlayMessage.textContent=msg;this.els.overlayButton.textContent=button;this.els.overlayButton.onclick=onClick;}
 showFPS(fps){this.els.fps.textContent=`${Math.round(fps)} FPS`;}
 configureMode(){if(this.els.mode)this.els.mode.textContent=CONFIG.race.label;}
 error(err){$('error').classList.remove('hidden');$('error').textContent='3D initialization error: '+(err?.stack||err?.message||err);}
}
