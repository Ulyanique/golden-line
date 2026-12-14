# Architecture audit and refactor plan

Date: 2026-12-07. Scope: source tree, build scripts, package manifest, tests and current repository layout. This is a static/code-level audit; real-GPU visual/performance checks were not run as part of this pass.

## Current architecture

- This is already a modern browser stack: native ES modules, Vite, pnpm, Three.js `0.187.0` via its WebGPU renderer, and a Vite single-file production build.
- The 27.6k-line JavaScript source tree is split into domain folders (`world`, `train`, `vegetation`, `structures`, `water`, `effects`, `audio`, `camera`, `render`, `ui`). Do not replace the renderer/framework wholesale: much of the product is specialized WebGPU/TSL and procedural geometry code, and a framework migration would add risk without fixing the actual boundaries.
- The largest maintenance hotspots are `train/materials.js` (789 after extracting train halo, saloon reflection, exterior reflection, saloon lamp-pool, indirect-light, window-sun, and clear-glass material models), `effects/plume.js` (888 after extracting billow sampling, spine evaluation, locomotive pose transforms, tunnel-span caching, and directional opacity-shadow passes), `train/saloon.js` (854 after extracting ceiling profile interpolation/sampling, atlas-mapped panels, wall-panel layout, bake-layout data, shadow-proxy geometry, and rounded upholstery geometry), `structures/tunnel.js` (17 after extracting portal assembly, tunnel lining, portal vegetation orchestration and builders, turf meshing, portal scrub, portal ivy, breakout and talus rock scatter, mouth stonework, facade wall strips, portal writer/material context, stone/rock helpers, portal arch profile sampling, reveal panels, wing-wall terrain profiles and mesh generation, batter relief courses/buttresses, ashlar emission, voussoirs, hood mould geometry, jamb/pilaster construction, and cornice/parapet generation), and `structures/lineside.js` (606 after extracting reusable prefab geometry and telegraph wire mesh setup). These deserve decomposition by responsibility, not arbitrary line splitting.
- `src/main.js` is now 131 lines after extracting frame orchestration, frame monitoring, ride/camera state, performance aggregation, shot composition, world-module startup, render warm-up, viewport lifecycle, renderer/world bootstrap, first-frame startup, camera preset data, the public ride API, UI wiring, capture/debug-tool registration, and failure presentation.
- The production artifact `index.html` is generated from `src/index.html` and has a custom publishing step. Source changes should target `src/`; the root file is a build output, not a maintainable source file.
- URL parsing used to be coupled directly to the entry point. This pass extracts it into `src/core/app-config.js`, validates values once at startup, and adds focused tests.

## Findings and risks

1. **Testing coverage is much smaller than the runtime.** There are now one hundred and fifty-two Node tests covering URL/time configuration, camera presets, ride-controller state/events, UI wiring/disposal, renderer/world bootstrap and cleanup, viewport lifecycle, world-system assembly and streaming subscriptions/dispatch failures, tunnel terrain/batter geometry, wing-wall terrain profiles and incremental wing-wall geometry generation, incremental batter relief courses/buttresses, seeded breakout and portal talus rock scatter, mouth stonework, portal facade strip tiling, portal writer/material context and coping height, portal assembly integration, and vegetation build/emission ordering, portal ashlar geometry, voussoir and hood mould generation, paired jamb/pilaster construction and cornice/parapet geometry, lining generator, portal skyline interpolation, arch profiles and reveal panel generation, terrain-conforming turf meshing, deterministic scrub generation, seeded ivy geometry, deterministic stone/rock geometry, deterministic plume billow sampling, spine evaluation and locomotive pose transforms, saloon ceiling geometry, lineside prefab geometry, chunk-worker message handling/transferables, worker-backed streamer teardown, queued-job cancellation and worker failure, world-module initialization/teardown, frame simulation, frame monitoring and GPU timing failure handling, shot composition, first-frame startup/cancellation, failure presentation, capture/debug-tool registration, the public ride API, audio lifecycle/worker fallback, disposal behavior including reporter failures, and performance aggregation, but no automated browser-level checks in the regular test command. Live WebGPU rendering, worker execution in a browser, input, and HUD remain unverified by browser tests.
2. **No CI workflow was found.** Build/test regressions can reach the branch without an automated check.
3. **The application lifecycle is not explicit.** `boot()` creates the renderer, worker-backed streamer, global event listeners, audio, HUD, and animation loop, but there is no single app-level `dispose()` boundary. This makes restart, hot reload, and isolated integration tests harder.
4. **The entry point is a high-coupling integration hotspot.** It directly imports every domain factory and shares a wide context object, making module contracts implicit and allowing broad dependencies to grow unnoticed.
5. **Several procedural files exceed 800–1,200 lines.** Large files increase the cost of review and make behavior-specific regression tests difficult. Split around independent state/behavior and add tests before moving code.
6. **The final visual pipeline is specialized and hardware-dependent.** `pnpm build` and Node tests validate syntax/build and pure logic, not actual WebGPU pipelines or visual quality. `tools/world-check.mjs` and `tools/perf.mjs` require a real GPU-capable Chromium environment.
7. **Single-file publishing is a real product constraint.** The application intentionally supports a standalone `index.html`/classic worker arrangement. A new stack must preserve that output unless the deployment/product requirement changes.

