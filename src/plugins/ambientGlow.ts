import { ByAzenPlugin } from './types';

// kolory nakłada efekt w App (applyCoverTheme), plugin jest tylko przełącznikiem
export const ambientGlowPlugin: ByAzenPlugin = {
  id: 'ambient-glow',
  name: 'Ambient cover glow',
  category: 'interface',
  description: 'Tints the player backdrop with colors sampled from the current album art.',
  defaultEnabled: false,
};
