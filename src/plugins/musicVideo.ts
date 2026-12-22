import { ByAzenPlugin } from './types';

export const musicVideoPlugin: ByAzenPlugin = {
  id: 'music-video',
  name: 'Music video',
  category: 'interface',
  description: 'Plays the music video in place of the cover art. The sound stays the same.',
  defaultEnabled: false,
};
