# Themes

The look of MISS-ELS-UI comes from a **theme**: a folder in `themes/` with a web page. Two themes are included:

- `default`: a dark glass HUD in a corner and a control panel (Vue + Tailwind, built from `web/`)
- `minimal`: a single line at the bottom of the screen, in plain HTML and JavaScript. It's a good starting point for your own theme.
- `honac`: a remote control panel like those in Dutch emergency vehicles, with lit keys (plain HTML, CSS and JavaScript). See below for setting up its keys.

## The `honac` remote

Each key switches a light stage of the vehicle:

| Key | Does |
| --- | --- |
| Optical and audible signals (pink) | Siren on with the first allowed tone (turning stage 1 on first when needed), or siren off |
| Optical signals (blue) | Stage 1 |
| Alley light left / right, Takedown lights, PD lights (green), Stop matrix front / rear, Follow matrix rear, Amber signals | The stage with a matching name, e.g. "Takedown", "Alley links", "Stop voor", "Volg", "Amber" or "Warning" |
| KK | Short press: the grille flashers stage. Hold: flashing high beams |
| Power | Everything off, and the remote goes to standby; press again to switch it back on |

Keys without a matching stage on the vehicle are dimmed. To link keys to stages yourself, edit `themes/honac/buttons.json`: a number is a stage number, a text is matched against the stage names (a regular expression, case-insensitive). The `label` is the text on the housing.

```json
{
  "label": "ECU REMOTE",
  "keys": { "optical": 1, "takedown": 4, "alleyLeft": "^left alley" }
}
```

Key names: `sirenSignals`, `optical`, `alleyLeft`, `takedown`, `alleyRight`, `command`, `grille`, `stopFront`, `stopRear`, `follow`, `amber`, `power`.

The look is drawn in CSS and SVG. To use textures instead, set the `--texture-housing`, `--texture-plate` and `--texture-key` variables at the top of `themes/honac/style.css` to images in the theme folder.

## Installing a theme

1. Unpack the theme into `themes/`, so you get `themes/<name>/theme.json` and `themes/<name>/index.html`. The folder name may only contain lower case letters, digits, `-` and `_`.
2. Restart the resource (`restart MISS-ELS-UI`). The server console lists the themes it loaded, and says why it skipped one.
3. Pick it in `config.lua`:

```lua
Config.Theme = 'classic'                          -- everyone, by default
Config.VehicleThemes = { police3 = 'minimal' }   -- per vehicle model (spawn name)
Config.AllowPlayerThemes = true                   -- players may pick their own
```

## Which theme is shown

1. The player's own choice, if `Config.AllowPlayerThemes` is on. Players use `/elsui` to list the themes, `/elsui theme <name>` to pick one (saved for their next visit), and `/elsui theme reset` to go back.
2. The theme for the vehicle model, from `Config.VehicleThemes`.
3. `Config.Theme`.
4. `default`, or else any installed theme.

A theme that isn't installed is skipped, so a removed theme never leaves players without a UI.

If your host doesn't allow listing files (the console says *Could not list the themes folder*), list the folders in `Config.Themes`.

## Making a theme

A theme is a web page. Any framework works, or none: `themes/minimal/index.html` is a complete theme in one file. The host page loads your `index.html` in a full-screen, transparent iframe, and relays messages between your page and the Lua side.

### `theme.json`

```json
{
  "api": 1,
  "name": "Classic",
  "version": "1.0.0",
  "author": "Your name",
  "description": "What it looks like."
}
```

`api` is the version of the protocol below and must be `1`. The other fields are shown to players in `/elsui`.

### Receiving: messages from Lua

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

### Sending: calling Lua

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
- The keyboard and mouse reach your page only while the control panel is open.
- To try a theme in a browser, open its `index.html` with `window.postMessage(...)` calls from the console, or look at `web/tests/host.spec.ts`.
- To share a theme, zip the theme folder itself, so it unpacks into `themes/<name>/`.
