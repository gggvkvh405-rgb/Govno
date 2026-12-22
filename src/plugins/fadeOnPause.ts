import { ByAzenPlugin } from './types';

export const FADE_PAUSE_MS_KEY = 'byazen_fade_pause_ms';

export function getFadePauseMs(): number {
  const v = Number(localStorage.getItem(FADE_PAUSE_MS_KEY));
  if (Number.isFinite(v) && v >= 0 && v <= 800) return v;
  return 280;
}

export function setFadePauseMs(ms: number) {
  localStorage.setItem(FADE_PAUSE_MS_KEY, String(ms));
}

export const fadeOnPausePlugin: ByAzenPlugin = {
  id: 'fade-on-pause',
  name: 'Fade on pause',
  category: 'sound',
  description: 'Smooth volume fade when pausing and a gentle fade-in when resuming.',
  defaultEnabled: false,
};
