fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'MISS-ELS-UI'
author 'Justin Rijsdijk'
description 'HUD and control panel for MISS-ELS 3, built on its public API.'
version '0.1.0'

dependency 'MISS-ELS'

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/assets/*',
}

client_scripts {
    'config.lua',
    'client/view.lua',
    'client/main.lua',
}
