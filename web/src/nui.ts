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
  // replies to relayed calls are handled by post()
  if ((message as { source?: string }).source === "miss-els-ui") return;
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

/** In FiveM this theme runs inside the host page (html/index.html). */
const inHost = window.parent !== window;

let nextId = 1;
const pending = new Map<number, (response: unknown) => void>();

// the host answers relayed calls with { source, id, response }
window.addEventListener("message", (event: MessageEvent) => {
  const data = event.data as {
    source?: string;
    id?: number;
    response?: unknown;
  };
  if (event.source !== window.parent || data?.source !== "miss-els-ui") return;
  if (typeof data.id !== "number") return;

  pending.get(data.id)?.(data.response ?? null);
  pending.delete(data.id);
});

/**
 * Calls a RegisterNUICallback handler in client/main.lua: through the host
 * page (the theme protocol, see docs/themes.md), or directly when this page
 * runs on its own (development, tests).
 */
export const post = async <T = unknown>(event: string, data: unknown = {}) => {
  if (inHost) {
    const id = nextId++;
    return new Promise<T | null>((resolve) => {
      pending.set(id, (response) => resolve(response as T));
      window.parent.postMessage(
        { source: "miss-els-ui", id, event, data },
        "*",
      );
      // never wait forever (e.g. when the host page is reloaded)
      setTimeout(() => {
        if (pending.delete(id)) resolve(null);
      }, 5000);
    });
  }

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
