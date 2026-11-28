# MISS-ELS-UI

A HUD and control panel for [MISS-ELS](https://github.com/matsn0w/MISS-ELS) 3, built only on its public API (the `els` state bag and its exports). It shows the light stages, siren, high beams, horn and indicators of the vehicle you're in, and lets you switch them with the mouse.

- **HUD**: always visible in an ELS vehicle. It shows each stage with its name and the key it's bound to, the active siren tone, flashing high beams, the horn and the indicators.
- **Control panel**: opens with its own key. Click a stage to toggle it, choose a siren tone, toggle flashing high beams or hold the horn.

Every change goes through MISS-ELS' `RequestVehicleState`, so the same rules apply as for its own keys: only the driver (or an allowed passenger) can change the lights, and the VCF decides which siren tones are available.

## Requirements

- MISS-ELS 3 (OneSync, like MISS-ELS itself)

## Installation

1. Download `MISS-ELS-UI.zip` from the [latest release](https://github.com/JustinRijsdijk/MISS-ELS-UI/releases/latest) and unpack it into your `resources` folder.
2. Add it to your `server.cfg`, after MISS-ELS:

   ```cfg
   ensure MISS-ELS
   ensure MISS-ELS-UI
   ```

3. In game, bind a key to **Open the ELS control panel** under *Settings → Key Bindings → FiveM*. There is no default key, so it doesn't clash with other resources (you can set one in `config.lua`).

## Configuration

See [`config.lua`](config.lua): the name of the MISS-ELS resource, whether to show the HUD, its position and size, the panel key, and whether passengers may use the panel.

## Stage names and siren tones

Out of the box the UI knows which stages are on, but not their names or which siren tones a vehicle may use: the `els` state bag doesn't contain those. It then shows *Stage 1, Stage 2, …* and all four tones (MISS-ELS still refuses tones the VCF doesn't allow).

When MISS-ELS offers a `GetVehicleConfig(vehicle)` client export, the UI uses it automatically to show the stage names from the VCF, only the allowed tones, and whether the horn may be used. It also takes MISS-ELS' passenger setting from it, and shows the HUD in an ELS vehicle right away (without it, the HUD appears once the vehicle's lights are first used, because MISS-ELS creates the state then). The keys shown are always the ones each player actually bound.

## Development

The resource has two parts:

- `client/`: Lua. `view.lua` is pure (no FiveM natives) and unit tested; `main.lua` talks to MISS-ELS and the UI.
- `web/`: the UI, in Vue 3 + Tailwind CSS 4 (Vite, TypeScript). It builds into `html/`, which `fxmanifest.lua` loads.

```bash
# Lua tests (from the repository root)
lua5.4 tests/run.lua
```

```bash
cd web
npm ci
npm run dev        # the UI in a browser, with a demo vehicle
npm run build      # build into ../html for FiveM
npm run lint       # ESLint
npm run typecheck  # vue-tsc
npx playwright install chromium
npm test           # browser tests against the build
```

To try a change in game, run `npm run build` and `restart MISS-ELS-UI`.

CI runs the Lua tests, lint, type check, build and browser tests on every push and pull request. Pushing a tag like `v0.1.0` publishes a release with a ready-to-use zip.
