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
  nitroMinSpeed: 8,
  coinBasePoints: 40,
  missionReward: 250,
  bikeModelUrl: '/assets/models/motoline-hero-bike.glb',
  modelUrls: Object.freeze({hero:'/assets/models/motoline-hero-bike.glb',rival:'/assets/models/motoline-rival-bike.glb',traffic:'/assets/models/motoline-traffic-car.glb'}),
  graphics: 'high',
  sectors: Object.freeze([
    Object.freeze({key:'alpineGate',label:'ALPINE GATE',start:32,end:1120,theme:'alpine',traffic:.92,hazards:'roadblock',curve:.92,music:'low'}),
    Object.freeze({key:'pineDescent',label:'PINE DESCENT',start:1120,end:2240,theme:'alpine',traffic:1.08,hazards:'cones',curve:1.14,music:'mid'}),
    Object.freeze({key:'nightPass',label:'NIGHT PASS',start:2240,end:3360,theme:'night',traffic:1.18,hazards:'oil',curve:1.28,music:'high'}),
    Object.freeze({key:'rivalRidge',label:'RIVAL RIDGE',start:3360,end:4480,theme:'storm',traffic:1.25,hazards:'debris',curve:1.2,music:'high',wetness:1}),
    Object.freeze({key:'finalRun',label:'FINAL RUN',start:4480,end:5578,theme:'morning',chapter:'canyon',traffic:.96,hazards:'roadblock',curve:.86,music:'mid',wetness:0}),
  ]),
  bikeArchetypes: Object.freeze({
    balanced:Object.freeze({label:'FALCON',subtitle:'Balanced all-rounder',paint:'#e33f45',accel:25.5,topSpeed:80,handling:3.8,brake:49,nitroDuration:3.4,weight:1,grip:1,cornering:1,shoulderGrip:.76,steeringStability:.82,suspension:.74,recovery:.72,nitroSteering:.84}),
    sprint:Object.freeze({label:'VIPER',subtitle:'High speed / light grip',paint:'#e6b735',accel:27.5,topSpeed:86,handling:3.25,brake:45,nitroDuration:3.05,weight:.82,grip:.82,cornering:.78,shoulderGrip:.58,steeringStability:.62,suspension:.62,recovery:.58,nitroSteering:.68}),
    grip:Object.freeze({label:'COBRA',subtitle:'Tight lines / slower top end',paint:'#2e75b6',accel:24,topSpeed:75,handling:5.1,brake:56,nitroDuration:3.8,weight:1.18,grip:1.2,cornering:1.24,shoulderGrip:.92,steeringStability:1.02,suspension:.92,recovery:.9,nitroSteering:1.02}),
  }),
  modes: Object.freeze({
    goated:Object.freeze({label:'GOATED RUN',subtitle:'One road. Every condition. No second chances.',timed:false,timeLimit:null}),
    timeTrial:Object.freeze({label:'TIME TRIAL',subtitle:'Beat the clock. Clean sectors earn time.',timed:true,timeLimit:105}),
  }),
  race: Object.freeze({label:'GOATED RUN',subtitle:'One road. Every condition. No second chances.',timed:false}),
});
export function sectorAt(z){for(const sector of CONFIG.sectors)if(z>=sector.start&&z<sector.end)return sector;return z<CONFIG.sectors[0].start?CONFIG.sectors[0]:CONFIG.sectors[CONFIG.sectors.length-1];}
export const clamp = (x,a,b)=> Math.max(a,Math.min(b,x));
export const lerp = (a,b,t)=>a+(b-a)*t;
export function smooth(a,b,t){const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);}
export function seededRandom(seed=131){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
