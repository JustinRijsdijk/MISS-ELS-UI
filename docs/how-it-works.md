# How it works

MISS-ELS-UI has three layers: Lua, a host page, and the theme. Only Lua talks to MISS-ELS, and only the host page talks to Lua's NUI callbacks; the theme just exchanges messages with the host.

```
MISS-ELS ──state bag `els`──▶ client/main.lua ──SendNUIMessage──▶ html/host.js ──postMessage──▶ theme (iframe)
         ◀─RequestVehicleState─               ◀──NUI callback───               ◀──postMessage──
```

## Lua

### `client/main.lua`

The only file that uses FiveM natives on the client. It:

- watches which vehicle the player is in (every 200 ms in a vehicle, every second on foot)
- listens to MISS-ELS' `els` state bag with `AddStateBagChangeHandler`, so a change shows right away
- calls MISS-ELS' `GetVehicleConfig` export once per vehicle model (cached until MISS-ELS restarts) for stage names, allowed tones, the horn and the passenger setting
- reads the keys each player bound to MISS-ELS' stage commands (`MISS-ELS:toggle-stage-primary`, `…-secondary`, `…-warning`, then `…-4` to `…-10`)
- builds a *view* of the vehicle with `ElsUi.buildView` and sends it with `SendNUIMessage`, only when it changed
- opens and closes the panel (NUI focus, and blocks the camera, attacks and pause menu while it is open)
- passes the theme's actions to MISS-ELS' `RequestVehicleState` export
- picks the theme and handles the `/elsui` command

The player's theme choice is saved with `SetResourceKvp`, so it stays on their PC.

### `client/view.lua` and `shared/themes.lua`

Pure Lua, without natives, so they run in plain Lua 5.4 tests (`tests/`).

- `ElsUi.buildView(state, config, keys)` turns the state bag, the VCF details and the bound keys into the view the theme gets. Without the state bag and without `GetVehicleConfig`, a vehicle isn't treated as an ELS vehicle.
- `ElsUi.changesFor(action)` turns an action from the theme into a `RequestVehicleState` request, and rejects anything unexpected (a stage outside 1 to 10, a tone outside 0 to 4, a non-boolean horn).
- `ElsUiThemes` reads `theme.json` files and theme resource metadata, merges them, and picks the theme for a player (`ElsUiThemes.select`).

### `server/themes.lua`

Finds the installed themes when the resource starts:

- folders in `themes/` (listed with `ls` or `dir`; `Config.Themes` when the host blocks that), each with a valid `theme.json` and an `index.html`
- started resources with `miss_els_ui_theme '1'` in their `fxmanifest.lua`, whose page exists

It shares the list with every player in `GlobalState.elsUiThemes`, and updates it when a theme resource starts or stops. A theme resource with the same name as a folder replaces the folder.

## The host page: `html/`

`html/index.html` is the resource's `ui_page`: a full-screen, transparent iframe and `host.js`, in plain JavaScript without a build step.

1. On load it calls the `hostReady` NUI callback. Lua answers with a `host:theme` message naming the theme and its URL.
2. It loads that URL in the iframe. Only two kinds of URL are accepted: `../themes/<name>/index.html` and `.html` pages under `https://cfx-nui-<resource>/`.
3. Every other message from Lua is passed to the theme as is.
4. Messages from the theme (`{ source: "miss-els-ui", id, event, data }`) are passed to Lua's NUI callback with that name, but only `ready`, `action` and `close`. The answer goes back to the theme with the same `id`.

When the theme changes (another vehicle, `/elsui <name>`, a theme resource restarting), Lua sends `host:theme` again and the host swaps the iframe.

## The theme

A web page that implements the [theme protocol](themes.md#the-protocol), usually through the [theme SDK](theme-sdk.md):

1. It calls `ready`. Lua answers by sending `settings`, the current `vehicle`, and `panel` if the panel is open.
2. It draws whatever it gets. `vehicle` arrives on every change.
3. It sends `action` when the player clicks something, and `close` on Esc.

## Safety

Themes are web pages from anywhere, so nothing trusts them:

- The theme can only reach three callbacks (`ready`, `action`, `close`), through the host.
- Lua checks every action's shape and whether the player may control the vehicle.
- MISS-ELS checks it again on the server, like a key press: the driver or an allowed passenger only, and only what the VCF allows.
- Stage names come from VCF files, so themes must show them as text, never as HTML. The included themes and templates do.
