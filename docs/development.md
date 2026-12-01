# Development

## Repository layout

| Path | |
| --- | --- |
| `fxmanifest.lua`, `config.lua` | The resource. |
| `client/`, `server/`, `shared/` | Lua; see [How it works](how-it-works.md). |
| `html/` | The host page that loads the theme (plain JavaScript, no build). |
| `themes/` | The included themes: `minimal` (plain HTML) and `default` (built from `web/`). |
| `packages/theme-sdk/` | The [theme SDK](theme-sdk.md), published to npm. |
| `web/` | The [default theme](default-theme.md) (Vue 3, Tailwind CSS 4, Vite, TypeScript). |
| `tests/` | Lua tests. |
| `docs/` | These pages. |

## Setup

You need Node.js 22.12 or newer and, for the Lua tests, Lua 5.4. The JavaScript parts are an npm workspace (`packages/theme-sdk` and `web`); run everything from the repository root.

```bash
npm ci
npx playwright install chromium   # once, for the browser tests
```

The root `package.json` allows esbuild's install script (`allowScripts`), which newer npm versions block by default.

## Commands

| Command | |
| --- | --- |
| `npm run build` | Build the SDK, then the default theme into `themes/default/`. |
| `npm run dev -w web` | The default theme in a browser, with a demo vehicle. |
| `npm run lint` | ESLint. `npm run lint:fix` fixes what it can. |
| `npm run format:check` | Prettier. `npm run format` rewrites the files. Markdown, Lua and `themes/` are left alone. |
| `npm run typecheck` | `tsc` for the SDK, `vue-tsc` for the theme. |
| `npm test` | The SDK's unit tests (Vitest), then the browser tests (Playwright). |
| `npm test -w packages/theme-sdk` | Only the SDK tests. |
| `npm test -w web` | Only the browser tests. Needs `npm run build` first. |
| `lua5.4 tests/run.lua` | The Lua tests for `client/view.lua` and `shared/themes.lua`. |

The browser tests load `html/index.html` the way FiveM does, with the NUI callbacks faked, and check the host page and both included themes.

## Trying it in game

Point a test server's `resources` folder at your clone (or copy it there), then:

```bash
npm run build
```

```
ensure MISS-ELS
ensure MISS-ELS-UI
```

After a change: `npm run build` (only for the theme or SDK) and `restart MISS-ELS-UI`. Lua and `html/` changes need only the restart.

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request:

- Lua: syntax check with `luac5.4 -p`, and the Lua tests
- Node: lint, Prettier, build, typecheck, SDK tests and browser tests; the Playwright report is uploaded as an artifact

## Releasing the resource

1. Bump `version` in `fxmanifest.lua`, and in `themes/*/theme.json` for themes that changed.
2. Merge to `main`.
3. Push a tag like `v0.4.0`.

`.github/workflows/release.yml` runs CI, builds, and publishes a GitHub release with `MISS-ELS-UI.zip` (the resource with the default theme built) and `miss-els-ui-theme-sdk.js` (the SDK as one file).

Releasing the SDK to npm is separate; see [Publishing the theme SDK](publishing.md).
