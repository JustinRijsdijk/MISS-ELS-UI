-- Minimal test runner for the pure-Lua parts (no FiveM natives).
-- Run from the repository root: lua5.4 tests/run.lua

local failed, passed = 0, 0

function Test(name, fn)
    local ok, err = pcall(fn)

    if ok then
        passed = passed + 1
    else
        failed = failed + 1
        print('FAIL ' .. name .. '\n     ' .. tostring(err))
    end
end

function Eq(actual, expected, label)
    if actual ~= expected then
        error((label or 'value') .. ': expected ' .. tostring(expected) .. ', got ' .. tostring(actual), 2)
    end
end

dofile('client/view.lua')
dofile('shared/themes.lua')

dofile('tests/view_test.lua')
dofile('tests/themes_test.lua')

print(passed .. ' passed, ' .. failed .. ' failed')
os.exit(failed == 0 and 0 or 1)
