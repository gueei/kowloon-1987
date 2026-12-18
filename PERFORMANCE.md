# Performance and verification

## Frame pacing

The three presets each averaged 60 fps across all five timed scenes on the Apple M5 test machine. The longest recorded animation frame interval was 16.8 ms. The 60 Hz test cannot tell us how much GPU headroom remains.

The table gives average fps and worst interval in milliseconds. Select a column heading for the corresponding JSON, including median, 95th and 99th percentiles, draw calls and triangle counts.

| Timed scene | [Balanced · 1440 × 900](benchmarks/perf-balanced.json) | [High · 1920 × 1080](benchmarks/perf-high.json) | [Low · 844 × 390](benchmarks/perf-low.json) |
| --- | ---: | ---: | ---: |
| Stall pan · 5 s | 60 / 16.8 | 60 / 16.8 | 60 / 16.8 |
| First stair transit · 3.68 s | 60 / 16.8 | 60 / 16.8 | 60 / 16.8 |
| Dental surgery pan · 5 s | 60 / 16.8 | 60 / 16.8 | 60 / 16.8 |
| Lantern ascent · 14.8 s | 60 / 16.8 | 60 / 16.8 | 60 / 16.8 |
| First flyover · 14.8 s | 60 / 16.8 | 60 / 16.8 | 60 / 16.8 |

[The benchmark](work/tests/benchmark.mjs) uses headless Chrome, WebGL 2 and ANGLE Metal. It opens a local development build offline, disables adaptive resolution, waits for startup and shader warm-up, and records browser animation frame timestamps. High used four multisample antialiasing samples. Each run starts with a fresh browser page. The script sets puzzle flags and moves the camera to the start of each section so runs are comparable. The timed route includes the first stair transition and the first appearance of the aircraft. Loading time is excluded.

The low preset uses touch emulation and a phone-sized viewport on the same desktop GPU. The 60 fps mid-range laptop and 30 fps phone targets still need measurement on those physical devices. These short runs do not measure sustained heat or battery use. For slower devices, enable adaptive resolution and try Low in the display menu.

## Gameplay

- **Standalone release.** Chrome and Playwright WebKit each opened the single HTML file offline, saved progress, reloaded, tried incorrect and correct lock settings and reached the roof with all 14 items. The runs exercised hints, settings and restart. Neither recorded a page error or external network request.
- **Movement and controls.** Separate runs completed the free-walk route and the touch wall-snap route. The return trip descended the shaft and stairs to the stall with progress intact. Additional checks covered simultaneous joystick and camera input, dragging the X-ray controls, fullscreen, reduced motion and blocked local storage. The renderer reported the same geometry, texture and program counts after 24 further lock inspections.
- **Inspection.** The [reachability run](benchmarks/reachable.json) succeeded on 81 of 81 targets across eight scene states in a portrait viewport. The recorded coordinates include whether crouching was needed.
- **Collision.** The [grid scan](benchmarks/collisions.json) checked 152,784 reachable samples at 5 cm spacing across six states with standing and crouched eye heights. No sampled path crossed the test boundary and no tested mesh crossed a reachable eye position. The scan excludes effects and instanced detail. Discrete sampling cannot rule out every clipping case between points or during animation.
- **Puzzle logic.** The [state tests](work/tests/puzzles.mjs) exercised 768 combinations of action order, with 47,616 save and reconstruction checks. These tests validate puzzle state independently of rendering or input.

See [the rebuild and test instructions](README.md) for commands and browser prerequisites.