## Refactor strategy (incremental, behavior-preserving)

### Phase 1 — boundaries and guardrails (started)
- Centralize URL parsing/defaults/validation in a pure config module.
- Grow fast Node tests for config, deterministic RNG/world layout, time-of-day, and math.
- Add CI for install, tests, and production build.
- Define the expected app lifecycle and ownership/disposal contract before splitting runtime code.

### Phase 2 — application composition (in progress)
- Extract per-frame simulation/render orchestration to `src/app/ride-loop.js`, camera composition/streaming coordination to `src/app/shot-composer.js`, frame-statistics calculations to `src/app/performance.js`, ordered world-system startup/streaming hooks to `src/app/create-world-modules.js`, shader warm-up/readiness to `src/app/render-bootstrap.js`, debug/control API construction to `src/app/ride-api.js`, UI composition to `src/app/create-ride-ui.js`, and animation-loop timing/sample retention to `src/app/frame-runner.js`, viewport/canvas resize ownership to `src/app/create-viewport.js`, rendering/world subsystem assembly to `src/app/create-ride-world.js`, camera/train state ownership to `src/app/create-ride-controller.js`, capture/debug tool registration to `src/app/install-ride-tools.js`, renderer/world assembly with failure cleanup to `src/app/create-ride-bootstrap.js`, first-frame sequencing to `src/app/start-ride.js`, and failure presentation to `src/app/show-ride-failure.js`. The bootstrap now exposes an idempotent LIFO cleanup stack and UI adapters unregister their listeners on disposal. Move composed camera data to `src/camera/presets.js`; cover these boundaries with mock-driven Node tests.
- Remaining: extract boot and dependency construction to `app/create-app.js`.
- Move frame-time simulation and exposure adaptation to a runtime/controller module with explicit inputs/outputs.
- Keep `main.js` as a small browser entry point that parses config, mounts the app, and reports failure.
- Replace the broad mutable context with named capability bundles (`render`, `world`, `train`, `time`, `events`) where practical; avoid a risky all-at-once dependency injection rewrite.

### Phase 3 — domain decomposition
- Split the largest files only after identifying cohesive responsibilities, e.g. tunnel geometry/material/portal dressing, steam simulation/atlas/material, and train material definitions/texture baking.
- Preserve public factories and visual output while extracting pure math/data functions first.
- Add deterministic tests for those functions before moving GPU-specific code.

### Phase 4 — runtime quality and modern tooling
- Add lint/format/type-check policy only after choosing a low-friction migration path. The current code is plain JavaScript; a wholesale TypeScript conversion would add noise and would not itself improve runtime correctness.
- Add browser smoke tests that assert WebGPU startup where available, worker success, no uncaught page errors, camera controls, and clean shutdown. Keep them separate from baseline Node tests because they need Chromium/GPU.
- Add image/performance baselines for representative camera shots and dusk; update them intentionally rather than treating screenshot diffs as unquestioned truth.

## Validation from this pass

- `corepack pnpm test` — passed.
- `corepack pnpm build` — passed; single-file publishing completed.
- A real WebGPU visual/performance run was not performed. `pnpm check`/`pnpm perf` remain hardware-dependent and should be run in the target GPU environment.
