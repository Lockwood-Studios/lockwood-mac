# Art captures

Plays the real game by mouse events in a headless Chromium and records it frame by frame at 640x480 and 30 frames a
second, for before and after comparisons of the art. It changes nothing in the game.

Time is stepped by hand (`H.step`), so a clip is exact however fast the machine is. `Date` follows the stepped time.

```bash
npm ci && (cd .. && npm i playwright-core)              # the client only; a Chromium must already be running
npx vite --host 127.0.0.1 --port 24000 --strictPort &   # the dev server: it exposes window.__theo, a build does not
export CDP=ws://...  AUDIT_OUT=/some/folder             # the browser's DevTools address, and where captures go
node scripts/audit/play.mjs                             # New Game to The End by clicks; writes cp.json, room stills
for g in A B C D E F; do node scripts/audit/rec.mjs $g & done; wait   # clips' frames and sprite positions
for g in G H I J K L; do node scripts/audit/rec.mjs $g & done; wait
node scripts/audit/menu.mjs                              # Menu, then Resume, in every phase of every mini-game
node scripts/audit/menu-progress.mjs                    # Menu just after a win or a find, then Resume: is it kept?
node scripts/audit/menu-live.mjs                         # the same mid-rocket and mid-basketball, in real time on dist/
node scripts/audit/menu-line-live.mjs                    # Menu in the line after a won memory game, in real time
node scripts/audit/menu-fuzz.mjs 1                       # Menu at random moments; the number is the seed, 45 s each
node scripts/audit/phone.mjs                            # the Mac shell, off, on, and at phone sizes
python scripts/audit/sheets.py [C28 ...]                # labelled sheets (needs Pillow and numpy)
```

To record a build instead of the dev server, make one that keeps `window.__theo` and serve it (`serve-build.mjs`); it
differs from the shipped build by that one line. Two of them, old and new, make a before and after. When several run at once, `RIG_PORT` and `MENU_PORT` move the ports
that `play.mjs` and `menu.mjs` listen on, and `menu.mjs` takes case names, so its cases can be split between processes:

```bash
NODE_ENV=development npx vite build --mode development --outDir ../capture-build
node scripts/audit/serve-build.mjs ../capture-build 24000
```

`rec.mjs` names every clip (`A..`) and `sheets.py` every sheet (`C..`). The title clips (A02, A03) and the first menu
stills are made by hand in the console with `H.start(id)`, `H.run(seconds)`, `H.stop()` and `H.still(id)`.
Join a clip with `ffmpeg -framerate 30 -pattern_type glob -i 'frames/<clip>/*.png' ... <clip>.mp4`.

`menu-live.mjs` is the one check here for the shipped files: serve `dist/` (`serve-build.mjs dist <port>`) and look at its
pictures in `live/`. `cp.json` still comes from `play.mjs` on a dev server or capture build.
