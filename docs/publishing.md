# Publishing the theme SDK

The theme SDK in `packages/theme-sdk` is published to npm as [`@justinrijsdijk/miss-els-ui-theme-sdk`](https://www.npmjs.com/package/@justinrijsdijk/miss-els-ui-theme-sdk). Scoped packages are private on npm by default; `publishConfig.access` in its `package.json` makes it public, so no extra flag is needed.

## Publishing a new version

A GitHub Actions workflow (`.github/workflows/publish-sdk.yml`) publishes the SDK when you push a tag like `sdk-v1.0.2`. It runs CI first, checks that the tag matches the version in `packages/theme-sdk/package.json`, then publishes with npm trusted publishing: no npm token is stored anywhere, and the package gets [provenance](https://docs.npmjs.com/generating-provenance-statements) (a "Built and signed on GitHub Actions" badge on npm).

The major version follows the theme API version (`miss_els_ui_theme '1'`), so stay on 1.x until the API changes. From the repository root:

```bash
git checkout main && git pull
npm version patch -w packages/theme-sdk --no-git-tag-version   # or minor
git commit -am "Chore: theme SDK 1.0.2"
git tag sdk-v1.0.2
git push && git push origin sdk-v1.0.2
```

Follow it under **Actions** on GitHub. The `v*` tags stay for MISS-ELS-UI releases (the release workflow).

### One-time setup on npmjs.com

The package has to exist on npm first (1.0.0 was published by hand). Then:

1. Open [the package's settings](https://www.npmjs.com/package/@justinrijsdijk/miss-els-ui-theme-sdk/access) on npmjs.com (signed in as `justinrijsdijk`).
2. Under **Trusted Publisher**, choose **GitHub Actions** and fill in:
   - Organization or user: `JustinRijsdijk`
   - Repository: `MISS-ELS-UI`
   - Workflow filename: `publish-sdk.yml`
   - Environment: leave empty
3. Save. Optionally, under **Publishing access**, choose *Require two-factor authentication and disallow tokens*: trusted publishing keeps working, and nobody can publish with a stolen token.

## Publishing by hand

Still possible, e.g. if GitHub Actions is down. You need two-factor authentication on your npm account.

```bash
npm login                         # once per computer; opens the browser
npm whoami                        # should print: justinrijsdijk

git checkout main && git pull
npm ci                            # from the repository root

cd packages/theme-sdk
npm publish --dry-run             # builds, tests, and lists the files it would upload
npm publish                       # asks for your two-factor code
```

`npm publish` builds and tests the SDK first (`prepublishOnly`), so `dist/` is always fresh. Check it worked with `npm view @justinrijsdijk/miss-els-ui-theme-sdk`.

## esbuild's install script

npm 12 blocks dependencies' install scripts unless the project allows them. The root `package.json` allows esbuild's (it checks that esbuild's binary for your system is installed), in `allowScripts`, pinned to the installed version. When esbuild is updated, npm warns that its install script was skipped; approve the new version from the repository root, not from `packages/theme-sdk` (`install-scripts` doesn't work inside a workspace):

```bash
npm install-scripts approve esbuild
```

## What's in the package

- `dist/index.js` and `.d.ts` files: the ES module and its types, for bundlers and Node (checked with TypeScript `moduleResolution` `bundler`, `node16`, `nodenext` and `node10`)
- `dist/global.d.ts`: types for `window.MissElsUi`, as `@justinrijsdijk/miss-els-ui-theme-sdk/global`
- `dist/miss-els-ui-theme-sdk.js`: the same SDK as one file for a `<script>` tag (`window.MissElsUi`); also importable as `@justinrijsdijk/miss-els-ui-theme-sdk/miss-els-ui-theme-sdk.js`, and on CDNs like `https://cdn.jsdelivr.net/npm/@justinrijsdijk/miss-els-ui-theme-sdk@1`

## The templates

The theme templates depend on `@justinrijsdijk/miss-els-ui-theme-sdk@^1.0.0`:

- [miss-els-ui-template-react](https://github.com/JustinRijsdijk/miss-els-ui-template-react)
- [miss-els-ui-template-vue](https://github.com/JustinRijsdijk/miss-els-ui-template-vue)
- [miss-els-ui-template-plain-js](https://github.com/JustinRijsdijk/miss-els-ui-template-plain-js)
- [miss-els-ui-honac-ecu](https://github.com/JustinRijsdijk/miss-els-ui-honac-ecu) (a finished theme)

After the first publish, run `npm install` in each and commit the `package-lock.json` it makes.
