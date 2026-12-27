# The Lockwood Mac: notes for agents

Read this before changing anything. The game is still called Theo's Game in its code. `SPEC.md` is the design, written by
the CEO: the rooms, the items, the story and every mini-game. `README.md` is for people running it by hand.
`art/pixellab/` holds the art notes, one file per room. When you change how the game is built or what a rule below
says, change this file in the same pull request.

## Who it is for, and what follows from that

It is a game for young children, made by a family for its own child, and published at https://www.thelockwoodmac.com.

- **No network, no tracking, no accounts.** The game fetches only its own files. It has no analytics, ads, chat,
  sign-in or outside links but the author's name in the footer (`src/frame.ts`). Do not add any.
- **No photographs of real people.** The characters were drawn from family photographs that are kept out of this
  repository (`reference/`, ignored by git). Never commit one, ask for one, or send one to a generation service.
  This repository is public: anything you write in a branch, a commit or a pull request can be read by anyone.
- **Words a child reads.** Theo speaks in the first person, in short, kind sentences ("The back door is locked. Where
  did Mom put the key?"). Nothing scary, nothing sold, nothing that shames a wrong answer: a failed puzzle starts the
  level over with no penalty.
- **Hints, not dead ends.** After a while idle, glints show on the things still needed, then Theo says a hint in a
  speech bubble with voice blips (`HINT_GLINT_MS`, `HINT_SPEAK_MS`).

## How a change reaches players

Merging into `main` is not yet releasing. The Studio Office keeps two sites, both on Cloudflare: staging
(https://lockwood-mac.staging.lockwoodstudios.dev, for the studio's testers) and production
(https://thelockwoodmac.com, for everyone). A change climbs to them in this order:

1. A group pushes a branch and submits its commit as a build. The Build workflow (`.github/workflows/build.yml`) runs
   `npm test` and then the build, and the Office takes its `build` artifact, the contents of `dist/`.
2. QA plays that build. On a pass it goes to the Builds page and to staging, and the Office opens the pull request.
3. The CEO merges. The Office makes a build of `main`, which carries QA's pass when its files are the ones QA played,
   and staging takes it.
4. Production takes only a build of `main` that was live on staging, once the CEO approves it. So production can be
   behind `main`: look at what each site runs (`read_environments` in the studio's tools) before saying a fix is live.

No agent deploys, and the Office lists no Render service for the game. Play from the Builds page is in a sandbox with
**no storage and no network**. The game must still start and play there: every use of `localStorage` stays inside a
`try`, as in `src/state/SaveManager.ts` and `src/state/Settings.ts`, and assets load from relative paths (`base: './'`
in `vite.config.ts`).

## Run and check

```bash
npm ci
npm test           # vitest: puzzles, saves, the scene graph, hitboxes, paths
npm run build      # tsc --noEmit, then vite build into dist/
npm run dev        # http://localhost:5173
```

Node 22 or later. Run `npm test` and `npm run build` before you push; say in the pull request what you ran and what
you looked at in a browser.

## Where things are

| Path | What it is |
|---|---|
| `src/config.ts` | Screen size (640x480: a 640x400 scene over an 80-pixel HUD), 30 frames a second, timings, save keys |
| `src/data/rooms/<room>.ts` | One room each: background key, exits, hotspots (pickups, containers, decorations), ambient effects, where the children rest |
| `src/data/rooms/types.ts` | The room shapes, with what each field means; read it before editing a room |
| `src/data/rooms/index.ts`, `src/data/graph.ts` | The rooms by id, and the scene graph derived from their exits |
| `src/data/items.ts` | Every item that goes in the backpack |
| `src/puzzles/*.ts` | Each puzzle's rules as plain functions, no Phaser, each with a test in `tests/` |
| `src/puzzles/*Controller.ts`, `src/scenes/` | The Phaser side: drawing, input, animation |
| `src/state/` | `GameState` (inventory, flags, the seed), `SaveManager` (save, load, migrate), `Settings` |
| `src/systems/` | Walking and path-finding, hitboxes, conditions, hints, dialogue, and the sound and music |
| `src/placeholders/textures.ts` | Code-drawn stand-ins for any texture the manifest has no file for |
| `public/assets/manifest.json` | Every texture key the game uses, its file, size and a note on how it is drawn |
| `scripts/` | Python (Pillow) helpers for art: fitting a room render, overlaying hotspots, contact sheets of candidates. `scripts/audit/` plays and records every screen; `scripts/redraw/` lays old art beside new |

## Rules the code keeps

- **Variety comes from the save's seed.** Puzzle layouts and where seeded items lie are chosen with `Rng`
  (`src/systems/Rng.ts`) from `GameState.seed`, so a game varies between new games but a loaded save is the same game.
  `Math.random` is only for decoration that changes nothing in play (birds, motes, the robin's hops). A seeded item lists its places in `spots`, each with `where`, the words a hint says.
- **Hotspots do not overlap.** A hotspot's `parts` stay inside its `zone` and never reach into another's; a click takes
  the nearest footprint. `tests/graph.test.ts` checks every room.
- **The floor.** The floor line is at y = 280 and the children stand between y = 300 and y = 370. `walkTo` points sit in
  that band; furniture that reaches into it is walked around (`src/systems/Pathfind.ts`).
- **A save is never broken.** A save is JSON in `localStorage`, and a file the player can download and load on another
  computer. A change to its shape bumps `SAVE_VERSION` in `src/config.ts` and adds a step to `migrate` in
  `src/state/SaveManager.ts`, with a test in `tests/save.test.ts` that loads the old shape. Moving or removing an item
  needs the same care (see how the stomp rocket's move to the garage is handled there).
- **The graph matches the spec.** An exit added, removed or locked changes `SPEC.md`'s scene graph and the adjacency
  table in `tests/graph.test.ts` together.
- **The Menu button can close a room at any moment.** It stops `GameScene` in the middle of a walk, a line or a mini-game,
  and Phaser destroys the camera and the sprites before `teardown()` runs; an error there freezes the whole game. So a
  controller has two ways to end: `stop()` gives the room back to the player, `close()` only lets go. Wait on
  `moveTheo`, `moveLucy`, `sayTheo` and `sayLucy`, which end a sequence when the room closes; after any other `await`,
  check `stale()`. A mini-game with a scene of its own calls `dialogue.close()` on shutdown, never `clear()`, which lets
  the sequence carry on and starts the room on top of the menu. `scripts/audit/menu.mjs` presses Menu in every phase:
  run it after changing a mini-game.
- **Store first, then celebrate.** Anything after an awaited line, walk or animation may never run, so a win, a record or
  a find goes into the store as soon as the game's rules decide it, before anyone speaks about it. A step that has to
  wait (handing Lucy her breakfast) starts again when its room opens (`bringBreakfast`). `scripts/audit/menu-progress.mjs`
  presses Menu in those moments and checks that nothing was lost.
- **Sound is synthesised.** Effects (`src/systems/Sfx.ts`) and music (`src/systems/Music.ts`) are made from oscillators,
  with tunes written as data; there are no audio files to add.

## Art

Every picture is pixel art in one style: 1990s children's point-and-click games, bold black outlines, a warm saturated
palette and soft dithered shading. The global prompt and each room's notes are in `art/pixellab/`. Its README's table
of sizes is older than the art: the manifest's `_readme` and its `size` fields are what the game uses now (Theo is 64x96
a frame, Lucy 48x72, rooms 640x400, items 24x24).

- To add or replace a picture, put the PNG under `public/assets/` and give its key a `file` in `manifest.json`.
  `BootScene` loads what the manifest names and the placeholders draw the rest, so a scene can be built before its art.
- In the studio, new art comes from Style Direction through the Studio Office's `generate_asset` (PixelLab). To match
  what is here, give it a picture from `public/assets/` as the style picture, or repaint part of a room inside a mask.
  It arrives on a branch of its own, `assets/<work item>/<asset>`; a sprite in a style comes as several numbered
  candidates to choose from (`scripts/contact_sheet.py` lays them out).
- `scripts/pixellab.py` calls PixelLab with a key from `.env`. Agents have no such key and the sandbox cannot reach
  PixelLab: use `generate_asset`.
- After a room's background changes, re-measure its hotspots against it (`scripts/fit_room.py --overlay`,
  `scripts/room_overlay.py`) and update `zone` and `walkTo` in `src/data/rooms/<room>.ts`.
