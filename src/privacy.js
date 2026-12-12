const KEY='motoline-consent-v1';
const defaults=Object.freeze({decided:false,analytics:false,crashReporting:false,version:1});
export function getConsent(){try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return {...defaults}}}
export function setConsent(patch){const next={...defaults,...getConsent(),...patch,decided:true};try{localStorage.setItem(KEY,JSON.stringify(next));}catch{}return next;}
export function clearConsent(){try{localStorage.removeItem(KEY)}catch{}return {...defaults};}
