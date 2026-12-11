export const CONFIG = Object.freeze({
  version: '0.7.0',
  productName: 'Motoline',
  raceLength: 5600,
  startingZ: 32,
  maxSpeed: 80, // metres per second (~288km/h)
  checkpointEvery: 900,
  roadHalfWidth: 8.6,
  shoulderHalfWidth: 11.0,
  trafficCount: 24,
  coinCount: 45,
  coinStart: 260,
  coinSpacing: 115,
  nitroCoinCost: 15,
  nitroDuration: 3.4,
  coinBasePoints: 40,
  missionReward: 250,
  bikeModelUrl: null, // put a licensed .glb into public/assets/models/ and set path here
  graphics: 'high',
  race: Object.freeze({label:'GOATED RUN',subtitle:'One road. Every condition. No second chances.',timed:false}),
});
export const clamp = (x,a,b)=> Math.max(a,Math.min(b,x));
export const lerp = (a,b,t)=>a+(b-a)*t;
export function smooth(a,b,t){const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);}
export function seededRandom(seed=131){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
