import { reactive, readonly } from "vue";

/** One light stage, as built by client/view.lua. */
export type StageView = {
  number: number;
  name: string;
  /** the key the player bound, or the default for stages 1-3 */
  key: string | null;
  on: boolean;
  isEmergency: boolean;
};

export type VehicleView = {
  stages: StageView[];
  /** 0 = off, 1-4 = tone */
  siren: number;
  /** the tones this vehicle may use */
  sirens: number[];
  /** the siren only works with stage 1 on */
  sirenNeedsStage: boolean;
  horn: boolean;
  hornAllowed: boolean;
  highBeam: boolean;
  /** stage names and tones come from MISS-ELS' GetVehicleConfig export */
  detailed: boolean;
};

export type HudPosition =
  "bottom-right" | "bottom-left" | "top-right" | "top-left";

/** Messages from client/main.lua (SendNUIMessage). */
export type NuiMessage =
  | {
      type: "vehicle";
      view: VehicleView | null;
      canControl?: boolean;
      indicators?: { left: boolean; right: boolean };
    }
  | { type: "panel"; open: boolean }
  | {
      type: "settings";
      showHud: boolean;
      position: HudPosition;
      scale: number;
    };

/** Actions the UI asks the Lua side to perform (client/view.lua checks them). */
export type ElsAction =
  | { type: "stage"; number: number }
  | { type: "siren"; tone: number }
  | { type: "highBeam" }
  | { type: "horn"; down: boolean };

const state = reactive({
  vehicle: null as VehicleView | null,
  canControl: false,
  indicators: { left: false, right: false },
  panelOpen: false,
  settings: {
    showHud: true,
    position: "bottom-right" as HudPosition,
    scale: 1,
  },
});

export const nuiState = readonly(state);

/** Lua encodes an empty table as {}, not []; accept both. */
const list = <T>(value: unknown): T[] =>
  Array.isArray(value)
    ? (value as T[])
    : value && typeof value === "object"
      ? (Object.values(value) as T[])
      : [];

const POSITIONS: HudPosition[] = [
  "bottom-right",
  "bottom-left",
  "top-right",
  "top-left",
];

/** Applies a message from Lua. Unknown or malformed messages are ignored. */
export const handleMessage = (message: unknown) => {
  if (!message || typeof message !== "object") return;
  const data = message as NuiMessage;

  switch (data.type) {
    case "vehicle":
      state.vehicle = data.view
        ? {
            ...data.view,
            stages: list<StageView>(data.view.stages).map((stage) => ({
              ...stage,
              key: stage.key ?? null,
            })),
            sirens: list<number>(data.view.sirens),
          }
        : null;
      state.canControl = data.canControl === true;
      state.indicators = {
        left: data.indicators?.left === true,
        right: data.indicators?.right === true,
      };
      if (!state.vehicle) state.panelOpen = false;
      break;

    case "panel":
      state.panelOpen = data.open === true && state.vehicle !== null;
      break;

    case "settings":
      state.settings = {
        showHud: data.showHud !== false,
        position: POSITIONS.includes(data.position)
          ? data.position
          : "bottom-right",
        scale:
          typeof data.scale === "number" && data.scale > 0
            ? Math.min(data.scale, 3)
            : 1,
      };
      break;
  }
};

declare global {
  interface Window {
    /** provided by FiveM inside NUI */
    GetParentResourceName?: () => string;
  }
}

const resourceName = () => window.GetParentResourceName?.() ?? "miss-els-ui";

/** Calls a RegisterNUICallback handler in client/main.lua. */
export const post = async <T = unknown>(event: string, data: unknown = {}) => {
  try {
    const response = await fetch(`https://${resourceName()}/${event}`, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(data),
    });
    return (await response.json()) as T;
  } catch {
    // outside FiveM (development, tests) there is nobody to answer
    return null;
  }
};

export const sendAction = (action: ElsAction) => post("action", action);
export const closePanel = () => post("close");
