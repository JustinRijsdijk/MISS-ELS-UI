--- Pure theme logic (no FiveM natives), shared by client and server and unit tested.
ElsUiThemes = {}

ElsUiThemes.DEFAULT = 'default'

--- The theme API version this resource speaks (docs/themes.md)
ElsUiThemes.API = 1

--- Theme folder names: lower case letters, digits, - and _ (they end up in a URL)
function ElsUiThemes.isValidName(name)
    return type(name) == 'string' and #name <= 64 and name:match('^[a-z0-9][a-z0-9_-]*$') ~= nil
end

--- Theme ids are lower case, so 'MyTheme' and 'mytheme' are the same theme
--- (resource names often have capitals; players type them in lower case)
function ElsUiThemes.id(name)
    return type(name) == 'string' and name:lower() or nil
end

function ElsUiThemes.isValidId(id)
    return type(id) == 'string' and #id <= 64 and id:match('^[a-z0-9][a-z0-9_.-]*$') ~= nil
end

--- FiveM resource names: letters, digits, _, - and .
function ElsUiThemes.isValidResourceName(name)
    return type(name) == 'string' and #name <= 64 and name:match('^[%w][%w_.-]*$') ~= nil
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
        source = 'folder',
        url = '../themes/' .. folder .. '/index.html',
    }
end

--- A theme that is its own resource, from its fxmanifest metadata:
---   miss_els_ui_theme '1'                 (required: the theme API version)
---   miss_els_ui_theme_page 'dist/index.html'  (optional, default index.html)
---   name / version / author / description (the usual fxmanifest fields)
--- Returns the theme's info, or nil and a reason.
--- @param resource string the resource name
--- @param meta table { api, page, name, version, author, description } (strings or nil)
function ElsUiThemes.parseResourceTheme(resource, meta)
    if not ElsUiThemes.isValidResourceName(resource) then
        return nil, 'resource name must be letters, digits, _, - or .'
    end

    meta = type(meta) == 'table' and meta or {}

    local api = tonumber(meta.api)
    if api ~= ElsUiThemes.API then
        return nil, 'miss_els_ui_theme must be ' .. ElsUiThemes.API .. ' (got ' .. tostring(meta.api) .. ')'
    end

    -- a page inside the resource: no absolute paths, no going up a folder
    local page = type(meta.page) == 'string' and meta.page ~= '' and meta.page or 'index.html'
    if page:find('..', 1, true) or page:sub(1, 1) == '/' or not page:match('^[%w_./-]+%.html$') then
        return nil, 'miss_els_ui_theme_page must be an .html file in the resource, like dist/index.html'
    end

    local text = function(value, fallback)
        return type(value) == 'string' and value ~= '' and value:sub(1, 200) or fallback
    end

    return {
        name = ElsUiThemes.id(resource),
        title = text(meta.name, resource),
        version = text(meta.version, nil),
        author = text(meta.author, nil),
        description = text(meta.description, nil),
        source = 'resource',
        resource = resource,
        -- NUI serves every resource's files from https://cfx-nui-<resource>/
        url = 'https://cfx-nui-' .. resource .. '/' .. page,
    }
end

--- Combines folder themes and theme resources into one list, sorted by name.
--- A theme resource replaces a folder theme with the same name.
--- @return table themes, string[] replaced names of folder themes a resource replaced
function ElsUiThemes.merge(folderThemes, resourceThemes)
    local byName, replaced = {}, {}

    for _, theme in ipairs(folderThemes or {}) do byName[theme.name] = theme end
    for _, theme in ipairs(resourceThemes or {}) do
        if byName[theme.name] then replaced[#replaced + 1] = theme.name end
        byName[theme.name] = theme
    end

    local themes = {}
    for _, theme in pairs(byName) do themes[#themes + 1] = theme end
    table.sort(themes, function(a, b) return a.name < b.name end)
    table.sort(replaced)

    return themes, replaced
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
    local function usable(name)
        local id = ElsUiThemes.id(name)
        return ElsUiThemes.isValidId(id) and installed[id] == true and id or nil
    end

    if options.allowPlayerChoice and usable(options.playerChoice) then
        return usable(options.playerChoice), 'player'
    end
    if usable(options.vehicleTheme) then return usable(options.vehicleTheme), 'vehicle' end
    if usable(options.globalTheme) then return usable(options.globalTheme), 'global' end
    if usable(ElsUiThemes.DEFAULT) then return ElsUiThemes.DEFAULT, 'fallback' end

    -- whatever is installed, so a server without the default theme still shows something
    local names = {}
    for name, ok in pairs(installed) do
        if ok and ElsUiThemes.isValidId(name) then names[#names + 1] = name end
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

--- Reads the arguments of the theme command (Config.Command). All of these work:
---   /elsui                 list the themes (also /elsui list, /elsui theme)
---   /elsui <name>          use a theme
---   /elsui reset           back to the server's theme
---   /elsui theme <name>    the same, with the word "theme" first (any case)
---   /elsui theme reset
--- "list" and "reset" can't be theme names here; "theme" can, as /elsui theme theme.
--- @param args string[] the command's arguments
--- @return table { action = 'list' } | { action = 'reset' } | { action = 'set', name = id }
function ElsUiThemes.parseCommand(args)
    local words = {}
    for _, arg in ipairs(type(args) == 'table' and args or {}) do
        if type(arg) == 'string' and arg ~= '' then words[#words + 1] = arg end
    end

    -- the optional word "theme" before the name
    local keyword = ElsUiThemes.id(words[1])
    if keyword == 'theme' or keyword == 'themes' then table.remove(words, 1) end

    local name = ElsUiThemes.id(words[1])
    if not name or name == 'list' then return { action = 'list' } end
    if name == 'reset' then return { action = 'reset' } end

    return { action = 'set', name = name }
end
