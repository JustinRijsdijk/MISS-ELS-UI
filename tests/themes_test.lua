-- isValidName / parseManifest

Test('theme names', function()
    Eq(ElsUiThemes.isValidName('default'), true)
    Eq(ElsUiThemes.isValidName('dark-glass_2'), true)
    Eq(ElsUiThemes.isValidName('Classic'), false, 'upper case')
    Eq(ElsUiThemes.isValidName('../html'), false, 'path')
    Eq(ElsUiThemes.isValidName('-x'), false)
    Eq(ElsUiThemes.isValidName(''), false)
    Eq(ElsUiThemes.isValidName(nil), false)
end)

Test('a valid theme.json', function()
    local theme = ElsUiThemes.parseManifest('classic', { api = 1, name = 'Classic', version = '1.0.0', author = 'Someone' })
    Eq(theme.name, 'classic')
    Eq(theme.title, 'Classic')
    Eq(theme.version, '1.0.0')
    Eq(theme.description, nil)
end)

Test('theme.json falls back to the folder name', function()
    Eq(ElsUiThemes.parseManifest('minimal', { api = 1 }).title, 'minimal')
end)

Test('invalid themes are refused with a reason', function()
    local theme, reason = ElsUiThemes.parseManifest('classic', nil)
    Eq(theme, nil)
    Eq(reason:find('missing') ~= nil, true)

    theme, reason = ElsUiThemes.parseManifest('classic', { api = 2 })
    Eq(theme, nil)
    Eq(reason:find('"api" must be 1') ~= nil, true)

    Eq(ElsUiThemes.parseManifest('Bad Name', { api = 1 }), nil)
end)

-- select

local installed = { default = true, classic = true, minimal = true }

Test('the player choice wins, when allowed', function()
    local name, reason = ElsUiThemes.select({
        installed = installed, playerChoice = 'minimal', allowPlayerChoice = true,
        vehicleTheme = 'classic', globalTheme = 'default',
    })
    Eq(name, 'minimal')
    Eq(reason, 'player')
end)

Test('the player choice is ignored when not allowed', function()
    local name, reason = ElsUiThemes.select({
        installed = installed, playerChoice = 'minimal', allowPlayerChoice = false,
        vehicleTheme = 'classic', globalTheme = 'default',
    })
    Eq(name, 'classic')
    Eq(reason, 'vehicle')
end)

Test('the global theme without player or vehicle theme', function()
    local name, reason = ElsUiThemes.select({ installed = installed, globalTheme = 'classic' })
    Eq(name, 'classic')
    Eq(reason, 'global')
end)

Test('themes that are not installed are skipped', function()
    local name, reason = ElsUiThemes.select({
        installed = installed, playerChoice = 'gone', allowPlayerChoice = true,
        vehicleTheme = 'also-gone', globalTheme = 'nope',
    })
    Eq(name, 'default')
    Eq(reason, 'fallback')
end)

Test('without the default theme, any installed theme', function()
    Eq(ElsUiThemes.select({ installed = { zeta = true, alpha = true } }), 'alpha')
    local name, reason = ElsUiThemes.select({ installed = {} })
    Eq(name, nil)
    Eq(reason, 'none')
end)

-- vehicleTheme

Test('vehicle themes by model name', function()
    local hash = function(name) return #name end -- stand-in for GetHashKey
    local themes = { police3 = 'classic', fbi = 'minimal' }

    Eq(ElsUiThemes.vehicleTheme(themes, 7, hash), 'classic')
    Eq(ElsUiThemes.vehicleTheme(themes, 3, hash), 'minimal')
    Eq(ElsUiThemes.vehicleTheme(themes, 99, hash), nil)
    Eq(ElsUiThemes.vehicleTheme(nil, 7, hash), nil)
end)

-- folder theme URLs

Test('folder themes load from themes/<name>/index.html', function()
    local theme = ElsUiThemes.parseManifest('classic', { api = 1 })
    Eq(theme.source, 'folder')
    Eq(theme.url, '../themes/classic/index.html')
end)

-- theme resources

