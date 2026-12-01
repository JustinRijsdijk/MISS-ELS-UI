# MISS-ELS-UI

[![CI](https://github.com/JustinRijsdijk/MISS-ELS-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/JustinRijsdijk/MISS-ELS-UI/actions/workflows/ci.yml) [![Publish theme SDK](https://github.com/JustinRijsdijk/MISS-ELS-UI/actions/workflows/publish-sdk.yml/badge.svg)](https://github.com/JustinRijsdijk/MISS-ELS-UI/actions/workflows/publish-sdk.yml) [![npm](https://img.shields.io/npm/v/@justinrijsdijk/miss-els-ui-theme-sdk?label=theme%20SDK)](https://www.npmjs.com/package/@justinrijsdijk/miss-els-ui-theme-sdk) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/JustinRijsdijk/MISS-ELS-UI/blob/main/LICENSE)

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

## Documentation

The [documentation](docs/README.md) has the details:

- [Installation](docs/installation.md) and [configuration](docs/configuration.md)
- [Using the HUD and control panel](docs/using.md)
- [Themes](docs/themes.md) and the [theme SDK reference](docs/theme-sdk.md)
- [Troubleshooting](docs/troubleshooting.md)
- [How it works](docs/how-it-works.md) and [development](docs/development.md)

## Configuration

See [`config.lua`](config.lua) and [docs/configuration.md](docs/configuration.md): the name of the MISS-ELS resource, whether to show the HUD, its position and size, the panel key, whether passengers may use the panel, and the themes.

## Themes

The look comes from a theme. `default` and `minimal` are included; more themes can be installed as their own resource (`ensure my-theme`, found automatically) or as a folder in `themes/`. Which theme is shown:

1. the player's own choice: `/elsui` lists the themes, `/elsui theme <name>` picks one, `/elsui theme reset` goes back (can be turned off with `Config.AllowPlayerThemes`)
2. the theme for the vehicle model: `Config.VehicleThemes = { police3 = 'minimal' }`
3. the server's theme: `Config.Theme`

Making your own theme is a web page with any framework, or none. The [theme SDK](packages/theme-sdk) (`npm install @justinrijsdijk/miss-els-ui-theme-sdk`) does the talking to MISS-ELS-UI; see [docs/themes.md](docs/themes.md).

## Stage names and siren tones

Out of the box the UI knows which stages are on, but not their names or which siren tones a vehicle may use: the `els` state bag doesn't contain those. It then shows *Stage 1, Stage 2, …* and all four tones (MISS-ELS still refuses tones the VCF doesn't allow).

When MISS-ELS offers a `GetVehicleConfig(vehicle)` client export, the UI uses it automatically to show the stage names from the VCF, only the allowed tones, and whether the horn may be used. It also takes MISS-ELS' passenger setting from it, and shows the HUD in an ELS vehicle right away (without it, the HUD appears once the vehicle's lights are first used, because MISS-ELS creates the state then). The keys shown are always the ones each player actually bound.

## Development

The resource has these parts:

- `client/`, `server/` and `shared/`: Lua. `client/view.lua` and `shared/themes.lua` are pure (no FiveM natives) and unit tested; `client/main.lua` talks to MISS-ELS and the UI, `server/themes.lua` finds the installed themes (folders and theme resources).
- `html/`: the host page. It loads the selected theme in an iframe and relays messages (plain JavaScript, no build).
- `themes/`: the included themes. `minimal` is plain HTML; `default` is built from `web/`.
- `packages/theme-sdk/`: the theme SDK, published to npm (see [docs/publishing.md](docs/publishing.md)). The default theme uses it too.
- `web/`: the default theme, in Vue 3 + Tailwind CSS 4 (Vite, TypeScript). It builds into `themes/default/`.

The JavaScript parts are an npm workspace; run these from the repository root:

```bash
npm ci
npm run build      # the SDK, then the default theme into themes/default
npm run lint       # ESLint
npm run typecheck  # tsc and vue-tsc
npx playwright install chromium
npm test           # SDK tests, then browser tests (host page and themes)
```

```bash
npm run dev -w web        # the default theme in a browser, with a demo vehicle
lua5.4 tests/run.lua      # Lua tests
```

To try a change in game, run `npm run build` and `restart MISS-ELS-UI`.

CI runs all of this on every push and pull request. Pushing a tag like `v0.3.0` publishes a release with a ready-to-use zip and the single-file SDK.

## License

[MIT](LICENSE): you may use, change and share MISS-ELS-UI, including in your own themes and resources, as long as the license and copyright notice stay with it.

