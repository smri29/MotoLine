import { CONFIG } from './config.js';
const TAU=Math.PI*2;
// One shared centreline drives the road mesh, camera, traffic and minimap.
// The stronger, slower arcs make each turn readable at race speed instead of
// flattening into a visually straight highway.
export function trackX(z) { return 28*Math.sin(z/300)+15*Math.sin(z/760)+7*Math.sin(z/125)+3*Math.sin(z/52); }
export function trackY(z) { return 4.4*Math.sin(z/330)+2.4*Math.sin(z/700)+1.1*Math.sin(z/126)+.5*Math.sin(z/56); }
export function trackDX(z) {return (trackX(z+1)-trackX(z-1))*.5;}
export function trackDY(z) {return (trackY(z+1)-trackY(z-1))*.5;}
export function trackAngle(z) {return Math.atan2(trackDX(z),1);}
export function trackBank(z) {const curvature=(trackDX(z+12)-trackDX(z-12))/24;return Math.max(-.30,Math.min(.30,Math.atan(trackDX(z))*.82+curvature*1.25));}
export function pose(z,lateral=0){
  const a=trackAngle(z),bank=trackBank(z);return {x:trackX(z)+Math.cos(a)*lateral,y:trackY(z)+Math.sin(bank)*lateral,z:z-Math.sin(a)*lateral,a,bank};
}
export function roadEdge(z,offset,dy=0){const p=pose(z,offset);return [p.x,p.y+dy,p.z];}
export const ROAD=CONFIG.roadHalfWidth;
