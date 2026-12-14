# Themes

The look of MISS-ELS-UI comes from a **theme**: a web page that shows the vehicle's lights and lets players switch them. Two themes are included:

- `default`: a dark glass HUD in a corner and a control panel (Vue + Tailwind, built from `web/`)
- `minimal`: a single line at the bottom of the screen, in plain HTML and JavaScript

More themes can be added as their own resource, or as a folder in `themes/`.

This page covers installing and choosing themes, and making one. For every function and type of the SDK, see the [theme SDK reference](theme-sdk.md); for a skipped theme, see [Troubleshooting](troubleshooting.md#a-theme-is-skipped-or-missing-from-elsui).

## Installing a theme

**As a resource (recommended).** Put the theme in your `resources` folder and start it, like any resource:

```cfg
ensure MISS-ELS
ensure MISS-ELS-UI
ensure my-theme
```

MISS-ELS-UI finds it by itself (the order doesn't matter), and updating MISS-ELS-UI never touches it.

**As a folder.** Unpack the theme into `MISS-ELS-UI/themes/`, so you get `themes/<name>/theme.json` and `themes/<name>/index.html`, and restart MISS-ELS-UI. Simple, but replacing MISS-ELS-UI with a new version removes the folder too.

The server console lists the themes it found when MISS-ELS-UI starts, and says why it skipped one.

Then pick it in `config.lua`, by its folder or resource name (capitals don't matter):

```lua
Config.Theme = 'my-theme'                         -- everyone, by default
Config.VehicleThemes = { police3 = 'minimal' }   -- per vehicle model (spawn name)
Config.AllowPlayerThemes = true                   -- players may pick their own
```

## Which theme is shown

1. The player's own choice, if `Config.AllowPlayerThemes` is on. Players use `/elsui` to list the themes, `/elsui <name>` to pick one (saved for their next visit), and `/elsui reset` to go back (`/elsui theme <name>` works too).
2. The theme for the vehicle model, from `Config.VehicleThemes`.
3. `Config.Theme`.
4. `default`, or else any installed theme.

A theme that isn't installed is skipped, so a removed theme never leaves players without a UI. A theme resource with the same name as a folder theme replaces it.

If your host doesn't allow listing files (the console says *Could not list the themes folder*), list the theme folders in `Config.Themes`. Theme resources are always found.

## Making a theme

A theme is a web page. MISS-ELS-UI loads it in a full-screen, transparent iframe and passes messages between your page and the Lua side. Any framework works, or none.

### With the SDK

The theme SDK does the talking for you: it keeps the state up to date and has a function for every action.

```bash
npm install @justinrijsdijk/miss-els-ui-theme-sdk
```

```ts
import { connect } from "@justinrijsdijk/miss-els-ui-theme-sdk";

const els = connect(); // also tells MISS-ELS-UI the theme is loaded

els.subscribe((state) => {
  // state.vehicle (null outside an ELS vehicle), state.canControl,
  // state.panelOpen, state.indicators, state.settings
  render(state);
});

stageButton.onclick = () => els.toggleStage(1);
toneButton.onclick = () => els.setSiren(2); // 0 = off
beamButton.onclick = () => els.toggleHighBeam();
hornButton.onpointerdown = () => els.horn(true);
hornButton.onpointerup = () => els.horn(false);
addEventListener("keydown", (e) => e.key === "Escape" && els.closePanel());
```

Without a build step, use the single-file version from the MISS-ELS-UI release (`miss-els-ui-theme-sdk.js`): put it next to your page and use `MissElsUi.connect()`:

```html
<script src="miss-els-ui-theme-sdk.js"></script>
<script>
  const els = MissElsUi.connect();
</script>
```

The SDK also has `findStage(vehicle, 2)` or `findStage(vehicle, "takedown")` to find a stage by number or name, and TypeScript types for everything. In a normal browser (e.g. `npm run dev`) `els.receive({ type: "vehicle", ... })` fills the theme with test data.

### As a resource

Add one line to the theme's `fxmanifest.lua`, and list its files:

```lua
fx_version 'cerulean'
game 'gta5'

name 'My theme'           -- shown to players in /elsui
author 'Your name'
version '1.0.0'
description 'What it looks like.'

miss_els_ui_theme '1'                     -- the theme API version
miss_els_ui_theme_page 'dist/index.html'  -- optional, default index.html

files {
    'dist/**/*',
}
```

The theme's name (for `Config.Theme` and `/elsui`) is the resource name. The page must be an `.html` file inside the resource.

### As a folder

Put `index.html` next to a `theme.json`:

```json
{
  "api": 1,
  "name": "Classic",
  "version": "1.0.0",
  "author": "Your name",
  "description": "What it looks like."
}
```

`api` is the theme API version and must be `1`. The folder name may only contain lower case letters, digits, `-` and `_`.

### The protocol

The SDK implements this; you only need it to write a theme without the SDK (like `themes/minimal/index.html`).

#### Receiving: messages from Lua

Listen for `message` events on `window`. Lua sends:

```ts
// the vehicle the player is in; view is null outside an ELS vehicle
{
  type: "vehicle",
  view: {
    stages: { number: number; name: string; key?: string; on: boolean; isEmergency: boolean }[],
    siren: number,            // 0 = off, 1-4 = tone
    sirens: number[],         // the tones this vehicle may use
    sirenNeedsStage: boolean, // the siren only works with stage 1 on
    horn: boolean,
    hornAllowed: boolean,
    highBeam: boolean,        // flashing high beams
    detailed: boolean,        // names and tones come from the VCF
  } | null,
  canControl?: boolean,       // the player may change the lights
  indicators?: { left: boolean; right: boolean },
}

// the player opened or closed the control panel (with its keybind or Esc)
{ type: "panel", open: boolean }

// the server's settings from config.lua
{ type: "settings", showHud: boolean, position: "bottom-right" | "bottom-left" | "top-right" | "top-left", scale: number }
```

Lua encodes empty lists as `{}` instead of `[]`, so treat `stages` and `sirens` as possibly being an object, e.g. with `Object.values`.

Show names as text, never as HTML: they come from VCF files.

#### Sending: calling Lua

Post a message to the host page. The host passes it on and answers with the same `id`:

```js
let nextId = 1;
const pending = {};

function callLua(event, data) {
  const id = nextId++;
  return new Promise((resolve) => {
    pending[id] = resolve;
    window.parent.postMessage({ source: "miss-els-ui", id, event, data: data || {} }, "*");
  });
}

window.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.source === "miss-els-ui") {
    pending[data.id]?.(data.response);
    delete pending[data.id];
  }
});
```

| Event | Data | What it does |
| --- | --- | --- |
| `ready` | `{}` | Call this once when your page has loaded. Lua answers with `settings`, `vehicle` and, if the panel is open, `panel`. |
| `action` | `{ type: "stage", number }` | Toggle a light stage. |
| | `{ type: "siren", tone }` | Siren tone 1-4, or 0 for off. |
| | `{ type: "highBeam" }` | Toggle flashing high beams. |
| | `{ type: "horn", down }` | Horn on (`true`) while held, off (`false`) on release. |
| `close` | `{}` | Close the control panel; call it when the player presses Esc. |

Every action goes through MISS-ELS, which applies the same rules as for its own keys, so a theme can't do anything a player couldn't already do.

### Tips

- Keep the page background transparent: it's drawn over the game.
- The keyboard and mouse reach your page only while the control panel is open (`state.panelOpen`).
- Show stage names as text, never as HTML: they come from VCF files.
- The theme API version (`1`) only changes when the protocol does; themes for version 1 keep working until then.
- To try a theme with the resource's own pages, see `web/tests/host.spec.ts`.
