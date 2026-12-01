# Theme SDK reference

`@justinrijsdijk/miss-els-ui-theme-sdk` talks to MISS-ELS-UI for your theme: it keeps the state up to date and has a function for every action. It works with any framework or none, and has TypeScript types. Its source is in [`packages/theme-sdk`](../packages/theme-sdk).

For a quick start, see the [package README](../packages/theme-sdk/README.md) or one of the templates ([React](https://github.com/JustinRijsdijk/miss-els-ui-template-react), [Vue](https://github.com/JustinRijsdijk/miss-els-ui-template-vue), [plain JavaScript](https://github.com/JustinRijsdijk/miss-els-ui-template-plain-js)). This page lists everything.

## Getting the SDK

**With npm**, as an ES module:

```bash
npm install @justinrijsdijk/miss-els-ui-theme-sdk
```

```ts
import { connect } from "@justinrijsdijk/miss-els-ui-theme-sdk";
```

**As one file**, without a build step. The file `miss-els-ui-theme-sdk.js` puts the SDK on `window.MissElsUi`. Get it from a [MISS-ELS-UI release](https://github.com/JustinRijsdijk/MISS-ELS-UI/releases), or from the npm package at `node_modules/@justinrijsdijk/miss-els-ui-theme-sdk/dist/miss-els-ui-theme-sdk.js` (also importable as `@justinrijsdijk/miss-els-ui-theme-sdk/miss-els-ui-theme-sdk.js`). Ship it inside your theme, so the theme always uses the version you tested.

```html
<script src="miss-els-ui-theme-sdk.js"></script>
<script>
  const els = MissElsUi.connect();
</script>
```

For types in plain JavaScript, install the package and reference its global types, or list them in `jsconfig.json` like the plain-JS template does:

```js
/// <reference types="@justinrijsdijk/miss-els-ui-theme-sdk/global" />
// @ts-check
const els = MissElsUi.connect();
```

`MissElsUi` has the same exports as the module.

## `connect(options?)`

Connects the theme to MISS-ELS-UI and returns a [client](#the-client). Call it once, when the page loads.

| Option | Default | |
| --- | --- | --- |
| `autoReady` | `true` | Call `ready()` right away. Set it to `false` if your theme needs to set something up first, and call `ready()` yourself. |
| `timeout` | `5000` | Milliseconds to wait for Lua's answer to a call. After that the call resolves with `null`. |
| `window` | `window` | The window to use. For tests. |
| `fetch` | `fetch` | The fetch to use when the theme runs on its own. For tests. |

Inside MISS-ELS-UI the theme runs in the host page's iframe, and calls go through the host. Opened on its own (a theme that is the resource's `ui_page`, or a dev server), calls go straight to the NUI callbacks with `fetch`, at `https://<resource>/<event>`. Outside FiveM nobody answers, and calls resolve with `null`.

Messages from anyone but the host page are ignored while the theme runs in the host.

## The client

| Member | |
| --- | --- |
| `state` | The current [`ThemeState`](#themestate). Read-only; a new object after every change. |
| `subscribe(listener)` | Calls `listener(state)` now and after every change. Returns a function that stops it. |
| `toggleStage(number)` | Turn a light stage (1 to 10) on or off. |
| `setSiren(tone)` | Siren tone 1 to 4, or `0` for off. |
| `toggleHighBeam()` | Flashing high beams on or off. |
| `horn(down)` | `true` while the horn button is held, `false` on release. Always send the release, also on `pointerleave`. |
| `closePanel()` | Ask Lua to close the control panel. Call it on Escape. |
| `action(action)` | Send any [`ElsAction`](#elsaction); the four functions above are shorthands for it. |
| `ready()` | Tell Lua the theme is loaded, so it sends the settings, the vehicle and the panel state. `connect()` does this unless `autoReady: false`. |
| `receive(message)` | Apply a message as if it came from Lua. For test data while developing. |
| `disconnect()` | Stop listening, drop all listeners, and resolve open calls with `null`. |

Every call returns a promise with Lua's answer: `{ ok: true }` or `{ ok: false }` for actions, `{}` for the others, or `null` when nobody answered. A theme doesn't need to wait for it: the new state arrives as a `vehicle` message once MISS-ELS has applied the change.

Every action goes through MISS-ELS with the same rules as its keys, so a theme can't do anything a player couldn't already do.

### Using it with a framework

`subscribe` and `state` fit most frameworks' external store hooks. A new state object arrives on every change, so comparing by reference works.

```tsx
// React
const useEls = () => useSyncExternalStore(els.subscribe, () => els.state);
```

```ts
// Vue
const state = shallowRef(els.state);
els.subscribe((next) => (state.value = next));
```

```ts
// Svelte
export const elsState = readable(els.state, (set) => els.subscribe(set));
```

## Types

### `ThemeState`

| Field | Type | |
| --- | --- | --- |
| `vehicle` | `VehicleView \| null` | The vehicle the player is in; `null` outside an ELS vehicle. |
| `canControl` | `boolean` | The player may change the lights: the driver, or a passenger when MISS-ELS allows it. |
| `panelOpen` | `boolean` | The control panel is open. Only then does the theme get the mouse and keyboard. Always `false` without a vehicle. |
| `indicators` | `{ left: boolean; right: boolean }` | The vehicle's indicators. |
| `settings` | `Settings` | The server's settings from `config.lua`. |

Before Lua sends anything, the state is: no vehicle, `canControl` and `panelOpen` false, indicators off, and the default settings.

### `VehicleView`

| Field | Type | |
| --- | --- | --- |
| `stages` | `StageView[]` | The light stages, in order. |
| `siren` | `number` | `0` = off, `1` to `4` = the tone that is on. |
| `sirens` | `number[]` | The tones this vehicle may use. All four when MISS-ELS doesn't share the VCF. |
| `sirenNeedsStage` | `boolean` | The siren only works with stage 1 on (MISS-ELS' default). |
| `horn` | `boolean` | The horn is sounding. |
| `hornAllowed` | `boolean` | The VCF allows the horn. |
| `highBeam` | `boolean` | Flashing high beams are on. |
| `detailed` | `boolean` | Stage names and tones come from the VCF. When `false`, names are *Stage 1, Stage 2, …* and `sirens` is all four tones. |

### `StageView`

| Field | Type | |
| --- | --- | --- |
| `number` | `number` | 1 to 10, the number MISS-ELS uses. Pass it to `toggleStage`. |
| `name` | `string` | From the VCF, or `Stage 1`. Show it as text, never as HTML. |
| `key` | `string \| null` | The key the player bound (e.g. `"Q"`), the MISS-ELS default for stages 1 to 3, or `null`. |
| `on` | `boolean` | The stage is on. |
| `isEmergency` | `boolean` | An emergency stage: traffic pulls over for it. |

### `Settings`

| Field | Type | |
| --- | --- | --- |
| `showHud` | `boolean` | Show the HUD outside the panel (`Config.ShowHud`). Default `true`. |
| `position` | `HudPosition` | `"bottom-right"`, `"bottom-left"`, `"top-right"` or `"top-left"` (`Config.HudPosition`). |
| `scale` | `number` | 1 is normal size; capped at 3 (`Config.Scale`). |

### `ElsAction`

```ts
type ElsAction =
  | { type: "stage"; number: number }
  | { type: "siren"; tone: number }
  | { type: "highBeam" }
  | { type: "horn"; down: boolean };
```

### Others

- `LuaMessage`: the messages Lua sends (`vehicle`, `panel`, `settings`); see [the protocol](themes.md#the-protocol).
- `ThemeEvent`: the callbacks a theme may call, `"ready" | "action" | "close"`.
- `ThemeClient`, `ConnectOptions`, `WindowLike`: the client and its options.
- `HudPosition`, `Indicators`: used in the types above.

## Helpers

| Function | |
| --- | --- |
| `findStage(vehicle, match)` | A stage by number (`findStage(v, 2)`), or the first whose name matches a text (a case-insensitive regular expression, `findStage(v, "takedown")`) or a `RegExp`. `null` when there is none, or no vehicle. |
| `toList(value)` | Lua sends an empty list as `{}`; this always gives an array. The SDK already does this for its state. |
| `normalizeVehicle(view)` | A vehicle from Lua with lists fixed and every field filled in. |
| `reduce(state, message)` | Applies a message from Lua to a state and returns the new state. Unknown messages give the same state back. |
| `initialState()` | The state before Lua sent anything. |
| `API_VERSION` | The theme API version this SDK speaks: `1`. |

`reduce`, `normalizeVehicle` and `initialState` are what the client uses inside. They're exported for themes that want to keep the state themselves, and for tests.

## Developing without FiveM

In a normal browser nothing sends messages, so fill the theme with `receive`:

```ts
els.receive({ type: "settings", showHud: true, position: "bottom-right", scale: 1 });
els.receive({
  type: "vehicle",
  canControl: true,
  view: {
    stages: [
      { number: 1, name: "Primary", key: "Q", on: true, isEmergency: true },
      { number: 2, name: "Secondary", key: "K", on: false, isEmergency: false },
    ],
    siren: 0,
    sirens: [1, 2, 3],
    sirenNeedsStage: true,
    horn: false,
    hornAllowed: true,
    highBeam: false,
    detailed: true,
  },
});
els.receive({ type: "panel", open: true });
```

Actions do nothing there. The templates have a `demo` module that applies them to the test vehicle, so buttons work while you style the theme. Load it only when the page isn't inside FiveM:

```ts
const inFiveM = window.parent !== window || "GetParentResourceName" in window;
```

## Versions

The SDK's major version follows the theme API version (`miss_els_ui_theme '1'`, `"api": 1`). Every 1.x version works with every MISS-ELS-UI that speaks theme API 1, so `^1.0.0` is safe. Version 1.0.1 added the `/global` types for `window.MissElsUi`.
