# MISS-ELS-UI documentation

MISS-ELS-UI is a HUD and control panel for [MISS-ELS](https://github.com/matsn0w/MISS-ELS) 3. These pages cover running it on a server, using it in game, and making themes for it.

## For server owners

- [Installation](installation.md): requirements, installing, updating
- [Configuration](configuration.md): every option in `config.lua`
- [Themes](themes.md): installing themes and choosing which one players see
- [Troubleshooting](troubleshooting.md): the HUD doesn't show, a theme is skipped, and other common problems

## For players

- [Using the HUD and control panel](using.md): what the HUD shows, the panel key, and picking a theme with `/elsui`

## For theme makers

- [Themes](themes.md#making-a-theme): what a theme is, making it a resource or a folder, and the message protocol
- [Theme SDK reference](theme-sdk.md): every function and type in `@justinrijsdijk/miss-els-ui-theme-sdk`
- Templates to start from: [React](https://github.com/JustinRijsdijk/miss-els-ui-template-react), [Vue](https://github.com/JustinRijsdijk/miss-els-ui-template-vue) and [plain JavaScript](https://github.com/JustinRijsdijk/miss-els-ui-template-plain-js)
- [The default theme](default-theme.md): how the included Vue theme is built, and how to change it

## For contributors

- [How it works](how-it-works.md): the Lua side, the host page and the theme, and how messages travel between them
- [Development](development.md): building, testing and releasing MISS-ELS-UI
- [Publishing the theme SDK](publishing.md): releasing a new SDK version to npm
