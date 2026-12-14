--- Reads MISS-ELS' public API (the 'els' state bag and its exports) and shows it
--- in the NUI HUD and control panel. All changes go through RequestVehicleState,
--- so MISS-ELS applies the same checks as for its own key presses.

local vehicle = 0          -- the ELS vehicle the player is in, or 0
local panelOpen = false
local hornDown = false
local lastMessage = nil
local isElsVehicle = false -- whether the UI currently shows a vehicle
local configCache = {}     -- GetVehicleConfig result per model; false when not available
local currentTheme = nil   -- the theme the UI shows now

--- Calls a MISS-ELS export; nil when MISS-ELS isn't running or doesn't have it.
local function els(name, ...)
    if GetResourceState(Config.ElsResource) ~= 'started' then return nil end

    local args = table.pack(...)
    local ok, result = pcall(function()
        return exports[Config.ElsResource][name](exports[Config.ElsResource], table.unpack(args, 1, args.n))
    end)

    return ok and result or nil
end

--- The VCF details for a vehicle, if MISS-ELS offers GetVehicleConfig (cached per model).
local function vehicleConfig(veh)
    local model = GetEntityModel(veh)

    if configCache[model] == nil then
        configCache[model] = els('GetVehicleConfig', veh) or false
    end

    return configCache[model] or nil
end

--- The key each stage is bound to in the player's FiveM key bindings.
local function boundKeys()
    local keys = {}

    for number = 1, ElsUi.MAX_STAGES do
        local hash = (GetHashKey(ElsUi.stageCommand(number)) | 0x80000000) & 0xFFFFFFFF
        keys[number] = ElsUi.keyLabel(GetControlInstructionalButton(0, hash, true))
    end

    return keys
end

local function canControl(veh)
    if GetPedInVehicleSeat(veh, -1) == PlayerPedId() then return true end

    -- passengers: MISS-ELS' own setting when it shares it, otherwise ours
    local config = vehicleConfig(veh)
    if config and config.allowPassengers ~= nil then return config.allowPassengers == true end

    return Config.PassengersCanControl
end

local function indicators(veh)
    -- bit 1: left, bit 2: right
    local lights = GetVehicleIndicatorLights(veh)
    return { left = lights & 1 ~= 0, right = lights & 2 ~= 0 }
end

local function closePanel()
    if not panelOpen then return end

    panelOpen = false
    SetNuiFocus(false, false)
    SetNuiFocusKeepInput(false)
    SendNUIMessage({ type = 'panel', open = false })

    -- never leave the horn on when the panel closes mid-press
    if hornDown and vehicle ~= 0 then
        els('RequestVehicleState', vehicle, { horn = false })
    end
    hornDown = false
end

--- Sends the current vehicle to the UI, only when something changed.
--- @param state table|nil the state bag value, when it just changed
local function update(state)
    local view = nil

    if vehicle ~= 0 and DoesEntityExist(vehicle) then
        view = ElsUi.buildView(state or Entity(vehicle).state.els, vehicleConfig(vehicle), boundKeys())
    end

    local message = { type = 'vehicle', view = view }
    if view then
        message.canControl = canControl(vehicle)
        message.indicators = indicators(vehicle)
    end

    local encoded = json.encode(message)
    if encoded == lastMessage then return end

    lastMessage = encoded
    isElsVehicle = view ~= nil
    SendNUIMessage(message)

    -- the panel only makes sense in an ELS vehicle
    if not isElsVehicle then closePanel() end
end

local function openPanel()
    if panelOpen or not isElsVehicle then return end

    panelOpen = true
    SetNuiFocus(true, true)
    SetNuiFocusKeepInput(Config.KeepDrivingWithPanel)
    SendNUIMessage({ type = 'panel', open = true })

    -- while driving with the panel open, the mouse is for the panel only
    Citizen.CreateThread(function()
        while panelOpen do
            DisableControlAction(0, 1, true)   -- look left/right
            DisableControlAction(0, 2, true)   -- look up/down
            DisableControlAction(0, 24, true)  -- attack
            DisableControlAction(0, 25, true)  -- aim
            DisableControlAction(0, 68, true)  -- vehicle aim
            DisableControlAction(0, 69, true)  -- vehicle attack
            DisableControlAction(0, 70, true)  -- vehicle attack 2
            DisableControlAction(0, 106, true) -- vehicle mouse control override
            DisableControlAction(0, 199, true) -- pause menu
            DisableControlAction(0, 200, true) -- pause menu (Esc)
            Citizen.Wait(0)
        end
    end)
end

-- themes -----------------------------------------------------------------

--- Installed themes, as found by server/themes.lua: { [name] = info }
local function installedThemes()
    local themes = {}
    for _, theme in ipairs(GlobalState.elsUiThemes or {}) do themes[theme.name] = theme end
    return themes
end

local function playerChoice()
    local choice = GetResourceKvpString('theme')
    return choice ~= '' and choice or nil
end

