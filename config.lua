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

-- Themes -------------------------------------------------------------------
-- A theme is a folder in themes/ with a theme.json and an index.html; drop a
-- downloaded theme folder in there and restart this resource (see docs/themes.md).

-- The theme everyone sees, unless a vehicle or player has another one.
Config.Theme = 'default'

-- Themes per vehicle model (spawn name), e.g. { police3 = 'classic' }.
Config.VehicleThemes = {}

-- Let players pick their own theme with the command below (saved per player).
-- Their choice goes before vehicle themes.
Config.AllowPlayerThemes = true

-- Command to list and pick themes: /elsui, /elsui theme <name>, /elsui theme reset
Config.Command = 'elsui'

-- Only needed when your host doesn't allow listing files (the server console
-- then says so): the theme folders to load, e.g. { 'default', 'classic' }.
Config.Themes = { 'default' }
