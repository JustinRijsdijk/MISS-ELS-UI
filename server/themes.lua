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
            if name ~= '' then folders[#folders + 1] = name end
        end
        handle:close()

        if #folders > 0 then return folders end
    end

    print(('^3[%s] Could not list the themes folder, using Config.Themes instead^7'):format(resource))
    return Config.Themes or {}
end

local function loadThemes()
    local themes = {}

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
            themes[#themes + 1] = theme
            print(('[%s] Theme loaded: %s%s'):format(resource, theme.name,
                theme.version and (' ' .. theme.version) or ''))
        else
            print(('^3[%s] Theme "%s" skipped: %s^7'):format(resource, folder, problem))
        end
    end

    table.sort(themes, function(a, b) return a.name < b.name end)
    GlobalState.elsUiThemes = themes
end

AddEventHandler('onResourceStart', function(name)
    if name == resource then loadThemes() end
end)
