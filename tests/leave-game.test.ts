import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAGS, addItem, getFlag, hasItem, itemCount, newGameState } from '../src/state/GameState';
import { store } from '../src/state/Store';
import type { GameScene } from '../src/scenes/GameScene';

/**
 * The Menu button closes the room in the middle of a game. By the time the games hear of it, Phaser
 * has taken down the room's camera and sprites; touching one throws, and a throw there stops the
 * whole game until the page is reloaded.
 */
vi.mock('phaser', () => ({
  default: {
    Scenes: { Events: { UPDATE: 'update' } },
    Math: { Clamp: (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), Easing: { Sine: { InOut: (v: number) => v } } },
  },
}));
vi.mock('../src/systems/Sfx', () => ({ playSfx: () => {} }));
vi.mock('../src/systems/Music', () => ({ playMusic: () => {} }));
vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });

const { StompRocketController } = await import('../src/puzzles/StompRocketController');
const { BasketballController } = await import('../src/puzzles/BasketballController');

/** Something that takes any call, until the room closes. */
function part(room: { closed: boolean }, own: Record<string, unknown> = {}): unknown {
  const p: unknown = new Proxy(own, {
    get(target, key) {
      if (room.closed) throw new Error(`used ${String(key)} after the room closed`);
      return key in target ? target[key as string] : () => p;
    },
  });
  return p;
}

/** A room whose lines and walks wait to be let go, like the real ones. */
function fakeRoom() {
  const room = { closed: false };
  const waiting: (() => void)[] = [];
  /** Movements under way. Unlike lines and walks, these are dropped when the room closes. */
  const tweens: (() => void)[] = [];
  const updates = new Set<() => void>();
  const panel: { value: unknown } = { value: null };
  const wait = () => {
    if (room.closed) throw new Error('spoke or walked after the room closed');
    return new Promise<void>((resolve) => waiting.push(resolve));
  };
  const person = () => part(room, { x: 0, y: 0, sprite: part(room, { x: 0, y: 0 }) });
  let pointer: { down: (p?: unknown) => void; up: (p?: unknown) => void } | null = null;
  const scene = {
    theo: person(),
    lucy: person() as unknown,
    cameras: { main: part(room) },
    add: part(room),
    tweens: part(room, { isTweening: () => false, add: (t: { onComplete?: () => void }) => t.onComplete && tweens.push(t.onComplete) }),
    time: part(room),
    anims: part(room),
    textures: { exists: () => true },
    registry: { set: (_key: string, value: unknown) => (panel.value = value) },
    events: { on: (_e: string, fn: () => void, ctx: object) => updates.add(fn.bind(ctx)), off: () => updates.clear() },
    capturePointer: (p: typeof pointer) => (pointer = p),
    keepInRoom: () => {},
    moveTheo: wait,
    moveLucy: wait,
    sayTheo: wait,
    sayLucy: wait,
    sayWhatsNext: wait,
  };
  return {
    scene: scene as unknown as GameScene,
    updates,
    panel,
    press: () => pointer?.down(),
    release: () => pointer?.up(),
    /** Lets every line, walk and jump under way finish, and what follows them start. */
    async settle() {
      for (const go of [...waiting.splice(0), ...tweens.splice(0)]) go();
      await new Promise((r) => setTimeout(r));
    },
    frame: () => {
      for (const u of [...updates]) (u as (t: number, d: number) => void)(0, 100);
    },
    /** What GameScene does on Menu: everything is gone, and lines and walks cut short resolve. */
    async close(game: { close(): void }) {
      room.closed = true;
      tweens.length = 0;
      scene.lucy = null;
      game.close();
      await this.settle();
      await this.settle();
    },
  };
}

type Room = ReturnType<typeof fakeRoom>;
const until = async (room: Room, done: () => boolean) => {
  for (let i = 0; i < 400 && !done(); i++) {
    room.frame();
    await room.settle();
  }
  expect(done()).toBe(true);
};
const phase = (c: object) => (c as { phase: string }).phase;

beforeEach(() => {
  const s = newGameState(7);
  addItem(s, 'stomp_rocket');
  for (let i = 0; i < 3; i++) addItem(s, 'basketball');
  store.set(s);
});

function left(room: Room, game: { active: boolean }): void {
  expect(game.active).toBe(false);
  expect(room.updates.size).toBe(0);
  expect(room.panel.value).toBeNull();
}

describe('leaving the stomp rocket by the Menu button', () => {
  it('leaves the rocket in the backpack if Theo had not reached the launcher', async () => {
    const room = fakeRoom();
    const rocket = new StompRocketController(room.scene);
    const played = rocket.launcherClicked();
    await room.close(rocket);
    await played;
    left(room, rocket);
    expect(hasItem(store.get(), 'stomp_rocket')).toBe(true);
    expect(getFlag(store.get(), FLAGS.stompRocketDone)).toBe(false);
  });

  it.each(['charge', 'flight', 'landed'])('closes quietly during %s', async (at) => {
    const room = fakeRoom();
    const rocket = new StompRocketController(room.scene);
    const played = rocket.launcherClicked();
    await until(room, () => phase(rocket) === 'charge');
    room.press();
    if (at !== 'charge') {
      for (let i = 0; i < 400 && phase(rocket) !== at; i++) {
        room.frame();
        if (phase(rocket) !== at) await room.settle();
      }
    }
    expect(phase(rocket)).toBe(at);
    await room.close(rocket);
    await played;
    left(room, rocket);
    // The rocket belongs to the launcher now, and a height already reached is kept.
    expect(getFlag(store.get(), FLAGS.stompRocketDone)).toBe(true);
    expect(store.get().records?.rocket !== undefined).toBe(at === 'landed');
  });
});

describe('leaving basketball by the Menu button', () => {
  it.each(['aim', 'charge', 'flight', 'between'])('closes quietly during %s', async (at) => {
    const room = fakeRoom();
    const hoops = new BasketballController(room.scene);
    const played = hoops.hoopClicked();
    await until(room, () => phase(hoops) === 'aim');
    if (at !== 'aim') room.press();
    if (at === 'flight' || at === 'between') room.release();
    for (let i = 0; i < 400 && phase(hoops) !== at; i++) room.frame();
    expect(phase(hoops)).toBe(at);
    await room.close(hoops);
    await played;
    left(room, hoops);
    expect(itemCount(store.get(), 'basketball')).toBe(3);
  });

  it('keeps a win that Theo is still talking about', async () => {
    const room = fakeRoom();
    const hoops = new BasketballController(room.scene);
    void hoops.hoopClicked();
    await until(room, () => phase(hoops) === 'aim');
    const inner = hoops as unknown as { game: { hoop: number }; phase: string; finishShot(o: string): Promise<void> };
    inner.game.hoop = 2;
    inner.phase = 'flight';
    const shot = inner.finishShot('made');
    await room.close(hoops);
    await shot;
    left(room, hoops);
    expect(getFlag(store.get(), FLAGS.basketballDone)).toBe(true);
    expect(itemCount(store.get(), 'basketball')).toBe(0);
  });
});
