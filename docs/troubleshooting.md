# Troubleshooting

## The HUD doesn't show

- **Is MISS-ELS 3 running?** MISS-ELS-UI needs the `els` state bag and exports of MISS-ELS 3. `ensure MISS-ELS` must come before `ensure MISS-ELS-UI`, and OneSync must be on.
- **Renamed MISS-ELS?** Set `Config.ElsResource` to its folder name (see [Installation](installation.md#if-you-renamed-miss-els)).
- **Does the vehicle have a VCF?** Only vehicles with MISS-ELS lights get a HUD.
- **It appears only after using the lights.** Your MISS-ELS build has no `GetVehicleConfig` export. Without it, a vehicle is only known as an ELS vehicle once MISS-ELS creates its state, the first time its lights are used. Update MISS-ELS 3.
- **Is the HUD turned off?** With `Config.ShowHud = false`, the default theme only shows the panel.
- **Is there a theme?** The server console lists the themes when MISS-ELS-UI starts. *Themes: none* means nothing loads; see below.

## A theme is skipped, or missing from `/elsui`

The server console says why when MISS-ELS-UI starts:

| Message | Fix |
| --- | --- |
| `folder name must be lower case letters, digits, - or _` | Rename the folder in `themes/`. |
| `theme.json is missing or not valid JSON` | Add a `theme.json`, or check it in a JSON validator. |
| `theme.json "api" must be 1` | Set `"api": 1`. |
| `index.html is missing` | A folder theme needs `index.html` next to `theme.json`. |
| `miss_els_ui_theme must be 1` | Set `miss_els_ui_theme '1'` in the theme's `fxmanifest.lua`. |
| `miss_els_ui_theme_page must be an .html file in the resource` | Use a relative path like `dist/index.html`, without `..` or a leading `/`. |
| `its page is missing (check miss_els_ui_theme_page and files {})` | The page isn't there or isn't listed in `files`. For a built theme, did you run `npm run build`? |
| `Could not list the themes folder, using Config.Themes instead` | Your host blocks listing files. List your theme folders in `Config.Themes`. Theme resources still work. |

A theme resource must be started (`ensure my-theme`). The order in `server.cfg` doesn't matter: MISS-ELS-UI notices themes that start later.

## The wrong theme shows

The order is: the player's own choice, then `Config.VehicleThemes`, then `Config.Theme`, then `default`. A player who picked a theme keeps it until `/elsui theme reset`, unless you set `Config.AllowPlayerThemes = false`. `Config.VehicleThemes` uses spawn names (`police3`), not display names.

## The panel doesn't open

- Bind a key in *Settings → Key Bindings → FiveM → Open the ELS control panel*. There's no default unless `Config.PanelKey` is set, and a new default only reaches players who haven't joined before.
- The panel only opens in a vehicle the UI knows as an ELS vehicle (see [The HUD doesn't show](#the-hud-doesnt-show)).

## The panel opens, but clicking does nothing

- **You're a passenger.** Only the driver may change the lights, unless MISS-ELS allows passengers (`Config.AllowPassengers` in MISS-ELS). The default theme's panel then says *Only the driver can control the lights.*
- **The siren won't turn on.** MISS-ELS only allows the siren with stage 1 on, unless its config says otherwise.
- **A tone is missing.** The VCF doesn't allow it.

## The mouse or Esc stays stuck after closing

Restart the resource with `restart MISS-ELS-UI`; it releases the focus when it stops. If a custom theme causes it, make sure it calls `closePanel()` on Escape.

## Stage names show as "Stage 1, Stage 2"

Either the VCF has no names for its stages, or your MISS-ELS build has no `GetVehicleConfig` export. In the second case the default theme's control panel says *basic mode* next to its title.

## Debugging a theme

Run `nui_devtools` in the F8 console to open the NUI devtools. The theme is an iframe inside the MISS-ELS-UI page; pick it in the console's context menu to see its errors and run code in it.

Most of a theme can be built outside the game: the templates and the default theme have `npm run dev` with a demo vehicle.
