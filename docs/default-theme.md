# The default theme

The `default` theme is a dark glass HUD in a corner with a control panel. It's a Vue 3 app with Tailwind CSS 4, built with Vite, and lives in [`web/`](../web). It uses the [theme SDK](theme-sdk.md) like any other theme.

## Files

| Path | |
| --- | --- |
| `web/src/main.ts` | Mounts the app, tells Lua it's ready, and loads the demo vehicle in `npm run dev`. |
| `web/src/nui.ts` | The SDK connection, as reactive Vue state (`nuiState`), plus `sendAction` and `closePanel`. |
| `web/src/App.vue` | Shows the HUD and the panel, and closes the panel on Esc. |
| `web/src/components/ElsHud.vue` | The HUD: stages, siren, high beams, horn and indicators. |
| `web/src/components/ControlPanel.vue` | The control panel. |
| `web/src/components/KeyBadge.vue` | The key label next to a stage. |
| `web/src/style.css` | Tailwind and the few styles of its own. |
| `web/src/demo.ts` | A demo vehicle, only for `npm run dev`. |
| `web/tests/` | Playwright tests for the host page and both included themes. |
| `themes/default/theme.json` | The theme's name, version and description. |

The build writes into `themes/default/`, next to `theme.json`. Only `theme.json` is committed; the release zip has the built files.

## Working on it

From the repository root:

```bash
npm ci
npm run dev -w web
```

This opens the theme in a browser with a demo vehicle and the panel open. Change the demo in `web/src/demo.ts` to try other cases, such as `detailed: false`, `canControl: false` or more stages.

To see it in game, build it and restart the resource:

```bash
npm run build      # the SDK, then the theme into themes/default
```

```
restart MISS-ELS-UI
```

## Making your own look from it

For a new theme, start from a [template](themes.md#with-the-sdk) instead: it's a separate resource, so updates of MISS-ELS-UI never overwrite it. To build a theme on the default theme's code anyway:

1. Copy `web/` into a new folder. Its SDK dependency comes from npm, so `npm install` works outside this repository.
2. In `vite.config.ts`, set `outDir: "dist"` and remove `emptyOutDir: false`; remove `scripts/clean-theme.mjs` from the build script.
3. Add an `fxmanifest.lua` with `miss_els_ui_theme '1'` and `miss_els_ui_theme_page 'dist/index.html'` (see [Themes](themes.md#as-a-resource)).

## Notes

- `base: "./"` in `vite.config.ts` keeps asset paths relative, so the theme works from any folder.
- The page background stays transparent: it's drawn over the game.
- The panel only takes clicks while it is open; the HUD never does.
- Stage names are rendered as text with `{{ }}`, never with `v-html`.
