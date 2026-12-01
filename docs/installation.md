# Installation

## Requirements

- [MISS-ELS](https://github.com/matsn0w/MISS-ELS) 3 (the `v3` branch or a 3.x release). MISS-ELS-UI only uses its public API: the `els` state bag and its client exports.
- [OneSync](https://docs.fivem.net/docs/scripting-reference/onesync/), which MISS-ELS 3 needs too. It is on by default for servers started with txAdmin.

MISS-ELS 2 doesn't have the state bag or the exports, so it won't work with MISS-ELS-UI.

## Installing

1. Download `MISS-ELS-UI.zip` from the [latest release](https://github.com/JustinRijsdijk/MISS-ELS-UI/releases/latest). It has the resource with the default theme already built.
2. Unpack it into your server's `resources` folder, so you get `resources/MISS-ELS-UI/fxmanifest.lua`.
3. Start it after MISS-ELS in `server.cfg`:

   ```cfg
   ensure MISS-ELS
   ensure MISS-ELS-UI
   ```

4. Restart the server (or run `refresh` and `ensure MISS-ELS-UI` in the console).

When it starts, the server console lists the themes it found, for example:

```
[MISS-ELS-UI] Themes: default 0.2.0, minimal 0.2.0
```

Don't download the repository's source code (the green **Code** button) to run it: the default theme is built from `web/` and isn't in the source. If you do want to run from source, see [Development](development.md).

### If you renamed MISS-ELS

MISS-ELS-UI looks for a resource called `MISS-ELS`. If your folder has another name, set it in `config.lua`:

```lua
Config.ElsResource = 'my-els'
```

The `dependency 'MISS-ELS'` line in `fxmanifest.lua` uses the name too, so change it there as well, or remove the line.

## Setting up the panel key

The control panel has no default key, so it never clashes with another resource. Each player binds it once in *Settings → Key Bindings → FiveM → Open the ELS control panel*.

To give everyone a default key, set `Config.PanelKey`, for example `Config.PanelKey = 'F6'`. FiveM only applies a default the first time a player joins with the resource running; after that their own binding is kept. See [Configuration](configuration.md#control-panel).

## Stage names and siren tones

MISS-ELS 3 has a `GetVehicleConfig` client export. MISS-ELS-UI uses it to show the stage names from the VCF, only the siren tones that vehicle may use, whether the horn may be used, and MISS-ELS' own passenger setting. It also lets the HUD appear as soon as you enter an ELS vehicle.

With an older MISS-ELS 3 build that lacks the export, the UI still works, but shows *Stage 1, Stage 2, …*, all four tones, and only appears once the vehicle's lights are first used. MISS-ELS still refuses anything the VCF doesn't allow.

## Updating

1. Download the new `MISS-ELS-UI.zip`.
2. Keep a copy of your `config.lua`, and of any theme folders you added to `themes/`.
3. Replace the `MISS-ELS-UI` folder with the new one, then put your `config.lua` and theme folders back. Check the release notes for new options in `config.lua`.
4. Restart the resource: `restart MISS-ELS-UI`.

Themes installed as their own resource aren't touched by an update, which is why that is the recommended way to install them (see [Themes](themes.md#installing-a-theme)).
