import {getConsent} from './privacy.js';

const queueKey='motoline-diagnostics-v1';
const eventEndpoint=import.meta.env.VITE_ANALYTICS_ENDPOINT||'';
const crashEndpoint=import.meta.env.VITE_CRASH_ENDPOINT||'';
let initialized=false;
const safeError=error=>({name:error?.name||'Error',message:String(error?.message||error||'Unknown error').slice(0,500),stack:String(error?.stack||'').slice(0,3000)});
function readQueue(){try{return JSON.parse(localStorage.getItem(queueKey)||'[]')}catch{return[]}}
function writeQueue(items){try{localStorage.setItem(queueKey,JSON.stringify(items.slice(-20)))}catch{}}
function enqueue(payload){writeQueue([...readQueue(),payload]);}
function send(endpoint,payload){if(!endpoint)return;fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});}
export function reportEvent(name,data={}){const consent=getConsent();if(!consent.analytics)return;const payload={type:'event',name,timestamp:new Date().toISOString(),data};enqueue(payload);send(eventEndpoint,payload);}
export function reportCrash(error,context={}){const consent=getConsent();if(!consent.crashReporting){console.error('Motoline diagnostic suppressed until consent.',error);return;}const payload={type:'crash',error:safeError(error),context,timestamp:new Date().toISOString(),url:location.pathname};enqueue(payload);send(crashEndpoint,payload);}
export function initDiagnostics(){if(initialized)return;initialized=true;window.addEventListener('error',event=>reportCrash(event.error||new Error(event.message),{source:'window',filename:event.filename,line:event.lineno}));window.addEventListener('unhandledrejection',event=>reportCrash(event.reason,{source:'promise'}));document.getElementById('game')?.addEventListener('webglcontextlost',event=>{event.preventDefault();reportCrash(new Error('WebGL context lost'),{source:'webgl'})});}
