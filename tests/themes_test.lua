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
