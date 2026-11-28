Config = {}

-- The name of the MISS-ELS resource on your server (if you renamed its folder).
Config.ElsResource = 'MISS-ELS'

-- Show the HUD while you're in an ELS vehicle.
Config.ShowHud = true

-- Where the HUD sits: 'bottom-right', 'bottom-left', 'top-right' or 'top-left'.
Config.HudPosition = 'bottom-right'

-- Size of the HUD and the panel; 1.0 is normal.
Config.Scale = 1.0

-- Default key for the control panel. Leave empty so players pick their own in
-- Settings > Key Bindings > FiveM (avoids clashes with other resources).
Config.PanelKey = ''

-- Keep driving while the control panel is open (the mouse controls the panel).
Config.KeepDrivingWithPanel = true

-- Set this to true if MISS-ELS allows passengers to control the lights
-- (Config.AllowPassengers in MISS-ELS). Only used when MISS-ELS doesn't share
-- that setting through GetVehicleConfig; MISS-ELS still checks every request.
Config.PassengersCanControl = false
