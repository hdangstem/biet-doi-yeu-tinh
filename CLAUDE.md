# CLAUDE.md

"Biệt Đội Yêu Tinh Chỉ Đường": a coding game for preschoolers (4–6). Children hold ArUco command cards in a line in front of a webcam; a Santa sleigh on a grid (shown on a TV) runs the program. The spec lives in a Claude Doc (owner's artifact `YYbuQhYZ9aYm1W4FzySNnf`, Vietnamese); section numbers below (§) refer to it. See `HANDOFF.md` for status and next steps.

## Tech stack
- Static web app: plain HTML + CSS + vanilla JS (ES5-style IIFEs, no modules, no build step, no npm dependencies). Must run **offline from `file://` in Chrome/Edge**.
- Stage is a 1920×1080 base div; `fit()` in `js/app.js` widens (up to 21:9) or heightens (down to 4:3) it to the window's aspect ratio, then scales it to fill — no letterbox. Layout must use edge-anchored positions (left/right/top/bottom), not fixed 1080/1920 coordinates; read `STAGE.w/h` in JS. The board is built at base size and scaled by `fitBoard()`.
- Rendering: DOM + `<img>`/inline SVG with CSS transitions/WAAPI (no canvas game engine).
- Camera: `getUserMedia` + a **self-written ArUco detector** (`js/aruco.js`, ArUco original 5×5 dictionary = OpenCV `DICT_ARUCO_ORIGINAL`). No OpenCV.js / js-aruco.
- Audio: WebAudio synthesized SFX + original background music (`js/music.js`, no sound files), `speechSynthesis` only when a Vietnamese voice exists, microphone bell detection via `AnalyserNode`.
- Tooling: Node (tests, level bundling), Python 3 + Pillow (asset processing).

## Folder structure
```
index.html              app shell: screens intro / map / game / calib, Phòng Bà Noel panel
print-cards.html        A4 printable cards (15 cm marker front, big icon back)
css/style.css           all styles; palette tokens in :root (§4)
js/sim.js               translator + simulator + BFS solver — pure, no DOM (UMD: browser + Node)
js/levels-data.js       GENERATED from levels/*.json — never edit by hand
js/sprites.js           asset table: S.* and CARD_ICONS → <img src="assets/game/...">; inline SVG fallbacks
js/audio.js             Sfx (WebAudio, buses sfx/music/duck + master limiter) + Voice; sets Sfx.busyUntil while playing
js/music.js             Music: original procedural songs 'menu' / 'game' via Sfx.musicBus(); never sets busyUntil
js/aruco.js             ArUco detect/generate, CARD_IDS (UMD)
js/camera.js            CameraCtl: webcam loop ~10 fps, stable tracking, ROI, head side, calibration screen
js/bell.js              Bell: mic bell detector (generic + learned profile)
js/app.js               UI, board, animation, strip, keyboard, settings; window.__game for tests
levels/*.json           one file per level, format §7 (+ "sample" = one known solution, tests only)
assets/*.png            owner's raw AI-generated sample art — keep untouched
assets/generated/       SpriteCook AI outputs on flat magenta (#FF00C8) — sources for polar-bear, mrs-claus, arctic-fox
assets/game/            processed/created runtime assets (what the app loads)
tools/build-levels.js   bundle levels → js/levels-data.js
tools/levels-source.py  original generator of the 10 level JSONs (JSON files are now the source of truth)
tools/process-assets.py raw assets/*.png + assets/generated → assets/game/*.png (crop, round corners, 384 px, house-blue, sleigh crop, gift/star saturation cutout, star-empty recolor, magenta chroma key). Needs Pillow, numpy, scipy
tools/make-svg-assets.py draws the SVG assets in assets/game/ (goal, start, characters, icons, card icons)
tests/sim.test.js       node tests for the simulator
tests/aruco-test.html   synthetic detection tests (open in browser)
tests/bell-test.html    synthetic bell tests (click button, ~35 s)
tests/assets-sheet.html contact sheet of all runtime assets
.claude/launch.json     dev server "game": python -m http.server 8765
```

## Commands
- Run: open `index.html` in Chrome, or dev server `python -m http.server 8765`.
- After editing any `levels/*.json`: `node tools/build-levels.js`.
- Simulator tests: `node tests/sim.test.js` (must print "Tất cả test đạt").
- Assets: `python tools/process-assets.py` (raw → game), `python tools/make-svg-assets.py` (SVGs).

## Architectural rules
- **Simulator stays separate from camera/UI.** `js/sim.js` has no DOM access; camera and keyboard only produce an ordered list of card names (`'up'|'down'|'left'|'right'|'chimney'`, later `'repeat2'|'repeat3'|...`). Keep it runnable in Node and extend `tests/sim.test.js` for any rule change.
- **"Wrong" is decided only by the run result** (§2): crash into obstacle / leave grid (error card index) / out of cards before goal (no card wrong; dotted shortest path from stop point). Never compare against the sample solution. Chimney on a non-house tile = gift drops, card flashes yellow, run continues.
- Coordinates: `col` right, `row` down, (0,0) top-left; level JSON uses `[col,row]` pairs.
- Win = all `goals.deliver` houses delivered AND (`endAt` null OR sleigh ends on `endAt`), evaluated after the last step. Region 1 goal (`endAt`) is drawn as a child's house (`goalHouse`); start tile (`workshop` type) is drawn as the sleigh pad `start.svg`, not a house.
- Levels: built-ins load from `js/levels-data.js` (fetch is blocked on `file://`); teacher imports go to localStorage `bdyt.customLevels`.
- Camera row order: detections converted to the children's view (mirrored, `x' = 1 − x` unless "flip" setting); setting `head` = which side the tree/line head is from the children's view; strip on screen shows the same left–right order. Card appears after ~0.3 s continuous sight, disappears after ~0.5 s unseen; duplicates of one card are allowed (tracked by position).
- Music is off whenever bell listening is on (or while teaching the bell) so the mic never hears it; `updateMusic()` in app.js picks the song per screen.
- Motion: setting `motion` ('full'|'calm') + `prefers-reduced-motion` → `#stage.calm` disables idle animation, board shake and puffs; keep new idle animations listed in that CSS block.
- Camera has two styles (setting `camStyle`, key V): `'row'` = program is the visible row (`CameraCtl.onRow`); `'raise'` = each child owns one role card and every raise appends one command (`CameraCtl.onRaise` fires when a track turns visible; lower > HIDE_AFTER then raise = new command). Program lives in `G.raiseRow`; `inputRow()` in app.js returns the active program source. Backspace/⌫ and Delete edit keyboard and raise rows.
- **Touch-first** (target is a touch screen): every child action has an on-screen button besides its shortcut — card pad (`#pad`, keyboard mode only), Go (`#btn-go`), undo/clear (`#btn-undo`/`#btn-clear`), hint, reset, map. Teacher controls (⚙ `.gear-btn` → Phòng Bà Noel, mode indicator) require a ~0.9 s press-and-hold (`holdButton()`). `touch-action: none` on body (panel scrolls with `pan-y`), no context menu, hover effects only under `@media (hover: hover)`. Fullscreen: ⛶ button / panel; auto-enter on "Bắt đầu" (setting `autoFs`).
- Space and the bell call the same `goAction()`. While running, the row is locked (`G.lockedRow`); input changes are ignored until "thaw".
- Card ArUco IDs are fixed (`Aruco.CARD_IDS`: up 542, down 111, left 699, right 294, chimney 399; reserved repeat2 19, repeat3 113, bag 157, loopOpen 336, loopClose 646). Changing them invalidates printed cards.
- Privacy: camera frames and mic audio are processed in memory only — never store or send them.
- localStorage access always wrapped in try/catch; keys prefixed `bdyt.`.
- All child-facing UI is Vietnamese, icon-first, minimal text, no scores/leaderboards/timers (§3). No copyrighted characters.
- Assets: runtime code references only `assets/game/<name>`; names are fixed by `FILES` in `js/sprites.js`. Board tiles are full-cell square images with their own snow background; characters/icons are transparent. Sleigh image faces right and must fit inside one cell (`SLEIGH_W = 1` in `js/app.js`).
- Palette (§4): snow #F7FBFF, ice #8FD3F4, red #E63946, pine #2A9D8F, gold #FFC93C, navy #1D3557. Left card = red, right card = green.
- The owner sometimes edits files directly; re-read before editing and do not revert their changes.
