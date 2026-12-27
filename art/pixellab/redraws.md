# Redraws of December 2026 (W-0156, samples)

Samples for the art audit of main 6b58695. Sizes and frame counts are the ones the game already used. Rebuild them
from the originals on main, never from their own output:

```bash
git worktree add --detach ../before 6b58695
python scripts/redraw/children.py ../before/public/assets/characters <out>/characters
python scripts/redraw/things.py ../before/public/assets assets/sprites/obstacle-mud-as-0085.png <out>
python scripts/redraw/compare.py <captures before> <captures after> <out>   # sheets, from scripts/audit captures
python scripts/redraw/reel.py <captures before> <captures after> <out.mp4>
```

| Picture | Made from |
|---|---|
| `theo_slide`, `lucy_slide` | Head and shirt of each child's own back view; hands, shoes and Lucy's body from the old slide frames; arms and legs drawn in code |
| `theo_back`, `lucy_back` | The old frames: one hair colour, brown limbs put back to skin, a pale shoe sole, arms up in the jump |
| `lucy` (walk) | The old frames: one hair colour, the far leg in skin |
| `theo_shoot` frame 1 | Frame 0 without the ball, a new arm, the old open hand |
| `obstacle_leaf` | The three leaves of `ambient/leaf.png`, turned and tinted |
| `obstacle_mud` | PixelLab AS-0085 (prompt in its record), pressed flat and shaded again |
| `car_top`, `car_side`, `stomp_rocket`, `heart` | Drawn pixel by pixel in `things.py`, after `items/toy_car.png` and `backyard/rocket_flying.png` |
| `race/bg_0`, `memory/bg_0` | Rows 376 to 387 mirrored into the 12 rows that were left white |

One line of code changes with them: `LUCY_D` in `src/scenes/SlideScene.ts`, so Lucy sits a little further behind Theo.
Theo's hair, back view: shadow (150,106,72), mid (172,135,95) and (207,172,123), light (247,226,182). Lucy's: (190,142,78),
(209,166,98), (228,196,126), (250,232,182).
