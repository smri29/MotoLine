// Provider-neutral contract for the connected release. These methods stay
// disabled until an authenticated backend is configured; they must never make
// the static showcase pretend that a local result is globally authoritative.
export const onlineStatus=Object.freeze({configured:Boolean(import.meta.env.VITE_API_BASE_URL),mode:'offline'});
export function requireOnline(){if(!onlineStatus.configured)throw new Error('Connected services are not configured. Set VITE_API_BASE_URL and provide an authenticated backend.');}
export async function signIn(){requireOnline();throw new Error('Authentication provider adapter is not installed.');}
export async function loadCloudSave(){requireOnline();throw new Error('Cloud-save adapter is not installed.');}
export async function submitAuthoritativeResult(){requireOnline();throw new Error('Server-authoritative result adapter is not installed.');}
export async function fetchLeaderboard(){requireOnline();throw new Error('Leaderboard adapter is not installed.');}
export async function validateReplay(){requireOnline();throw new Error('Anti-cheat validation adapter is not installed.');}
