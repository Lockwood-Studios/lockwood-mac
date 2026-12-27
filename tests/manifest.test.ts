import { describe, expect, it } from 'vitest';
import manifest from '../public/assets/manifest.json';

interface Entry {
  file?: string;
  frameWidth?: number;
  frameHeight?: number;
  frames?: number;
}

const files = import.meta.glob<string>('../public/assets/**/*.png', { query: '?inline', import: 'default', eager: true });
const drawn = (entries: object) => Object.entries(entries as Record<string, Entry>).filter(([, e]) => e.file);
const source = (entry: Entry) => files[`../public/assets/${entry.file}`];

/** Width and height, read from the PNG's header. */
function pngSize(entry: Entry): [number, number] {
  const head = atob(source(entry).split(',')[1].slice(0, 32));
  const u32 = (at: number) => [0, 1, 2, 3].reduce((n, i) => n * 256 + head.charCodeAt(at + i), 0);
  return [u32(16), u32(20)];
}

describe('the asset manifest', () => {
  it('names only pictures that are there', () => {
    const missing = [...drawn(manifest.images), ...drawn(manifest.spritesheets)].filter(([, e]) => !source(e));
    expect(missing.map(([key]) => key)).toEqual([]);
  });

  it('counts no more frames than each sheet holds', () => {
    const wrong = drawn(manifest.spritesheets).filter(([, e]) => {
      const [across, down] = [pngSize(e)[0] / e.frameWidth!, pngSize(e)[1] / e.frameHeight!];
      return !Number.isInteger(across) || !Number.isInteger(down) || across * down < (e.frames ?? 1);
    });
    expect(wrong.map(([key]) => key)).toEqual([]);
  });

  it('has the jump and the landing of the rocket stomp', () => {
    expect(manifest.spritesheets.theo_stomp).toMatchObject({ frameWidth: 64, frameHeight: 96, frames: 2 });
    expect(pngSize(manifest.spritesheets.theo_stomp)).toEqual([128, 96]);
  });
});
