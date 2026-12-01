# Configuration

All settings are in [`config.lua`](../config.lua). Restart the resource after a change (`restart MISS-ELS-UI`).

## MISS-ELS

| Option | Default | What it does |
| --- | --- | --- |
| `Config.ElsResource` | `'MISS-ELS'` | The name of the MISS-ELS resource, if you renamed its folder. |
| `Config.PassengersCanControl` | `false` | Whether passengers may use the control panel. Set it to match `Config.AllowPassengers` in MISS-ELS. It is only used when MISS-ELS doesn't share its own setting through `GetVehicleConfig`; MISS-ELS 3 does, and then its setting wins. |

MISS-ELS checks every request anyway, so a wrong value here can only show or hide the panel's buttons, never let a passenger change the lights when MISS-ELS says no.

## HUD

| Option | Default | What it does |
| --- | --- | --- |
| `Config.ShowHud` | `true` | Show the HUD while you're in an ELS vehicle. With `false`, nothing shows until the control panel is opened. |
| `Config.HudPosition` | `'bottom-right'` | The corner for the HUD: `'bottom-right'`, `'bottom-left'`, `'top-right'` or `'top-left'`. |
| `Config.Scale` | `1.0` | The size of the HUD and the panel. `1.0` is normal; themes cap it at `3`. |

These three are sent to the theme, which decides how to use them. The included themes follow all three; a theme from someone else may not.

## Control panel

| Option | Default | What it does |
| --- | --- | --- |
| `Config.PanelKey` | `''` | The default key for the control panel, e.g. `'F6'`. Empty means no default: players bind it in *Settings → Key Bindings → FiveM*. |
| `Config.KeepDrivingWithPanel` | `true` | Keep driving with the keyboard while the panel is open. The mouse then controls the panel, not the camera. With `false`, the panel takes all input. |

A default key only reaches players the first time they join with the resource running. Players who already have a binding keep it, and every player can change it.

## Themes

| Option | Default | What it does |
| --- | --- | --- |
| `Config.Theme` | `'default'` | The theme everyone sees, unless a vehicle or player has another one. |
| `Config.VehicleThemes` | `{}` | A theme per vehicle model, by spawn name: `{ police3 = 'minimal', fbi = 'my-theme' }`. |
| `Config.AllowPlayerThemes` | `true` | Let players pick their own theme with `/elsui theme <name>`. Their choice is saved on their PC and goes before vehicle themes. |
| `Config.Command` | `'elsui'` | The chat command to list and pick themes. |
| `Config.Themes` | `{ 'default' }` | Only needed when your host doesn't allow listing files: the theme folders in `themes/` to load. Theme resources are always found. |

Theme names are the folder name or the resource name, and capitals don't matter. A theme that isn't installed is skipped, so a typo falls back to the next choice instead of showing nothing. See [Themes](themes.md#which-theme-is-shown) for the full order.

## Example

A server where everyone sees the default theme, the unmarked cars use the minimal one, players can't choose, and the panel opens with F6:

```lua
Config.ElsResource = 'MISS-ELS'
Config.ShowHud = true
Config.HudPosition = 'bottom-left'
Config.Scale = 0.9
Config.PanelKey = 'F6'
Config.KeepDrivingWithPanel = true
Config.PassengersCanControl = false

Config.Theme = 'default'
Config.VehicleThemes = { fbi = 'minimal', fbi2 = 'minimal' }
Config.AllowPlayerThemes = false
Config.Command = 'elsui'
Config.Themes = { 'default', 'minimal' }
```
