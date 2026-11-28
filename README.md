# MISS-ELS-UI

A HUD and control panel for [MISS-ELS](https://github.com/matsn0w/MISS-ELS) 3, built only on its public API (the `els` state bag and its exports). It shows the light stages, siren, high beams, horn and indicators of the vehicle you're in, and lets you switch them with the mouse. The look comes from swappable **themes**.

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

See [`config.lua`](config.lua): the name of the MISS-ELS resource, whether to show the HUD, its position and size, the panel key, whether passengers may use the panel, and the themes.

## Themes

A theme is a folder in `themes/`. Included are `default` (a HUD and control panel), `minimal` (a single line) and `honac` (a remote control panel like those in Dutch emergency vehicles). To add one, unpack it into `themes/` and restart the resource. Which theme is shown:

1. the player's own choice: `/elsui` lists the themes, `/elsui theme <name>` picks one, `/elsui theme reset` goes back (can be turned off with `Config.AllowPlayerThemes`)
2. the theme for the vehicle model: `Config.VehicleThemes = { police3 = 'minimal' }`
3. the server's theme: `Config.Theme`

Making your own theme is a web page with any framework, or none. See [docs/themes.md](docs/themes.md) for the protocol.

## Stage names and siren tones

Out of the box the UI knows which stages are on, but not their names or which siren tones a vehicle may use: the `els` state bag doesn't contain those. It then shows *Stage 1, Stage 2, …* and all four tones (MISS-ELS still refuses tones the VCF doesn't allow).

When MISS-ELS offers a `GetVehicleConfig(vehicle)` client export, the UI uses it automatically to show the stage names from the VCF, only the allowed tones, and whether the horn may be used. It also takes MISS-ELS' passenger setting from it, and shows the HUD in an ELS vehicle right away (without it, the HUD appears once the vehicle's lights are first used, because MISS-ELS creates the state then). The keys shown are always the ones each player actually bound.

## Development

The resource has these parts:

- `client/` and `server/`: Lua. `client/view.lua` and `shared/themes.lua` are pure (no FiveM natives) and unit tested; `client/main.lua` talks to MISS-ELS and the UI, `server/themes.lua` finds the installed themes.
- `html/`: the host page. It loads the selected theme in an iframe and relays messages (plain JavaScript, no build).
- `themes/`: the themes. `minimal` is plain HTML; `default` is built from `web/`.
- `web/`: the default theme, in Vue 3 + Tailwind CSS 4 (Vite, TypeScript). It builds into `themes/default/`.

```bash
# Lua tests (from the repository root)
lua5.4 tests/run.lua
```

```bash
cd web
npm ci
npm run dev        # the UI in a browser, with a demo vehicle
npm run build      # build the default theme into ../themes/default
npm run lint       # ESLint
npm run typecheck  # vue-tsc
npx playwright install chromium
npm test           # browser tests: the host page and both themes
```

To try a change in game, run `npm run build` and `restart MISS-ELS-UI`.

CI runs the Lua tests, lint, type check, build and browser tests on every push and pull request. Pushing a tag like `v0.1.0` publishes a release with a ready-to-use zip.
