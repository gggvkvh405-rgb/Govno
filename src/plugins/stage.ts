import { ByAzenPlugin } from './types';

export const STAGE_BUNDLE = ['lyrics-overlay', 'share-card'] as const;

export const byazenStagePlugin: ByAzenPlugin = {
  id: 'byazen-stage',
  name: 'ByAzen Stage',
  category: 'integrations',
  description: 'Streamer pack: opens lyrics overlay and enables the share card in one toggle.',
  defaultEnabled: false,
};
