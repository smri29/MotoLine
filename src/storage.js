const KEY = 'motoline-save-v1';

const defaults = Object.freeze({
  quality: null,
  muted: false,
  bikePaint: '#e33f45',
  bikePreview: '/assets/library/garage/motorcycles/falcon-red-preview.png',
  riderAccent: '#fbc25e',
  modeKey: 'goated',
  bikeKey: 'balanced',
});

export function loadSave() {
  try {
    const legacyQuality = Number(localStorage.getItem('motoline-quality'));
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (raw.quality == null && legacyQuality >= 1 && legacyQuality <= 3) raw.quality = legacyQuality;
    return {...defaults, ...raw};
  } catch {
    return {...defaults};
  }
}

export function savePatch(patch) {
  try {
    const next = {...loadSave(), ...patch};
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return {...defaults, ...patch};
  }
}

export {defaults as SAVE_DEFAULTS};