--- Picks the theme for the vehicle the player is in, and tells the host page
--- to load it when it changed.
local function applyTheme(force)
    local installed = {}
    for name in pairs(installedThemes()) do installed[name] = true end

    local name = ElsUiThemes.select({
        installed = installed,
        playerChoice = playerChoice(),
        allowPlayerChoice = Config.AllowPlayerThemes,
        vehicleTheme = vehicle ~= 0
            and ElsUiThemes.vehicleTheme(Config.VehicleThemes, GetEntityModel(vehicle), GetHashKey)
            or nil,
        globalTheme = Config.Theme,
    })

    if name == currentTheme and not force then return end
    currentTheme = name

    -- the host page loads the theme's page (a themes/ folder or a theme
    -- resource); the theme then says 'ready'
    local theme = name and installedThemes()[name]
    SendNUIMessage({ type = 'host:theme', name = name, url = theme and theme.url or nil })
end

local function notify(message)
    if GetResourceState('chat') == 'started' then
        TriggerEvent('chat:addMessage', { args = { 'ELS UI', message } })
    else
        BeginTextCommandThefeedPost('STRING')
        AddTextComponentSubstringPlayerName('ELS UI: ' .. message)
        EndTextCommandThefeedPostTicker(false, false)
    end
end

--- /elsui              list the themes
--- /elsui NAME         use a theme (saved for next time); /elsui theme NAME also works
--- /elsui reset        back to the server's choice; /elsui theme reset also works
RegisterCommand(Config.Command, function(_, args)
    local themes = installedThemes()
    local command = ElsUiThemes.parseCommand(args)

    if command.action == 'list' then
        local names = {}
        for name, theme in pairs(themes) do
            names[#names + 1] = name .. (theme.title ~= name and (' (' .. theme.title .. ')') or '')
                .. (name == currentTheme and ' *' or '')
        end
        table.sort(names)

        notify('Themes: ' .. (#names > 0 and table.concat(names, ', ') or 'none installed')
            .. (Config.AllowPlayerThemes and ('. Use /' .. Config.Command .. ' <name> to pick one.') or '.'))
        return
    end

    if not Config.AllowPlayerThemes then
        notify('This server doesn\'t let players pick a theme.')
        return
    end

    if command.action == 'reset' then
        DeleteResourceKvp('theme')
        applyTheme()
        notify('Back to the server\'s theme: ' .. tostring(currentTheme) .. '.')
        return
    end

    local name = command.name
    if not themes[name] then
        notify('There is no theme "' .. name .. '". Type /' .. Config.Command .. ' to see the themes.')
        return
    end

    SetResourceKvp('theme', name)
    applyTheme()
    notify('Theme set to ' .. themes[name].title .. '.')
end, false)

TriggerEvent('chat:addSuggestion', '/' .. Config.Command, 'MISS-ELS UI: list or pick a theme', {
    { name = 'name', help = 'A theme name, or "reset". Leave empty to list the themes.' },
})

-- new or removed themes (resource restart)
AddStateBagChangeHandler('elsUiThemes', 'global', function()
    SetTimeout(0, function() applyTheme() end)
end)

local function sendSettings()
    SendNUIMessage({
        type = 'settings',
        showHud = Config.ShowHud,
        position = Config.HudPosition,
        scale = Config.Scale,
    })
end

-- the control panel: no default key, players choose one in the FiveM key bindings
RegisterCommand('miss-els-ui:panel', function()
    if panelOpen then closePanel() else openPanel() end
end, false)
RegisterKeyMapping('miss-els-ui:panel', 'Open the ELS control panel', 'keyboard', Config.PanelKey)

-- NUI -> Lua

-- the host page is loaded: tell it which theme to show
RegisterNUICallback('hostReady', function(_, cb)
    applyTheme(true)
    cb({})
end)

-- a theme is loaded: send it everything it needs
RegisterNUICallback('ready', function(_, cb)
    sendSettings()
    if panelOpen then SendNUIMessage({ type = 'panel', open = true }) end
    lastMessage = nil
    update()
    cb({})
end)

RegisterNUICallback('action', function(data, cb)
    local changes = ElsUi.changesFor(data)

    if not changes or vehicle == 0 or not canControl(vehicle) then
        return cb({ ok = false })
    end

    if changes.horn ~= nil then hornDown = changes.horn end

    els('RequestVehicleState', vehicle, changes)
    cb({ ok = true })
end)

RegisterNUICallback('close', function(_, cb)
    closePanel()
    cb({})
end)

-- instant updates for the vehicle the player is in
AddStateBagChangeHandler('els', nil, function(bagName, _, value)
    if vehicle == 0 then return end
    if GetEntityFromStateBagName(bagName) == vehicle then update(value) end
end)

-- MISS-ELS restarted: its VCFs may have changed
AddEventHandler('onClientResourceStart', function(name)
    if name == Config.ElsResource then
        configCache = {}
        lastMessage = nil
    end
end)

AddEventHandler('onResourceStop', function(name)
    if name == GetCurrentResourceName() then closePanel() end
end)

-- getting in and out, indicators and key binding changes
Citizen.CreateThread(function()
    while true do
        local veh = GetVehiclePedIsIn(PlayerPedId(), false)

        if veh ~= vehicle then
            vehicle = veh
            lastMessage = nil
            if veh == 0 then closePanel() end
            -- a vehicle can have its own theme (Config.VehicleThemes)
            applyTheme()
        end

        update()

        Citizen.Wait(vehicle ~= 0 and 200 or 1000)
    end
end)
