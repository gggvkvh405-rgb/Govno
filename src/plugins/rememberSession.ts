import { storedFlag, type StoredFlag } from '../lyrics/flag';
import type { LoopMode } from '../types/views';
import { ByAzenPlugin } from './types';

export type RememberItem = 'queue' | 'shuffle' | 'loop' | 'volume' | 'muted' | 'remaining';

export const rememberFlags: Record<RememberItem, StoredFlag> = {
  queue: storedFlag('byazen_remember_queue', () => true),
  shuffle: storedFlag('byazen_remember_shuffle', () => true),
  loop: storedFlag('byazen_remember_loop', () => true),
  // stała głośność sprzed 4.10.2 znaczyła „nie pamiętaj”, więc tak zostaje
  volume: storedFlag(
    'byazen_remember_volume',
    () => localStorage.getItem('byazen_volume_fixed_on') !== '1'
  ),
  // wyciszenie po starcie wygląda jak awaria, dlatego domyślnie się go nie pamięta
  muted: storedFlag('byazen_remember_muted'),
  remaining: storedFlag('byazen_remember_remaining', () => true),
};

export const remembers = (item: RememberItem) => rememberFlags[item].get();

const LOOP_KEY = 'byazen_loop_mode';
const MUTED_KEY = 'byazen_muted';
const REMAINING_KEY = 'byazen_show_remaining';

// stan przycisków zapisuje się zawsze, żeby włączona później opcja przywróciła ostatni, a nie dawny
function saveFlag(key: string, value: string) {
  if (localStorage.getItem(key) !== value) localStorage.setItem(key, value);
}

export function startupLoopMode(): LoopMode {
  const v = localStorage.getItem(LOOP_KEY);
  return remembers('loop') && (v === 'all' || v === 'one') ? v : 'off';
}

export const saveLoopMode = (m: LoopMode) => saveFlag(LOOP_KEY, m);

export const startupMuted = () => remembers('muted') && localStorage.getItem(MUTED_KEY) === '1';

export const saveMuted = (m: boolean) => saveFlag(MUTED_KEY, m ? '1' : '0');

export const startupShowRemaining = () =>
  remembers('remaining') && localStorage.getItem(REMAINING_KEY) === '1';

export const saveShowRemaining = (on: boolean) => saveFlag(REMAINING_KEY, on ? '1' : '0');

export const rememberSessionPlugin: ByAzenPlugin = {
  id: 'remember-session',
  name: 'Remember player state',
  category: 'playback',
  description: 'Brings back your queue, shuffle, repeat and volume when you reopen ByAzen.',
  defaultEnabled: true,
  core: 'always',
};
