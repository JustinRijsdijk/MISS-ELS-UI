--- Pure helpers for the UI: no FiveM natives, so they run in plain Lua tests.
ElsUi = {}

ElsUi.MAX_STAGES = 10
ElsUi.SIREN_TONES = { 1, 2, 3, 4 }

--- MISS-ELS key mappings per stage: 1-3 have names, 4-10 their number
local STAGE_COMMANDS = { 'primary', 'secondary', 'warning' }
local DEFAULT_KEYS = { 'Q', 'K', 'L' }

--- The MISS-ELS command that toggles a stage, e.g. 'MISS-ELS:toggle-stage-primary'
--- @param number integer stage number, 1 to 10
function ElsUi.stageCommand(number)
    return 'MISS-ELS:toggle-stage-' .. (STAGE_COMMANDS[number] or tostring(number))
end

--- A readable key from GetControlInstructionalButton, e.g. 't_Q' -> 'Q'.
--- Returns nil for unbound keys and for icon keys ('b_...') we can't name.
--- @param button string|nil
function ElsUi.keyLabel(button)
    if type(button) ~= 'string' then return nil end

    local key = button:match('^t_(.+)$')
    if key and key ~= '' then return key:upper() end

    return nil
end

local function isList(value)
    return type(value) == 'table'
end

--- Builds what the UI shows for a vehicle.
--- @param state table|nil the vehicle's 'els' state bag; nil until MISS-ELS first set it
--- @param config table|nil from MISS-ELS' GetVehicleConfig export, when it has one
--- @param keys table|nil bound key per stage number, e.g. { [1] = 'Q' }
--- @return table|nil view nil when the vehicle isn't an ELS vehicle (as far as we can tell)
function ElsUi.buildView(state, config, keys)
    state = type(state) == 'table' and state or nil
    config = type(config) == 'table' and config or nil
    keys = type(keys) == 'table' and keys or {}

    -- without the export, only a vehicle with ELS state is known to be an ELS vehicle
    if not state and not config then return nil end

    local stateStages = state and isList(state.stages) and state.stages or {}
    local configStages = config and isList(config.stages) and config.stages or nil

    local count = configStages and #configStages or #stateStages
    count = math.min(count, ElsUi.MAX_STAGES)

    local stages = {}
    for number = 1, count do
        local info = configStages and configStages[number] or {}

        stages[number] = {
            number = number,
            name = type(info.name) == 'string' and info.name ~= '' and info.name or ('Stage ' .. number),
            key = keys[number] or DEFAULT_KEYS[number],
            on = stateStages[number] == true,
            isEmergency = info.isEmergency ~= false,
        }
    end

    -- allowed siren tones: from the VCF when known, otherwise all (the server checks anyway)
    local sirens = {}
    if config and isList(config.sirens) then
        for _, tone in ipairs(config.sirens) do
            if math.type(tone) == 'integer' and tone >= 1 and tone <= 4 then sirens[#sirens + 1] = tone end
        end
    else
        for _, tone in ipairs(ElsUi.SIREN_TONES) do sirens[#sirens + 1] = tone end
    end

    local siren = state and math.type(state.siren) == 'integer' and state.siren or 0

    return {
        stages = stages,
        siren = siren,
        sirens = sirens,
        -- the server only allows a siren with stage 1 on, unless the server config says otherwise
        sirenNeedsStage = not (config and config.sirenAlwaysAllowed == true),
        horn = state and state.horn == true or false,
        hornAllowed = not config or config.horn ~= false,
        -- MISS-ELS' default is on
        highBeam = not state or state.highBeam ~= false,
        -- whether stage names and tones came from the VCF
        detailed = config ~= nil,
    }
end

--- Turns an action from the UI into a request for RequestVehicleState.
--- Anything unexpected returns nil: the UI is never trusted blindly.
--- @param action table e.g. { type = 'stage', number = 2 } or { type = 'siren', tone = 1 }
--- @return table|nil changes
function ElsUi.changesFor(action)
    if type(action) ~= 'table' then return nil end

    if action.type == 'stage' then
        local number = tonumber(action.number)
        if number and number % 1 == 0 and number >= 1 and number <= ElsUi.MAX_STAGES then
            return { stages = { [math.tointeger(number)] = 'toggle' } }
        end
    elseif action.type == 'siren' then
        local tone = tonumber(action.tone)
        if tone and tone % 1 == 0 and tone >= 0 and tone <= 4 then
            return { siren = math.tointeger(tone) }
        end
    elseif action.type == 'highBeam' then
        return { highBeam = 'toggle' }
    elseif action.type == 'horn' then
        if type(action.down) == 'boolean' then return { horn = action.down } end
    end

    return nil
end
