import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scenes: { Events: { UPDATE: 'update' } }, Math: { Clamp: (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)) } } }));

import { BasketballController } from '../src/puzzles/BasketballController';
import { BREAKFAST_ITEMS } from '../src/puzzles/breakfast';
import { BreakfastController } from '../src/puzzles/BreakfastController';
import { BALLS_NEEDED, HOOPS, newBasketballGame, throwBall } from '../src/puzzles/basketball';
import { StompRocketController } from '../src/puzzles/StompRocketController';
import type { GameScene } from '../src/scenes/GameScene';
import { addItem, FLAGS, getFlag, hasItem, itemCount, newGameState, setFlag } from '../src/state/GameState';
import { store } from '../src/state/Store';
import { Rng } from '../src/systems/Rng';

/**
 * A room where the Menu button is pressed during the first line or walk that matches `closeOn`:
 * that step never ends, as in `GameScene.whileOpen`. Drawing does nothing.
 */
function room(closeOn: RegExp | 'walk' | null) {
  const lines: string[] = [];
  const say = (text: string) => {
    lines.push(text);
    return closeOn instanceof RegExp && closeOn.test(text) ? new Promise<void>(() => {}) : Promise.resolve();
  };
  const drawn: unknown = new Proxy(function () {}, { get: (_t, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : drawn), apply: () => drawn });
  const actor = { x: 100, y: 330, sprite: drawn, celebrate() {}, face() {}, idle() {}, pose() {}, setPosition() {} };
  const scene = {
    add: drawn, cameras: drawn, events: drawn, tweens: drawn, time: drawn, scene: drawn,
    registry: { set() {}, get() {} },
    textures: { exists: () => false },
    theo: actor,
    lucy: { ...actor, x: 400 },
    capturePointer() {},
    keepInRoom() {},
    sayTheo: say,
    sayLucy: say,
    sayWhatsNext: () => Promise.resolve(),
    moveTheo: () => (closeOn === 'walk' ? new Promise<void>(() => {}) : Promise.resolve()),
    moveLucy: () => Promise.resolve(),
  };
  return { scene: scene as unknown as GameScene, lines };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('what was just achieved is kept when the Menu button closes the room', () => {
  beforeEach(() => store.set(newGameState(1)));

  describe('breakfast', () => {
    const holdEverything = () => store.update((s) => BREAKFAST_ITEMS.forEach((id) => addItem(s, id)));

    it.each([['the line about bringing it', /^That's everything/], ['the walk to Lucy', 'walk' as const]])('is delivered on entering the kitchen again after Menu during %s', async (_when, closeOn) => {
      holdEverything();
      void new BreakfastController(room(closeOn).scene).bringBreakfast();
      await settle();
      expect(getFlag(store.get(), FLAGS.breakfastDone)).toBe(false);

      await new BreakfastController(room(null).scene).bringBreakfast();
      expect(getFlag(store.get(), FLAGS.breakfastDone)).toBe(true);
      expect(store.get().puzzles.breakfast?.delivered).toBe(true);
      for (const id of BREAKFAST_ITEMS) expect(hasItem(store.get(), id)).toBe(false);
    });

    it('is not brought while something is missing, or twice', async () => {
      store.update((s) => BREAKFAST_ITEMS.slice(1).forEach((id) => addItem(s, id)));
      const early = room(null);
      await new BreakfastController(early.scene).bringBreakfast();
      expect(early.lines).toEqual([]);

      store.update((s) => addItem(s, BREAKFAST_ITEMS[0]));
      await new BreakfastController(room(null).scene).bringBreakfast();
      const again = room(null);
      await new BreakfastController(again.scene).bringBreakfast();
      expect(again.lines).toEqual([]);
    });
  });

  describe('basketball', () => {
    /** Theo's last shot, wound up at the last hoop after `shots` others, about to drop through the rim. */
    function lastShot(scene: GameScene, shots: number, replay = false) {
      const c = new BasketballController(scene) as unknown as Record<string, unknown> & { update(t: number, d: number): void };
      const game = newBasketballGame(new Rng(1));
      game.hoop = HOOPS.length - 1;
      game.shots = shots;
      const rim = HOOPS[game.hoop].rim;
      const ball = { ...throwBall(rim, 0.5), x: rim.x, y: rim.y + 2, vx: 0, vy: 0, phase: 'net', outcome: 'made' };
      const data = new Map<string, unknown>();
      const image = { getData: (k: string) => data.get(k), setData: (k: string, v: unknown) => data.set(k, v), setPosition: () => image, setScale: () => image, setDepth: () => image, destroy() {} };
      Object.assign(c, { game, ball, ballImage: image, phase: 'flight', replay });
      return c;
    }
    const holdBalls = () => store.update((s) => { for (let i = 0; i < BALLS_NEEDED; i++) addItem(s, 'basketball'); });

    it('has the win as soon as the last ball is through the hoop', () => {
      holdBalls();
      lastShot(room(null).scene, 4).update(0, 33);
      expect(getFlag(store.get(), FLAGS.basketballDone)).toBe(true);
      expect(itemCount(store.get(), 'basketball')).toBe(0);
      expect(store.get().records?.basketball).toBe(5);
    });

    it('counts the same shots, once, when the game is played out', async () => {
      holdBalls();
      const { scene, lines } = room(null);
      const c = lastShot(scene, 4);
      for (let i = 0; i < 300 && c.phase === 'flight'; i++) c.update(0, 33);
      await settle();
      expect(store.get().records?.basketball).toBe(5);
      expect(lines).toContain('Yay! You got every hoop!');
    });

    it('still tells a player who beat their best', async () => {
      store.update((s) => {
        setFlag(s, FLAGS.basketballDone);
        s.records = { basketball: 9 };
      });
      const { scene, lines } = room(null);
      const c = lastShot(scene, 4, true);
      for (let i = 0; i < 300 && c.phase === 'flight'; i++) c.update(0, 33);
      await settle();
      expect(store.get().records?.basketball).toBe(5);
      expect(lines).not.toContain('Every hoop again! You are so good at this!');
    });
  });

  it('has the rocket record before Theo says how high it went', async () => {
    store.update((s) => (s.records = { rocket: 234 }));
    const c = new StompRocketController(room(/./).scene);
    const inner = c as unknown as { height: number; phase: string; land(): Promise<void> };
    inner.height = 684;
    inner.phase = 'flight';
    void inner.land();
    await settle();
    expect(store.get().records?.rocket).toBe(684);
  });
});
