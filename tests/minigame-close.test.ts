import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scenes: { Events: { UPDATE: 'update' } } } }));

import { BasketballController } from '../src/puzzles/BasketballController';
import { StompRocketController } from '../src/puzzles/StompRocketController';
import type { GameScene } from '../src/scenes/GameScene';
import { addItem, FLAGS, getFlag, itemCount, newGameState } from '../src/state/GameState';
import { store } from '../src/state/Store';
import { PANEL_KEY } from '../src/ui/MinigamePanel';

/**
 * A room as Phaser leaves it by the time the scene's own SHUTDOWN listener runs: no camera, and
 * sprites that can no longer play or draw. Anything not listed here throws when it is used.
 */
function closedScene() {
  const listeners = new Set<unknown>();
  const panel = new Map<string, unknown>();
  const scene = {
    cameras: { main: undefined },
    events: { on: (_e: string, fn: unknown) => listeners.add(fn), off: (_e: string, fn: unknown) => listeners.delete(fn) },
    registry: { set: (k: string, v: unknown) => panel.set(k, v) },
  };
  return { scene: scene as unknown as GameScene, listeners, panel };
}

/** Puts a controller partway through its game, as the Menu button finds it. */
function midGame(controller: object, listeners: Set<unknown>, panel: Map<string, unknown>, phase: string): void {
  const c = controller as { phase: string; update: unknown };
  c.phase = phase;
  listeners.add(c.update);
  panel.set(PANEL_KEY, { title: 'Pump it up!' });
}

describe('the Menu button closing the room in the middle of a mini-game', () => {
  beforeEach(() => store.set(newGameState(1)));

  it.each(['stomp', 'charge', 'flight', 'landed'])('lets go of the rocket game: %s', (phase) => {
    const { scene, listeners, panel } = closedScene();
    const rocket = new StompRocketController(scene);
    midGame(rocket, listeners, panel, phase);
    expect(() => rocket.close()).not.toThrow();
    expect(rocket.active).toBe(false);
    expect(listeners.size).toBe(0);
    expect(panel.get(PANEL_KEY)).toBeNull();
  });

  it.each(['aim', 'charge', 'flight', 'between'])('lets go of the basketball game: %s', (phase) => {
    const { scene, listeners, panel } = closedScene();
    const hoops = new BasketballController(scene);
    midGame(hoops, listeners, panel, phase);
    expect(() => hoops.close()).not.toThrow();
    expect(hoops.active).toBe(false);
    expect(listeners.size).toBe(0);
    expect(panel.get(PANEL_KEY)).toBeNull();
  });
});

/** Closing the room ends a sequence at its next line, so whatever was earned has to be stored by then. */
describe('a result is stored before anyone talks about it', () => {
  const quiet: unknown = new Proxy(() => {}, { get: () => quiet, apply: () => quiet });
  const talking = (onLine: () => void) =>
    ({ cameras: quiet, tweens: quiet, lucy: null, registry: { set: () => {} }, sayTheo: () => (onLine(), new Promise(() => {})) }) as unknown as GameScene;

  it('basketball: the last hoop', () => {
    const s = newGameState(1);
    for (let i = 0; i < 3; i++) addItem(s, 'basketball');
    store.set(s);
    let spoken = false;
    const hoops = new BasketballController(
      talking(() => {
        spoken = true;
        expect(getFlag(store.get(), FLAGS.basketballDone)).toBe(true);
        expect(itemCount(store.get(), 'basketball')).toBe(0);
        expect(store.get().records.basketball).toBe(5);
      }),
    ) as unknown as { game: object; phase: string; finishShot(outcome: string): Promise<void> };
    hoops.game = { hoop: 2, tries: 0, shots: 4, stands: [] };
    hoops.phase = 'flight';
    void hoops.finishShot('made');
    expect(spoken).toBe(true);
  });

  it('rocket: the height', () => {
    store.set(newGameState(1));
    let spoken = false;
    const rocket = new StompRocketController(
      talking(() => {
        spoken = true;
        expect(store.get().records.rocket).toBe(90);
      }),
    ) as unknown as { height: number; land(): Promise<void> };
    rocket.height = 90;
    void rocket.land();
    expect(spoken).toBe(true);
  });
});
