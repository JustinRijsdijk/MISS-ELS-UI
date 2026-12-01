--- Finds the installed themes (folders in themes/ with a valid theme.json) and
--- shares the list with every player through GlobalState.elsUiThemes.

local resource = GetCurrentResourceName()

--- Folder names in themes/. Some hosts don't allow listing files; then
--- Config.Themes is used instead (like MISS-ELS' Config.VCFFiles).
local function themeFolders()
    local path = GetResourcePath(resource) .. '/themes'
    local windows = (os.getenv('OS') or ''):lower():find('windows') ~= nil
    local command = windows
        and ('dir "' .. path:gsub('/', '\\') .. '" /b /ad')
        or ('ls -1 "' .. path .. '"')

    local ok, handle = pcall(io.popen, command)
    if ok and handle then
        local folders = {}
        for line in handle:lines() do
            local name = line:gsub('%s+$', '')
            -- skip ".", ".." and hidden folders, which some hosts include
            if name ~= '' and name:sub(1, 1) ~= '.' then folders[#folders + 1] = name end
        end
        handle:close()

        if #folders > 0 then return folders end
    end

    print(('^3[%s] Could not list the themes folder, using Config.Themes instead^7'):format(resource))
    return Config.Themes or {}
end

--- Theme folders inside this resource (themes/<name>/), read once at start.
local folderThemes = {}

local function loadFolderThemes()
    folderThemes = {}

    for _, folder in ipairs(themeFolders()) do
        local raw = LoadResourceFile(resource, 'themes/' .. folder .. '/theme.json')
        local decoded = nil
        if raw then
            local ok, value = pcall(json.decode, raw)
            if ok then decoded = value end
        end

        local theme, problem = ElsUiThemes.parseManifest(folder, decoded)

        if theme and not LoadResourceFile(resource, 'themes/' .. folder .. '/index.html') then
            theme, problem = nil, 'index.html is missing'
        end

        if theme then
            folderThemes[#folderThemes + 1] = theme
        else
            print(('^3[%s] Theme "%s" skipped: %s^7'):format(resource, folder, problem))
        end
    end
end

--- Started resources with `miss_els_ui_theme '1'` in their fxmanifest.
local function resourceThemes()
    local themes = {}

    for i = 0, GetNumResources() - 1 do
        local name = GetResourceByFindIndex(i)
        local state = name and GetResourceState(name)
        local api = name and GetResourceMetadata(name, 'miss_els_ui_theme', 0)

        if api and (state == 'started' or state == 'starting') then
            local theme, problem = ElsUiThemes.parseResourceTheme(name, {
                api = api,
                page = GetResourceMetadata(name, 'miss_els_ui_theme_page', 0),
                name = GetResourceMetadata(name, 'name', 0),
                version = GetResourceMetadata(name, 'version', 0),
                author = GetResourceMetadata(name, 'author', 0),
                description = GetResourceMetadata(name, 'description', 0),
            })

            if theme and not LoadResourceFile(name, theme.url:match('^https://cfx%-nui%-[^/]+/(.+)$')) then
                theme, problem = nil, 'its page is missing (check miss_els_ui_theme_page and files {})'
            end

            if theme then
                themes[#themes + 1] = theme
            else
                print(('^3[%s] Theme resource "%s" skipped: %s^7'):format(resource, name, problem))
            end
        end
    end

    return themes
end

--- Shares the installed themes with every player (GlobalState.elsUiThemes).
local function publishThemes()
    local themes, replaced = ElsUiThemes.merge(folderThemes, resourceThemes())

    for _, name in ipairs(replaced) do
        print(('[%s] Theme resource "%s" replaces the theme folder with the same name'):format(resource, name))
    end

    local names = {}
    for _, theme in ipairs(themes) do
        names[#names + 1] = theme.name .. (theme.version and (' ' .. theme.version) or '')
            .. (theme.source == 'resource' and ' (resource)' or '')
    end
    print(('[%s] Themes: %s'):format(resource, #names > 0 and table.concat(names, ', ') or 'none'))

    GlobalState.elsUiThemes = themes
end

AddEventHandler('onResourceStart', function(name)
    if name == resource then
        loadFolderThemes()
        publishThemes()
    elseif GetResourceMetadata(name, 'miss_els_ui_theme', 0) then
        -- a theme resource started after this one
        publishThemes()
    end
end)

AddEventHandler('onResourceStop', function(name)
    if name ~= resource and GetResourceMetadata(name, 'miss_els_ui_theme', 0) then
        -- onResourceStop fires before the resource is stopped: update right after
        SetTimeout(0, publishThemes)
    end
end)
