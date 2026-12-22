import { ByAzenPlugin } from './types';

let pauseCallback: (() => void) | null = null;

export function registerAutoPauseCallback(cb: () => void) {
  pauseCallback = cb;
}

export const autoPauseBlurPlugin: ByAzenPlugin = {
  id: 'auto-pause-blur',
  name: 'Pause when unfocused',
  category: 'playback',
  description: 'Pauses playback when you switch to another app or minimize ByAzen.',
  defaultEnabled: false,
  onAppFocus(focused) {
    if (!focused) pauseCallback?.();
  },
};
