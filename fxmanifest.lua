fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'MISS-ELS-UI'
author 'Justin Rijsdijk'
description 'HUD and control panel for MISS-ELS 3, with swappable themes.'
version '0.2.0'

dependency 'MISS-ELS'

-- the host page loads the selected theme from themes/<name>/ (see docs/themes.md)
ui_page 'html/index.html'

files {
    'html/index.html',
    'html/host.js',
    'themes/**/*',
}

shared_scripts {
    'config.lua',
    'shared/themes.lua',
}

client_scripts {
    'client/view.lua',
    'client/main.lua',
}

server_scripts {
    'server/themes.lua',
}
