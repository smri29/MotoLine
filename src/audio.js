/** Hybrid audio runtime: supplied music/SFX assets plus lightweight original WebAudio layers. */
export class AudioManager {
 constructor(muted=false){this.ctx=null;this.muted=Boolean(muted);this.ready=false;this.volume=.65;this.sectorIntensity=.82;this.wetness=0;this.nextMusic=0;this.musicStep=0;this.wasBoosting=false;this.wasBraking=false;this.lastGear=0;this.sfx={};this.engineLayers={};this.loops={};this.boostSynth=null;this.boostActive=false;this.state='menu';}
 async unlock(){
  if(this.ready){if(this.ctx?.state==='suspended')await this.ctx.resume();return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  const ctx=this.ctx=new AC();const master=ctx.createGain();master.gain.value=this.muted?0:this.volume;master.connect(ctx.destination);this.master=master;
  this.low=ctx.createBiquadFilter();this.low.type='lowpass';this.low.frequency.value=900;this.low.connect(master);
  this.eng=ctx.createGain();this.eng.gain.value=.01;this.eng.connect(this.low);
  this.osc1=ctx.createOscillator();this.osc1.type='sawtooth';this.osc1.frequency.value=42;this.osc1.connect(this.eng);this.osc1.start();
  this.osc2=ctx.createOscillator();this.osc2.type='triangle';this.osc2.frequency.value=83;const o2=ctx.createGain();o2.gain.value=.18;this.osc2.connect(o2);o2.connect(this.eng);this.osc2.start();
  const len=ctx.sampleRate*3,buffer=ctx.createBuffer(1,len,ctx.sampleRate),samples=buffer.getChannelData(0);
  let r=1337;for(let i=0;i<len;i++){r=(Math.imul(r,1664525)+1013904223)>>>0;samples[i]=((r/4294967296)*2-1)*.55;}
  this.noise=ctx.createBufferSource();this.noise.buffer=buffer;this.noise.loop=true;
  const high=ctx.createBiquadFilter();high.type='highpass';high.frequency.value=270;
  this.wind=ctx.createGain();this.wind.gain.value=0;this.noise.connect(high);high.connect(this.wind);this.wind.connect(master);this.noise.start();
  this.musicBus=ctx.createGain();this.musicBus.gain.value=.72;this.musicBus.connect(master);
  this.musicAsset=new Audio('/assets/library/audio/music/redline_rush.ogg');this.musicAsset.loop=true;this.musicAsset.preload='auto';this.musicAsset.volume=.28;this.musicAsset.load();
  for(const name of ['collision_impact','checkpoint','race_go','engine_rev','combat_hit','metal_scrape','countdown_tick','tire_skid','gear_shift','police_siren']){const a=new Audio(`/assets/library/audio/sfx/${name}.ogg`);a.preload='auto';this.sfx[name]=a;}
  for(const name of ['engine_idle','engine_low_rpm','engine_mid_rpm','engine_high_rpm']){const a=new Audio(`/assets/library/audio/sfx/${name}.ogg`);a.preload='auto';a.loop=true;a.volume=0;this.engineLayers[name]=a;}
  for(const name of ['road_tire_roll','wind_rush','rain_ambience']){const a=new Audio(`/assets/library/audio/sfx/${name}.ogg`);a.preload='auto';a.loop=true;a.volume=0;this.loops[name]=a;}
  this.ready=true;this.setActive(false);await ctx.resume();
 }
 setSectorIntensity(level='mid'){this.sectorIntensity=level==='high'?1:level==='low'?.72:.86;if(this.musicAsset)this.musicAsset.volume=.28*this.sectorIntensity;if(this.musicBus)this.musicBus.gain.value=.72*this.sectorIntensity;}
 setWetness(value=0){this.wetness=Math.max(0,Math.min(1,value));}
 setState(state){this.state=state;if(state!=='boosting')this.stopBoost();if(state!=='racing'&&state!=='boosting'&&state!=='braking')this.stopLoops();}
 setActive(value){this.active=value;if(!value){this.setState('menu');this.stopBoost();this.stopLoops();}else this.setState('racing');this.update(this.speed||0,false);if(this.ready){if(value&&!this.muted)this.musicAsset?.play().catch(()=>{});else this.musicAsset?.pause();}}
 stopLoops(){for(const clip of [...Object.values(this.engineLayers),...Object.values(this.loops)]){clip.pause();clip.currentTime=0;clip.volume=0;}}
 setLoopVolume(clip,volume,rate=1){if(!clip)return;clip.volume=this.muted?0:Math.max(0,Math.min(.75,volume));clip.playbackRate=rate;if(clip.volume>0&&!this.muted)clip.play().catch(()=>{});else clip.pause();}
 playSfx(name,volume=.7){const source=this.sfx[name];if(!source||this.muted)return null;const clip=source.cloneNode();clip.volume=volume;clip.play().catch(()=>{});return clip;}
 stopBoost(){if(this.boostClip){this.boostClip.pause();this.boostClip.currentTime=0;this.boostClip=null;}if(this.boostSynth){const {osc,gain}=this.boostSynth;try{const now=this.ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(.0001,now,.025);osc.stop(now+.09);}catch{}this.boostSynth=null;}if(this.boostActive){this.boostActive=false;this.playSfx('engine_rev',.18);}}
 toggle(){this.muted=!this.muted;if(this.master&&this.ctx)this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.06);if(this.musicAsset)this.musicAsset.muted=this.muted;return !this.muted;}
 update(speed=0,throttle=false,braking=false,boosting=false){
  this.speed=speed;if(!this.ready)return;
  if(this.musicAsset){this.musicAsset.playbackRate=1+Math.min(.08,speed/80*.08);this.musicAsset.muted=this.muted;}
  const t=this.ctx.currentTime,vel=Math.max(0,Math.min(1,speed/80));
  const state=boosting?'boosting':braking?'braking':this.active?'racing':'menu';if(state!==this.state)this.setState(state);
  const engineRpm=44+vel*126+(throttle?21:0)+(Math.sin(t*5)*2);
  this.osc1.frequency.setTargetAtTime(engineRpm,t,.08);this.osc2.frequency.setTargetAtTime(engineRpm*2.01,t,.08);
  this.low.frequency.setTargetAtTime(360+vel*1300,t,.12);
  this.eng.gain.setTargetAtTime(this.active?.055+vel*.055:0.0001,t,.12);
  this.wind.gain.setTargetAtTime(this.active?.008+Math.pow(vel,2)*.12:0.0001,t,.13);
  const rpm=vel;
  this.setLoopVolume(this.engineLayers.engine_idle,this.active?.20*(1-rpm):0,1+rpm*.05);
  this.setLoopVolume(this.engineLayers.engine_low_rpm,this.active?.25*Math.max(0,1-Math.abs(rpm-.32)*3):0,1+rpm*.10);
  this.setLoopVolume(this.engineLayers.engine_mid_rpm,this.active?.28*Math.max(0,1-Math.abs(rpm-.58)*2.2):0,1+rpm*.14);
  this.setLoopVolume(this.engineLayers.engine_high_rpm,this.active?.30*Math.max(0,(rpm-.68)*3):0,1+rpm*.18);
  this.setLoopVolume(this.loops.road_tire_roll,this.active?.12*vel:0,.85+vel*.25);
  this.setLoopVolume(this.loops.wind_rush,this.active?.18*vel*vel:0,.8+vel*.3);
  this.setLoopVolume(this.loops.rain_ambience,this.active?.09*this.wetness:0,.92+vel*.08);
  const gear=speed<1?0:Math.min(6,Math.max(1,Math.ceil(speed/13)));if(gear!==this.lastGear&&gear>0&&this.active){this.playSfx('gear_shift',.26);this.lastGear=gear;}
  if(boosting&&!this.wasBoosting)this.boost();
  if(!boosting&&this.wasBoosting)this.stopBoost();
  if(braking&&!this.wasBraking)this.skid();
  this.wasBoosting=boosting;this.wasBraking=braking;
  if(this.active&&!this.muted&&t>=this.nextMusic){const notes=[110,138.59,164.81,196,164.81,138.59,123.47,164.81],step=this.musicStep++,osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type='triangle';osc.frequency.value=notes[step%notes.length]*(speed>45?2:1);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.038,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+.30);osc.connect(gain);gain.connect(this.musicBus||this.master);osc.start(t);osc.stop(t+.32);if(step%4===0){const bass=this.ctx.createOscillator(),bg=this.ctx.createGain();bass.type='sine';bass.frequency.value=notes[step%notes.length]/2;bg.gain.setValueAtTime(.0001,t);bg.gain.exponentialRampToValueAtTime(.045,t+.035);bg.gain.exponentialRampToValueAtTime(.0001,t+.34);bass.connect(bg);bg.connect(this.musicBus||this.master);bass.start(t);bass.stop(t+.36);}this.nextMusic=t+.38;}
 }
 impact(kind='collision'){
  this.setState('crash');const hard=['roadblock','movingBarrier','policeBlock'].includes(kind);this.playSfx('collision_impact',hard?.85:.65);this.playSfx(kind==='gravel'||kind==='oil'?'tire_skid':'metal_scrape',hard?.42:.28);if(!this.ready||this.muted)return;const t=this.ctx.currentTime;
  const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type='sawtooth';osc.frequency.setValueAtTime(120,t);osc.frequency.exponentialRampToValueAtTime(45,t+.33);
  gain.gain.setValueAtTime(.18,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.37);
  osc.connect(gain);gain.connect(this.master);osc.start(t);osc.stop(t+.39);
 }
 coin(){if(!this.ready||this.muted)return;const t=this.ctx.currentTime,osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(760,t);osc.frequency.exponentialRampToValueAtTime(1320,t+.12);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.015);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);osc.connect(gain);gain.connect(this.master);osc.start(t);osc.stop(t+.2);}
 boost(){this.boostActive=true;this.boostClip=this.playSfx('engine_rev',.55);if(!this.ready||this.muted)return;const t=this.ctx.currentTime,osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type='sawtooth';osc.frequency.setValueAtTime(180,t);osc.frequency.exponentialRampToValueAtTime(520,t+.25);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.09,t+.02);osc.connect(gain);gain.connect(this.master);osc.start(t);this.boostSynth={osc,gain};}
 combat(){this.playSfx('combat_hit',.7);}
 police(){this.playSfx('police_siren',.3);}
 gravel(){this.playSfx('tire_skid',.25);}
 skid(){this.playSfx('tire_skid',.42);}
 finish(){this.setState('finish');this.playSfx('race_go',.8);if(!this.ready||this.muted)return;const t=this.ctx.currentTime;[523,659,784,1046].forEach((freq,i)=>{const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type='triangle';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,t+i*.12);gain.gain.exponentialRampToValueAtTime(.14,t+i*.12+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+i*.12+.28);osc.connect(gain);gain.connect(this.master);osc.start(t+i*.12);osc.stop(t+i*.12+.3);});}
 checkpoint(){this.playSfx('checkpoint',.7);if(!this.ready||this.muted)return;const t=this.ctx.currentTime;
  for(let j=0;j<2;j++){const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type='sine';osc.frequency.value=720+j*240;
   gain.gain.setValueAtTime(.0001,t+j*.15);gain.gain.exponentialRampToValueAtTime(.09,t+j*.15+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+j*.15+.14);
   osc.connect(gain);gain.connect(this.master);osc.start(t+j*.15);osc.stop(t+j*.15+.16);}
 }
}
