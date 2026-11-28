--- Pure theme logic (no FiveM natives), shared by client and server and unit tested.
ElsUiThemes = {}

ElsUiThemes.DEFAULT = 'default'

--- Theme folder names: lower case letters, digits, - and _ (they end up in a URL)
function ElsUiThemes.isValidName(name)
    return type(name) == 'string' and #name <= 64 and name:match('^[a-z0-9][a-z0-9_-]*$') ~= nil
end

--- Reads a theme.json. Returns the theme's info, or nil and a reason.
--- @param folder string the folder name in themes/
--- @param manifest table|nil the decoded theme.json
function ElsUiThemes.parseManifest(folder, manifest)
    if not ElsUiThemes.isValidName(folder) then
        return nil, 'folder name must be lower case letters, digits, - or _'
    end

    if type(manifest) ~= 'table' then
        return nil, 'theme.json is missing or not valid JSON'
    end

    local api = tonumber(manifest.api)
    if api ~= 1 then
        return nil, 'theme.json "api" must be 1 (got ' .. tostring(manifest.api) .. ')'
    end

    local text = function(value, fallback)
        return type(value) == 'string' and value ~= '' and value:sub(1, 200) or fallback
    end

    return {
        name = folder,
        title = text(manifest.name, folder),
        version = text(manifest.version, nil),
        author = text(manifest.author, nil),
        description = text(manifest.description, nil),
    }
end

--- Picks the theme for a player in a vehicle.
--- Order: the player's own choice (if allowed), the vehicle's theme, the global default,
--- then 'default'. Themes that aren't installed are skipped.
--- @param options table {
---   installed = { [name] = true },
---   playerChoice = string|nil, allowPlayerChoice = boolean,
---   vehicleTheme = string|nil, globalTheme = string|nil }
--- @return string|nil name, string reason ('player', 'vehicle', 'global', 'fallback' or 'none')
function ElsUiThemes.select(options)
    local installed = type(options.installed) == 'table' and options.installed or {}
    local function usable(name) return ElsUiThemes.isValidName(name) and installed[name] == true end

    if options.allowPlayerChoice and usable(options.playerChoice) then
        return options.playerChoice, 'player'
    end
    if usable(options.vehicleTheme) then return options.vehicleTheme, 'vehicle' end
    if usable(options.globalTheme) then return options.globalTheme, 'global' end
    if usable(ElsUiThemes.DEFAULT) then return ElsUiThemes.DEFAULT, 'fallback' end

    -- whatever is installed, so a server without the default theme still shows something
    local names = {}
    for name, ok in pairs(installed) do
        if ok and ElsUiThemes.isValidName(name) then names[#names + 1] = name end
    end
    table.sort(names)
    if names[1] then return names[1], 'fallback' end

    return nil, 'none'
end

--- The theme for a vehicle model from Config.VehicleThemes ({ police3 = 'classic' }).
--- @param vehicleThemes table model name -> theme
--- @param model integer the vehicle's model hash
--- @param hash function GetHashKey (passed in, so this stays testable)
function ElsUiThemes.vehicleTheme(vehicleThemes, model, hash)
    if type(vehicleThemes) ~= 'table' then return nil end

    for name, theme in pairs(vehicleThemes) do
        if type(name) == 'string' and hash(name) == model then return theme end
    end

    return nil
end
