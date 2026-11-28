-- buildView

Test('not an ELS vehicle without state and config', function()
    Eq(ElsUi.buildView(nil, nil), nil)
end)

Test('state only: numbered stages, default keys, all tones', function()
    local view = ElsUi.buildView({ stages = { true, false, false, true }, siren = 2, horn = false, highBeam = true })

    Eq(#view.stages, 4, 'stages')
    Eq(view.stages[1].name, 'Stage 1')
    Eq(view.stages[1].key, 'Q')
    Eq(view.stages[3].key, 'L')
    Eq(view.stages[4].key, nil, 'stage 4 has no default key')
    Eq(view.stages[1].on, true)
    Eq(view.stages[2].on, false)
    Eq(view.siren, 2)
    Eq(#view.sirens, 4, 'all tones')
    Eq(view.detailed, false)
end)

Test('config: names, emergency flag, allowed tones and horn', function()
    local view = ElsUi.buildView({ stages = { false, true } }, {
        stages = { { name = 'Front' }, { name = 'Rear reds', isEmergency = false } },
        sirens = { 1, 3 },
        horn = false,
        sirenAlwaysAllowed = true,
    })

    Eq(view.stages[1].name, 'Front')
    Eq(view.stages[2].isEmergency, false)
    Eq(view.stages[2].on, true)
    Eq(#view.sirens, 2)
    Eq(view.sirens[2], 3)
    Eq(view.hornAllowed, false)
    Eq(view.sirenNeedsStage, false)
    Eq(view.detailed, true)
end)

Test('config without state: an ELS vehicle that was never switched on', function()
    local view = ElsUi.buildView(nil, { stages = { { name = 'Primary' } } })

    Eq(#view.stages, 1)
    Eq(view.stages[1].on, false)
    Eq(view.siren, 0)
    Eq(view.highBeam, true, 'MISS-ELS default')
end)

Test('bound keys replace the defaults', function()
    local view = ElsUi.buildView({ stages = { false, false, false, false } }, nil, { [1] = 'E', [4] = 'NUMPAD4' })

    Eq(view.stages[1].key, 'E')
    Eq(view.stages[2].key, 'K')
    Eq(view.stages[4].key, 'NUMPAD4')
end)

Test('never more than 10 stages, and bad tones are dropped', function()
    local stages = {}
    for i = 1, 12 do stages[i] = { name = 'S' .. i } end

    local view = ElsUi.buildView(nil, { stages = stages, sirens = { 0, 2, 5, 2.5, '3' } })

    Eq(#view.stages, 10)
    Eq(#view.sirens, 1)
    Eq(view.sirens[1], 2)
end)

Test('malformed input does not throw', function()
    Eq(ElsUi.buildView('nope', 42), nil)

    local view = ElsUi.buildView({ stages = 'x', siren = 'y', horn = 'z' })
    Eq(#view.stages, 0)
    Eq(view.siren, 0)
    Eq(view.horn, false)
end)

-- keyLabel / stageCommand

Test('key labels from GetControlInstructionalButton', function()
    Eq(ElsUi.keyLabel('t_Q'), 'Q')
    Eq(ElsUi.keyLabel('t_numpad4'), 'NUMPAD4')
    Eq(ElsUi.keyLabel('t_'), nil, 'unbound')
    Eq(ElsUi.keyLabel('b_1015'), nil, 'icon key')
    Eq(ElsUi.keyLabel(nil), nil)
end)

Test('stage commands match MISS-ELS', function()
    Eq(ElsUi.stageCommand(1), 'MISS-ELS:toggle-stage-primary')
    Eq(ElsUi.stageCommand(2), 'MISS-ELS:toggle-stage-secondary')
    Eq(ElsUi.stageCommand(3), 'MISS-ELS:toggle-stage-warning')
    Eq(ElsUi.stageCommand(7), 'MISS-ELS:toggle-stage-7')
end)

-- changesFor

Test('actions become requests', function()
    Eq(ElsUi.changesFor({ type = 'stage', number = 2 }).stages[2], 'toggle')
    Eq(ElsUi.changesFor({ type = 'siren', tone = 3 }).siren, 3)
    Eq(ElsUi.changesFor({ type = 'siren', tone = 0 }).siren, 0)
    Eq(ElsUi.changesFor({ type = 'highBeam' }).highBeam, 'toggle')
    Eq(ElsUi.changesFor({ type = 'horn', down = true }).horn, true)
    Eq(ElsUi.changesFor({ type = 'horn', down = false }).horn, false)
end)

Test('numbers from JSON are accepted as integers', function()
    local changes = ElsUi.changesFor({ type = 'stage', number = 4.0 })
    Eq(changes.stages[4], 'toggle')
    Eq(math.type(next(changes.stages)), 'integer')
end)

Test('invalid actions are refused', function()
    Eq(ElsUi.changesFor(nil), nil)
    Eq(ElsUi.changesFor({ type = 'stage', number = 11 }), nil)
    Eq(ElsUi.changesFor({ type = 'stage', number = 1.5 }), nil)
    Eq(ElsUi.changesFor({ type = 'siren', tone = 5 }), nil)
    Eq(ElsUi.changesFor({ type = 'horn', down = 'yes' }), nil)
    Eq(ElsUi.changesFor({ type = 'statics' }), nil)
end)
