import { Channel, invoke } from '@tauri-apps/api/core';
import type { LyricsProvider, LyricsResult, Track } from '../api/youtube';
import { getLyricsPrefs, lyricsUpgrade } from './prefs';

// tokeny i sekret Musixmatch trzyma teraz backend w zaszyfrowanym pliku, kopie z localStorage są zbędne
for (const key of [
  'byazen_mxm_tokens',
  'byazen_mxm_client',
  'byazen_mxm_secret',
  'byazen_mxm_web_down',
  'byazen_mxm_usertoken',
  'byazen_mxm_cooldown',
]) {
  localStorage.removeItem(key);
}

export type LyricsTrack = Pick<Track, 'id' | 'title' | 'artist' | 'durationSec'>;

export function getLyrics(
  track: LyricsTrack,
  lang: string,
  preferred?: LyricsProvider,
  onUpdate?: (res: LyricsResult) => void
): Promise<LyricsResult | null> {
  const channel = new Channel<LyricsResult>();
  if (onUpdate) channel.onmessage = onUpdate;
  return invoke<LyricsResult>('lyrics_get', {
    track: {
      id: track.id,
      title: track.title,
      artist: track.artist,
      durationSec: track.durationSec,
    },
    lang,
    preferred: preferred ?? 'Auto',
    prefs: getLyricsPrefs(),
    smart: localStorage.getItem('byazen_smart_lyrics') !== '0',
    upgrade: lyricsUpgrade.get(),
    listen: Boolean(onUpdate),
    onUpdate: channel,
  });
}

export function clearLyricsCache() {
  void Promise.resolve()
    .then(() => invoke('lyrics_clear_cache'))
    .catch(() => undefined);
}
