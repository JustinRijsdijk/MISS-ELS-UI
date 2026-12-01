# Publishing the theme SDK

The theme SDK in `packages/theme-sdk` is published to npm as [`@justinrijsdijk/miss-els-ui-theme-sdk`](https://www.npmjs.com/package/@justinrijsdijk/miss-els-ui-theme-sdk). Scoped packages are private on npm by default; `publishConfig.access` in its `package.json` makes it public, so no extra flag is needed.

## First publish

You need an npm account named `justinrijsdijk` (the scope is the user name), with two-factor authentication on.

```bash
npm login                         # once per computer; opens the browser
npm whoami                        # should print: justinrijsdijk

git checkout main && git pull
npm ci                            # from the repository root

cd packages/theme-sdk
npm publish --dry-run             # builds, tests, and lists the files it would upload
npm publish                       # asks for your two-factor code
```

### esbuild's install script

npm 12 blocks dependencies' install scripts unless the project allows them. The root `package.json` allows esbuild's (it checks that esbuild's binary for your system is installed), in `allowScripts`, pinned to the installed version. When esbuild is updated, npm warns that its install script was skipped; approve the new version from the repository root, not from `packages/theme-sdk` (`install-scripts` doesn't work inside a workspace):

```bash
npm install-scripts approve esbuild
```

`npm publish` builds and tests the SDK first (`prepublishOnly`), so `dist/` is always fresh. Check it worked:

```bash
npm view @justinrijsdijk/miss-els-ui-theme-sdk
```

## A new version

The major version follows the theme API version (`miss_els_ui_theme '1'`), so stay on 1.x until the API changes. From `packages/theme-sdk`:

```bash
npm version patch --no-git-tag-version   # or minor; npm install then updates package-lock.json
cd ../.. && npm install && git commit -am "Chore: theme SDK 1.0.1" && git push
cd packages/theme-sdk && npm publish
```

No git tag: the `v*` tags are for MISS-ELS-UI releases, and pushing one starts the release workflow.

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
