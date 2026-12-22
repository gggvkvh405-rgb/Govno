import { ByAzenPlugin } from './types';

export const windowTitlePlugin: ByAzenPlugin = {
  id: 'window-title',
  name: 'Dynamic window title',
  category: 'interface',
  description: 'Updates the window title to show the current artist and track name.',
  defaultEnabled: false,
  onNowPlaying(info) {
    document.title = info ? `${info.artist} - ${info.title} | ByAzen` : 'ByAzen';
  },
  onDisable() {
    document.title = 'ByAzen';
  },
};
