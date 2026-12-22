import { describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a: unknown[]) => invoke(...a) }));

describe('prefs mirror', () => {
  it('restores from the database and sends only changed keys', async () => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('byazen_b', '2');
    localStorage.setItem('byazen_home_cache_v1', 'big');
    localStorage.setItem('byazen_spotify_token', 'secret');
    invoke.mockImplementation(async (cmd: string) =>
      cmd === 'prefs_load' ? { byazen_a: '1' } : undefined
    );
    const { initPrefsMirror } = await import('../utils/prefsMirror');
    await initPrefsMirror();
    expect(localStorage.getItem('byazen_a')).toBe('1');
    await vi.advanceTimersByTimeAsync(1000);
    expect(invoke).toHaveBeenLastCalledWith('prefs_apply', { changes: { byazen_b: '2' } });

    localStorage.setItem('byazen_queue_pos', '{"id":"x"}');
    await vi.advanceTimersByTimeAsync(1500);
    expect(invoke).toHaveBeenCalledTimes(2);
    localStorage.setItem('byazen_lang', 'pl');
    localStorage.removeItem('byazen_b');
    localStorage.setItem('byazen_mxm_usertoken', 't');
    await vi.advanceTimersByTimeAsync(1000);
    expect(invoke).toHaveBeenLastCalledWith('prefs_apply', {
      changes: { byazen_queue_pos: '{"id":"x"}', byazen_lang: 'pl', byazen_b: null },
    });
    vi.useRealTimers();
  });
});
