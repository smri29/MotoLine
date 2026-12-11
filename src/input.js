const controls={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brake',ShiftLeft:'boost',ShiftRight:'boost',KeyE:'attack'};
export function makeInput({pause,restart,mute,quality}){
 const keyboard=new Set(),touch=new Set();
  let gyroAxis=0,gyroEnabled=false;
 const down=e=>{
  if(controls[e.code]){keyboard.add(controls[e.code]);e.preventDefault();}
  if(e.repeat)return;
  if(e.code==='KeyP'||e.code==='Escape')pause();
  if(e.code==='KeyR')restart();
  if(e.code==='KeyM')mute();
  if(['Digit1','Digit2','Digit3'].includes(e.code))quality(Number(e.code.slice(-1)));
 };
 const up=e=>{if(controls[e.code]){keyboard.delete(controls[e.code]);e.preventDefault();}};
 window.addEventListener('keydown',down,{passive:false});window.addEventListener('keyup',up,{passive:false});
 window.addEventListener('blur',()=>{keyboard.clear();touch.clear();});
  const onOrientation=e=>{if(!gyroEnabled)return;const angle=screen.orientation?.angle||0;let tilt=e.gamma||0;if(angle===90)tilt=e.beta||0;if(angle===270)tilt=-(e.beta||0);gyroAxis=Math.max(-1,Math.min(1,tilt/28));};
  async function enableGyro(){
   try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted')return false;}gyroEnabled=true;window.addEventListener('deviceorientation',onOrientation);return true;}catch{return false;}
  }
 for(const b of document.querySelectorAll('[data-control]')){
  const v=b.dataset.control;
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(v);});
  for(const type of ['pointerup','lostpointercapture','pointercancel'])b.addEventListener(type,()=>touch.delete(v));
 }
  return {isDown:x=>keyboard.has(x)||touch.has(x),steer:()=>Math.max(-1,Math.min(1,(keyboard.has('right')?1:0)-(keyboard.has('left')?1:0)+(touch.has('right')?1:0)-(touch.has('left')?1:0)+gyroAxis*.82)),enableGyro,gyroEnabled:()=>gyroEnabled};
}
