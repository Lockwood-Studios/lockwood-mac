# Redraws of December 2026 (W-0156)

The redraws the CEO picked (M-00778, answered in M-00779) from the art audit of main 6b58695. Sizes and frame counts are
the ones the game already used, apart from one new sheet, `theo_stomp`. Rebuild them from the originals on main, never from their own output:

```bash
git worktree add --detach ../before 6b58695
python scripts/redraw/children.py ../before/public/assets/characters <out>/characters
python scripts/redraw/things.py ../before/public/assets assets/sprites/obstacle-mud-as-0085.png <out>
python scripts/race_track.py                                                # race/bg_0 and loop_front
python scripts/redraw/compare.py <captures before> <captures after> <out>   # sheets, from scripts/audit captures
python scripts/redraw/reel.py <captures before> <captures after> <out.mp4>
```

| Picture | Made from |
|---|---|
| `theo_slide`, `lucy_slide` | Head and shirt of each child's own back view; hands, shoes and Lucy's body from the old slide frames; arms and legs drawn in code |
| `theo_back`, `lucy_back` | The old frames: one hair colour, brown limbs put back to skin, a pale shoe sole, arms up in the jump |
| `lucy` (walk) | The old frames: one hair colour, the far leg in skin |
| `theo_shoot` frame 1 | The old release frame, enlarged until head to feet matches frame 0 (the CEO's choice) |
| `theo` (four walk frames) | The old frames, clear lenses with an eye behind them |
| `theo_stomp` (new, 64x96, 2 frames) | Theo's front view: in the air with arms up and knees tucked, then landing on bent knees |
| `obstacle_leaf` | The three leaves of `ambient/leaf.png`, turned and tinted |
| `obstacle_mud` | PixelLab AS-0085 (prompt in its record), pressed flat and shaded again |
| `car_top`, `car_side`, `stomp_rocket`, `heart` | Drawn pixel by pixel in `things.py`, after `items/toy_car.png` and `backyard/rocket_flying.png` |
| `booster_icon`, `spoon`, `garage_key` | Drawn pixel by pixel in `things.py`; the booster after the one on the track |
| `memory/hammer`, `garage/lamp` | The old pictures: an outlined handle that reads against the box; one bulb, no loose scraps |
| `playground/bg_0` | The old picture without the still chain behind the swing |
| `playhouse/bg_0` | The old picture, its tea set tinted to the pink of the tea game |
| `memory/bg_0`, `race/bg_0` | Rows 376 to 387 mirrored into the 12 rows that were left white |
| `race/bg_0`, `race/loop_front` | `scripts/race_track.py`: one width all the way round, and a near edge copied from the picture itself, so no black ring appears when the car enters the loop |

Code that changes with them, all small:

- `src/scenes/SlideScene.ts`: `LUCY_D`, so Lucy sits a little further behind Theo.
- `src/puzzles/StompRocketController.ts`: Theo wears `theo_stomp` for the jump and for 420 ms after landing.
- `src/scenes/TeaScene.ts`: the "too much" and "too little" messages sit over the cup they are about.
- `src/systems/Cursor.ts`: the rocket pointer uses the same pixels as the rocket in the backpack.

Influences: every shape comes from the game's own pictures. The one generated piece is AS-0085 (PixelLab). No outside
picture, font or game was copied.

Theo's hair, back view: shadow (150,106,72), mid (172,135,95) and (207,172,123), light (247,226,182). Lucy's: (190,142,78),
(209,166,98), (228,196,126), (250,232,182).
