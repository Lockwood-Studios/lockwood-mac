import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Math: { Clamp: (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)) } } }));
vi.mock('../src/systems/Sfx', () => ({ playVoice: () => {} }));

import { Dialogue } from '../src/systems/Dialogue';

/** Draws nothing; its lines last until they are cut short. */
const drawn: unknown = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : drawn), apply: () => drawn });
const scene = { add: drawn, time: drawn } as unknown as Phaser.Scene;

it('a line cut short lets the sequence go on when cleared, and ends it when the scene closes', async () => {
  const after: string[] = [];
  const cleared = new Dialogue(scene);
  void cleared.say('Race time!', 0, 0).then(() => after.push('cleared'));
  cleared.clear();
  const closed = new Dialogue(scene);
  void closed.say('What a race car!', 0, 0).then(() => after.push('closed'));
  closed.close();
  await new Promise((r) => setTimeout(r, 0));
  expect(after).toEqual(['cleared']);
});