Test('a theme resource from its fxmanifest', function()
    local theme = ElsUiThemes.parseResourceTheme('MISS-ELS-UI-honac-ecu', {
        api = '1', page = 'dist/index.html', name = 'ECU remote', version = '1.0.0', author = 'Someone',
    })

    Eq(theme.name, 'miss-els-ui-honac-ecu', 'lower case id')
    Eq(theme.resource, 'MISS-ELS-UI-honac-ecu')
    Eq(theme.title, 'ECU remote')
    Eq(theme.version, '1.0.0')
    Eq(theme.source, 'resource')
    Eq(theme.url, 'https://cfx-nui-MISS-ELS-UI-honac-ecu/dist/index.html')
end)

Test('a theme resource defaults to index.html and its resource name', function()
    local theme = ElsUiThemes.parseResourceTheme('my_theme', { api = '1' })
    Eq(theme.url, 'https://cfx-nui-my_theme/index.html')
    Eq(theme.title, 'my_theme')
end)

Test('theme resources with a wrong API version or page are refused', function()
    local theme, reason = ElsUiThemes.parseResourceTheme('x', { api = '2' })
    Eq(theme, nil)
    Eq(reason:find('must be 1') ~= nil, true)

    Eq(ElsUiThemes.parseResourceTheme('x', {}), nil, 'no api')
    Eq(ElsUiThemes.parseResourceTheme('x', { api = '1', page = '../other/index.html' }), nil, 'outside the resource')
    Eq(ElsUiThemes.parseResourceTheme('x', { api = '1', page = '/index.html' }), nil, 'absolute')
    Eq(ElsUiThemes.parseResourceTheme('x', { api = '1', page = 'index.php' }), nil, 'not html')
    Eq(ElsUiThemes.parseResourceTheme('bad name', { api = '1' }), nil, 'resource name')
end)

Test('a theme resource replaces a folder theme with the same name', function()
    local folders = {
        ElsUiThemes.parseManifest('default', { api = 1 }),
        ElsUiThemes.parseManifest('minimal', { api = 1 }),
    }
    local resources = { ElsUiThemes.parseResourceTheme('Minimal', { api = '1' }) }

    local themes, replaced = ElsUiThemes.merge(folders, resources)
    Eq(#themes, 2)
    Eq(themes[1].name, 'default')
    Eq(themes[2].source, 'resource')
    Eq(replaced[1], 'minimal')
end)

Test('theme names are matched without regard to capitals', function()
    local name, reason = ElsUiThemes.select({
        installed = { ['miss-els-ui-honac-ecu'] = true, default = true },
        globalTheme = 'MISS-ELS-UI-honac-ecu',
    })
    Eq(name, 'miss-els-ui-honac-ecu')
    Eq(reason, 'global')
end)

-- parseCommand (/elsui)

Test('the command lists themes without a name', function()
    Eq(ElsUiThemes.parseCommand({}).action, 'list')
    Eq(ElsUiThemes.parseCommand(nil).action, 'list')
    Eq(ElsUiThemes.parseCommand({ 'list' }).action, 'list')
    Eq(ElsUiThemes.parseCommand({ 'theme' }).action, 'list')
    Eq(ElsUiThemes.parseCommand({ 'Theme' }).action, 'list')
end)

Test('the command picks a theme with or without the word "theme"', function()
    local command = ElsUiThemes.parseCommand({ 'minimal' })
    Eq(command.action, 'set')
    Eq(command.name, 'minimal')

    Eq(ElsUiThemes.parseCommand({ 'theme', 'minimal' }).name, 'minimal')
    Eq(ElsUiThemes.parseCommand({ 'THEME', 'Minimal' }).name, 'minimal', 'any case')
    Eq(ElsUiThemes.parseCommand({ 'themes', 'minimal' }).name, 'minimal')
    Eq(ElsUiThemes.parseCommand({ '', 'minimal' }).name, 'minimal', 'empty arguments')
    Eq(ElsUiThemes.parseCommand({ 'theme', 'theme' }).name, 'theme', 'a theme called theme')
end)

Test('the command resets with or without the word "theme"', function()
    Eq(ElsUiThemes.parseCommand({ 'reset' }).action, 'reset')
    Eq(ElsUiThemes.parseCommand({ 'theme', 'reset' }).action, 'reset')
    Eq(ElsUiThemes.parseCommand({ 'Theme', 'RESET' }).action, 'reset')
end)
