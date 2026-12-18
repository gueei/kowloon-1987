# After Closing · Kowloon 1987

An original first-person escape game set on a fictional stair in Kowloon Walled City on 7 October 1987. The route connects a ground-floor noodle stall, a dental surgery, an incense room, a service shaft and a rooftop.

[Download the game and guide](https://github.com/gueei/kowloon-1987/releases/latest/download/Kowloon-1987-playable.zip) · [Preview and releases](https://github.com/gueei/kowloon-1987/releases/latest) · [Performance and testing](PERFORMANCE.md)

![The noodle stall in the game, with a four-colour neon sign above the steel counter](work/art/gallery-counter.jpg)

## Play

Extract the playable ZIP and keep the two HTML files together so the field guide can open the game. The 51-second preview shows the ending.

Open `Kowloon 1987.html` in a current browser with WebGL 2 and hardware acceleration. The game file contains the program, geometry generators, textures, type, lighting data, sound synthesis and notices. It needs no server or network. The HTML can also be served unchanged as a static file for a phone. Some mobile file previews block JavaScript or WebGL.

Walk with WASD, drag to look and click a prop to approach it. C toggles crouch. I opens your inventory, V switches to wall-snap and H gives a hint. P opens the display and sound controls. On touchscreens, use the thumbstick, swipe to look and tap an object. The display menu includes reduced flicker and head bob, as well as full screen on browsers that support it. The accompanying field guide contains hints and optional solutions.

Progress is stored in the browser where permitted. Private browsing, changing the file path or clearing site data may hide or remove a save. To start over, press **P**, scroll to **Restart game** and confirm. To keep your progress after the ending, choose **Keep exploring** and take the rope back down through the clinic to the stair. The storage keys are `kwc-1987-v1` and `kwc-1987-pref`.

## Rebuild

This repository includes all runtime assets. The following commands rebuild both HTML files. Use a current Node.js release with npm. Run these commands from the repository root.

```sh
cd work
npm ci
npm run build
node guide.mjs
```

The result is in the sibling `outputs` folder. Dependency installation needs access to npm unless the packages are cached. The production file has no development interface. The guide uses three bundled in-engine photographs. To make a new set, run `npm run gallery -- counter chair approach` before `node guide.mjs`.

## Running checks

Run these inside `work`. The test scripts use a local Chrome installation through Playwright Core. Set `CHROME_BIN` to the path of a Chrome executable if needed. The split development build uses a temporary browser profile with access to its neighbouring local asset files. The release test uses ordinary local-file permissions with networking disabled. Screenshots and benchmark reports go to `work/art`.

| Command | What it covers |
| --- | --- |
| `npm run test:offline` | Builds and opens the single file, checks a drawer, saves and reloads, checks menu controls and restarts |
| `node tests/offline.mjs full` | Plays the release from a fresh profile to the end through visible controls and checks for external network requests |
| `npm test` | Checks alternate puzzle orders, builds the development version and tests the free-walk solution and return trip |
| `npm run test:touch` | Completes the route using simulated touch input and wall-snap controls |
| `npm run test:perf` | Measures frame intervals during pans, first stair transit, ascent and first flyover at 1440 × 900 |
| `node tests/benchmark.mjs high` | Tests at 1920 × 1080 after a development build |
| `node tests/benchmark.mjs low` | Tests at 844 × 390 with touch emulation on the host GPU |
| `node tests/qa-agent.mjs reach phone` | Probes access to inspection targets from a portrait viewport after a development build |
| `node tests/qa-agent.mjs locks phone` | Exercises incorrect and correct lock inputs |
| `node tests/puzzles.mjs` | Tries 768 alternate puzzle orders with a save-state reconstruction after every action |
| `node tests/collisions.mjs` | Samples six puzzle states at both eye heights and compares traversable cells to the room geometry |
| `node tests/portals.mjs` | Checks visibility through connected rooms, wall-snap and the hidden interface |
| `node tests/interactions.mjs` | Tests multi-touch, display options, repeated inspections and disabled local storage |
| `node tests/guide.mjs` | Opens the guide at three viewport widths and tests the expandable solution sections |

The benchmark samples `requestAnimationFrame` intervals. Its timed sections run with adaptive resolution disabled. Results depend on the host GPU, display refresh, browser, thermal limits and competing processes. Phone emulation exercises the input layout on desktop hardware.

For an additional offline test in Playwright WebKit, install its browser binary and select that engine. The commands below use a POSIX shell.

```sh
npx playwright-core install webkit
GAME_ENGINE=webkit node tests/offline.mjs full
```

## In-engine preview

The preview is a 50.6-second edited camera tour through the models. It shows the roof sequence and some puzzle mechanisms. To render it again, install FFmpeg with libx264 and run the following in `work`.

```sh
node build.mjs --dev --slice --light
node tests/preview.mjs all
```

The camera positions, animation curves and sound events are in `tests/preview.mjs`. The script samples the same scene, procedural aircraft and moving assemblies used in the game. It runs the game’s synthesiser in a stereo OfflineAudioContext and uses FFmpeg to mux a 1920 × 1080, 30 fps MP4. The alternate `board` argument saves a pair of reference frames from each shot. FFmpeg is only used during video export.

## Source map

- `src/main.js`, `game.html`, `game.css` and `icons.js` manage controls, inspection, saves, preferences and touch input.
- `src/bootstrap.js`, `story.js` and `hints.js` define the initial state, interaction rules and progressive help. See [the puzzle map](PUZZLES.md) for dependencies and answers.
- `src/assemble.js` and `world.js` create the scene graph. `architecture.js`, `stall.js`, `clinic.js`, `clinic-art.js`, `ascent.js`, `sky.js` and `roof.js` generate the spaces, signage, moving props and aircraft.
- `src/player.js` and `collision.js` handle walking, posture, approach paths, wall-snap and the climb. Units are metres. The Y axis points up. The stall’s centre is the origin, the clinic floor is at 2.7 m and the roof is at 31.5 m.
- `src/inspector.js` displays inspectable models and constructs interactive versions of the locks. `audio.js` synthesises the room and aircraft soundscape with Web Audio.
- `src/surface.js`, `render.js`, `grade.js` and `effects.js` implement materials, baked lighting, shadow maps, room visibility, reflections and atmospheric effects. `src/lighting.js` and `src/bake.js` are development entry points.
- The [benchmark notes](PERFORMANCE.md) explain the test conditions, measurements and limitations. The [research folder](research/) contains sources and design decisions. The [third-party folder](third-party/) contains runtime notices.

## Optional asset regeneration

No Python or C++ toolchain is needed for a normal build. When editing art, use a Python environment with Pillow, NumPy, SciPy, fontTools and Brotli for procedural maps and font subsets. The light bake additionally uses Chrome and a C++17 compiler. Run from `work`.

```sh
python3 art/materials.py
python3 art/subset.py
node build.mjs --dev --slice --bake
node tests/export.mjs
sh art/bake.sh
npm run build
```

Changing proportions, blocking walls or moving lighting may require changing the bake in `art/bake.cpp` before regeneration. Regenerate font subsets when introducing new characters.

## Scope and rendering choices

The rooms are a historical interpretation. The shops, signs, proprietors, locks, route and aircraft livery are fictional. The puzzle sequence was inferred from the specified props and rooftop code because no external state diagram was supplied.

Three.js renders the world as geometry, with generated lettering, decals and surface textures. Glass uses screen-space transmission. Thin paper uses a backlighting approximation. Reflections use updated planar views on tiles and steel plus local environment probes. The lowest preset reduces resolution, reflection frequency and shadow work. Collision uses geometric proxies for surfaces and moving assemblies. Small surface details share their parent’s collision shape. The roof parapet bounds the walkable roof. The surrounding city is scenery.

Sound is synthesised, including the television heard through the wall. English UI text, traditional Chinese text, period-inspired typefaces and original illustrations are used throughout. The research notes identify references and distinguish imaginative additions.
