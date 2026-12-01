# @justinrijsdijk/miss-els-ui-theme-sdk

[![npm](https://img.shields.io/npm/v/@justinrijsdijk/miss-els-ui-theme-sdk)](https://www.npmjs.com/package/@justinrijsdijk/miss-els-ui-theme-sdk) [![Publish theme SDK](https://github.com/JustinRijsdijk/MISS-ELS-UI/actions/workflows/publish-sdk.yml/badge.svg)](https://github.com/JustinRijsdijk/MISS-ELS-UI/actions/workflows/publish-sdk.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/JustinRijsdijk/MISS-ELS-UI/blob/main/LICENSE)

Make themes for [MISS-ELS-UI](https://github.com/JustinRijsdijk/MISS-ELS-UI), the HUD and control panel for [MISS-ELS](https://github.com/matsn0w/MISS-ELS). The SDK talks to MISS-ELS-UI for your theme: it keeps the vehicle's state up to date and has a function for every action. It works with any framework (Vue, React, Svelte, …) or none, and has TypeScript types.

```bash
npm install @justinrijsdijk/miss-els-ui-theme-sdk
```

```ts
import { connect, findStage } from "@justinrijsdijk/miss-els-ui-theme-sdk";

const els = connect(); // tells MISS-ELS-UI the theme is loaded

els.subscribe((state) => {
  if (!state.vehicle) return hide(); // not in an ELS vehicle

  for (const stage of state.vehicle.stages) {
    showStage(stage.number, stage.name, stage.key, stage.on);
  }
  showSiren(state.vehicle.siren); // 0 = off, 1-4
});

stageButton.onclick = () => els.toggleStage(1);
```

## API

`connect(options?)` returns a client:

| | |
| --- | --- |
| `state` | The current state: `vehicle` (null outside an ELS vehicle), `canControl`, `panelOpen`, `indicators`, `settings` |
| `subscribe(listener)` | Calls `listener(state)` now and after every change; returns a function to stop |
| `toggleStage(number)` | Switch a light stage on or off |
| `setSiren(tone)` | Siren tone 1-4, or 0 for off |
| `toggleHighBeam()` | Flashing high beams on or off |
| `horn(down)` | `true` while the horn button is held, `false` on release |
| `closePanel()` | Close the control panel, e.g. on Escape |
| `ready()` | Tell MISS-ELS-UI the theme is loaded (`connect()` does this unless `{ autoReady: false }`) |
| `receive(message)` | Apply a message as if it came from MISS-ELS-UI: test data while developing |
| `disconnect()` | Stop listening |

Every action goes through MISS-ELS, with the same rules as its keys, so a theme can't do anything a player couldn't already do.

Helpers: `findStage(vehicle, numberOrName)` finds a stage by number, or by name (a case-insensitive regular expression), and `toList(value)` turns Lua's `{}` into a list.

For every type and option, see the [theme SDK reference](https://github.com/JustinRijsdijk/MISS-ELS-UI/blob/main/docs/theme-sdk.md).

## Without a build step

Each [MISS-ELS-UI release](https://github.com/JustinRijsdijk/MISS-ELS-UI/releases) has the SDK as one file, `miss-els-ui-theme-sdk.js`:

```html
<script src="miss-els-ui-theme-sdk.js"></script>
<script>
  const els = MissElsUi.connect();
  els.subscribe((state) => console.log(state));
</script>
```

For types and editor help in a theme like this, add `// @ts-check` and a reference to the global types at the top of your script:

```js
/// <reference types="@justinrijsdijk/miss-els-ui-theme-sdk/global" />
// @ts-check
const els = MissElsUi.connect();
```

The same file is in the npm package, at `node_modules/@justinrijsdijk/miss-els-ui-theme-sdk/dist/miss-els-ui-theme-sdk.js`.

## Templates

Start from a template, with the SDK set up and a theme resource ready to build:

- [React](https://github.com/JustinRijsdijk/miss-els-ui-template-react) (Vite + TypeScript)
- [Vue](https://github.com/JustinRijsdijk/miss-els-ui-template-vue) (Vite + TypeScript)
- [Plain JavaScript](https://github.com/JustinRijsdijk/miss-els-ui-template-plain-js) (no build step)

## Making the theme a resource

See [docs/themes.md](https://github.com/JustinRijsdijk/MISS-ELS-UI/blob/main/docs/themes.md): one line in your `fxmanifest.lua` (`miss_els_ui_theme '1'`) and MISS-ELS-UI finds your theme.

## Versions

The major version follows the theme API version (`miss_els_ui_theme '1'`): every 1.x version works with themes for API version 1.
