/** The theme API version this SDK speaks; matches "api" in theme.json. */
export const API_VERSION = 1;

/** One light stage of the vehicle. */
export type StageView = {
  /** 1 to 10; the number MISS-ELS uses */
  number: number;
  /** from the VCF, or "Stage 1" when MISS-ELS doesn't share names */
  name: string;
  /** the key the player bound, the default for stages 1-3, or null */
  key: string | null;
  on: boolean;
  /** emergency stages make traffic pull over */
  isEmergency: boolean;
};

/** The vehicle the player is in. */
export type VehicleView = {
  stages: StageView[];
  /** 0 = off, 1-4 = siren tone */
  siren: number;
  /** the tones this vehicle may use */
  sirens: number[];
  /** the siren only works with stage 1 on */
  sirenNeedsStage: boolean;
  horn: boolean;
  hornAllowed: boolean;
  /** flashing high beams */
  highBeam: boolean;
  /** stage names and tones come from the VCF (MISS-ELS' GetVehicleConfig) */
  detailed: boolean;
};

export type Indicators = { left: boolean; right: boolean };

export type HudPosition =
  "bottom-right" | "bottom-left" | "top-right" | "top-left";

/** The server's settings from config.lua. */
export type Settings = {
  showHud: boolean;
  position: HudPosition;
  /** 1 is normal size */
  scale: number;
};

/** Everything a theme shows, kept up to date by the SDK. */
export type ThemeState = {
  /** null outside an ELS vehicle */
  vehicle: VehicleView | null;
  /** the player may change the lights (the driver, or an allowed passenger) */
  canControl: boolean;
  indicators: Indicators;
  /** the control panel is open: the theme has the mouse and keyboard */
  panelOpen: boolean;
  settings: Settings;
};

/** Messages from MISS-ELS-UI's Lua side. */
export type LuaMessage =
  | {
      type: "vehicle";
      view: VehicleView | null;
      canControl?: boolean;
      indicators?: Indicators;
    }
  | { type: "panel"; open: boolean }
  | {
      type: "settings";
      showHud: boolean;
      position: HudPosition;
      scale: number;
    };

/** What a theme can ask Lua to do. MISS-ELS applies the same rules as for its keys. */
export type ElsAction =
  | { type: "stage"; number: number }
  | { type: "siren"; tone: number }
  | { type: "highBeam" }
  | { type: "horn"; down: boolean };

/** The NUI callbacks a theme may call. */
export type ThemeEvent = "ready" | "action" | "close";
