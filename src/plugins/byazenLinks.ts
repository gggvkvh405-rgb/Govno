import { invoke } from '@tauri-apps/api/core';
import { ByAzenPlugin } from './types';

// rejestracja w systemie tylko przy włączonej wtyczce, wyłączenie ją usuwa
const register = (on: boolean) => void invoke('deeplink_register', { on }).catch(() => undefined);

export const byazenLinksPlugin: ByAzenPlugin = {
  id: 'byazen-links',
  name: 'byazen:// links',
  category: 'control',
  description: 'Opens byazen://play?v=<id> links from the browser or other apps in ByAzen.',
  defaultEnabled: false,
  onEnable() {
    register(true);
  },
  onDisable() {
    register(false);
  },
};
