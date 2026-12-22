import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { updaterPlatforms } from './make-latest-json.mjs';

const dir = mkdtempSync(join(tmpdir(), 'byazen-latest-'));
const put = (sub, name, signed = true) => {
  mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, sub, name), '');
  if (signed) writeFileSync(join(dir, sub, `${name}.sig`), `sig ${name}\n`);
};
put('appimage', 'ByAzen_9.8.7_aarch64.AppImage');
put('appimage', 'ByAzen_9.8.7_amd64.AppImage');
put('deb', 'ByAzen_9.8.7_amd64.deb');
put('deb', 'ByAzen_9.8.7_arm64.deb');
put('rpm', 'ByAzen-9.8.7-1.aarch64.rpm');
put('rpm', 'ByAzen-9.8.7-1.x86_64.rpm');
put('nsis', 'ByAzen_9.8.7_x64-setup.exe');
put('nsis', 'ByAzen_9.8.7_arm64-setup.exe', false);
put('macos', 'ByAzen.app.tar.gz');
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const platforms = updaterPlatforms(dir, 'https://dl');
const file = (key) => platforms[key]?.url.replace('https://dl/', '');

describe('updaterPlatforms', () => {
  it('gives each Linux architecture its own AppImage, deb and rpm', () => {
    expect(file('linux-x86_64')).toBe('ByAzen_9.8.7_amd64.AppImage');
    expect(file('linux-x86_64-appimage')).toBe('ByAzen_9.8.7_amd64.AppImage');
    expect(file('linux-x86_64-deb')).toBe('ByAzen_9.8.7_amd64.deb');
    expect(file('linux-x86_64-rpm')).toBe('ByAzen-9.8.7-1.x86_64.rpm');
    expect(file('linux-aarch64')).toBe('ByAzen_9.8.7_aarch64.AppImage');
    expect(file('linux-aarch64-appimage')).toBe('ByAzen_9.8.7_aarch64.AppImage');
    expect(file('linux-aarch64-deb')).toBe('ByAzen_9.8.7_arm64.deb');
    expect(file('linux-aarch64-rpm')).toBe('ByAzen-9.8.7-1.aarch64.rpm');
    expect(platforms['linux-aarch64-deb'].signature).toBe('sig ByAzen_9.8.7_arm64.deb');
  });

  it('skips files without a signature and keeps Windows and macOS keys', () => {
    expect(file('windows-x86_64-nsis')).toBe('ByAzen_9.8.7_x64-setup.exe');
    expect(platforms['windows-aarch64-nsis']).toBeUndefined();
    expect(platforms['windows-x86_64']).toBeUndefined();
    expect(file('darwin-aarch64')).toBe('ByAzen.app.tar.gz');
  });
});
