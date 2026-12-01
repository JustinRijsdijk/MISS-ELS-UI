import type {
  HudPosition,
  Indicators,
  StageView,
  ThemeState,
  VehicleView,
} from "./types.js";

const POSITIONS: HudPosition[] = [
  "bottom-right",
  "bottom-left",
  "top-right",
  "top-left",
];

/** The state before Lua sent anything. */
export const initialState = (): ThemeState => ({
  vehicle: null,
  canControl: false,
  indicators: { left: false, right: false },
  panelOpen: false,
  settings: { showHud: true, position: "bottom-right", scale: 1 },
});

/**
 * Lua encodes an empty table as {} instead of [], and a list with gaps as an
 * object: this always gives a list.
 */
export const toList = <T>(value: unknown): T[] =>
  Array.isArray(value)
    ? (value as T[])
    : value && typeof value === "object"
      ? (Object.values(value) as T[])
      : [];

const bool = (value: unknown, fallback = false) =>
  typeof value === "boolean" ? value : fallback;

const int = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isInteger(value) ? value : fallback;

/** A vehicle from Lua, with lists fixed and every field present. */
export const normalizeVehicle = (view: unknown): VehicleView | null => {
  if (!view || typeof view !== "object") return null;
  const raw = view as Record<string, unknown>;

  // number by position in the list first, then drop what isn't a stage, so a
  // bad entry never shifts the numbers (and keys) of the stages after it
  const stages = toList<unknown>(raw.stages)
    .map((value, index): StageView | null => {
      if (!value || typeof value !== "object") return null;
      const stage = value as Record<string, unknown>;
      const number = int(stage.number, index + 1);

      return {
        number,
        name: typeof stage.name === "string" ? stage.name : `Stage ${number}`,
        key:
          typeof stage.key === "string" && stage.key !== "" ? stage.key : null,
        on: bool(stage.on),
        isEmergency: bool(stage.isEmergency, true),
      };
    })
    .filter((stage): stage is StageView => stage !== null);

  return {
    stages,
    siren: int(raw.siren, 0),
    sirens: toList<unknown>(raw.sirens).filter(
      (tone): tone is number =>
        typeof tone === "number" && Number.isInteger(tone),
    ),
    sirenNeedsStage: bool(raw.sirenNeedsStage, true),
    horn: bool(raw.horn),
    hornAllowed: bool(raw.hornAllowed, true),
    highBeam: bool(raw.highBeam, true),
    detailed: bool(raw.detailed),
  };
};

/**
 * Applies a message from Lua to the state and returns the new state.
 * Unknown or malformed messages leave the state as it is.
 */
export const reduce = (state: ThemeState, message: unknown): ThemeState => {
  if (!message || typeof message !== "object") return state;
  const data = message as Record<string, unknown>;

  switch (data.type) {
    case "vehicle": {
      const vehicle = normalizeVehicle(data.view);
      const indicators = (data.indicators ?? {}) as Partial<Indicators>;
      return {
        ...state,
        vehicle,
        canControl: vehicle !== null && data.canControl === true,
        indicators: {
          left: indicators.left === true,
          right: indicators.right === true,
        },
        panelOpen: vehicle !== null && state.panelOpen,
      };
    }

    case "panel":
      return {
        ...state,
        panelOpen: data.open === true && state.vehicle !== null,
      };

    case "settings":
      return {
        ...state,
        settings: {
          showHud: data.showHud !== false,
          position: POSITIONS.includes(data.position as HudPosition)
            ? (data.position as HudPosition)
            : "bottom-right",
          scale:
            typeof data.scale === "number" && data.scale > 0
              ? Math.min(data.scale, 3)
              : 1,
        },
      };

    default:
      return state;
  }
};

/**
 * Finds a stage by number, or by name (a text is a case-insensitive regular
 * expression). Handy for themes with keys for specific lights.
 */
export const findStage = (
  vehicle: VehicleView | null,
  match: number | string | RegExp,
): StageView | null => {
  if (!vehicle) return null;

  if (typeof match === "number") {
    return vehicle.stages.find((stage) => stage.number === match) ?? null;
  }

  let pattern: RegExp;
  try {
    pattern = typeof match === "string" ? new RegExp(match, "i") : match;
  } catch {
    return null;
  }

  return vehicle.stages.find((stage) => pattern.test(stage.name)) ?? null;
};
