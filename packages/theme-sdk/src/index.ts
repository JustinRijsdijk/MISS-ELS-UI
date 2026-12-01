/**
 * MISS-ELS-UI theme SDK: everything a theme needs to talk to MISS-ELS-UI.
 *
 *   import { connect } from "@justinrijsdijk/miss-els-ui-theme-sdk";
 *
 *   const els = connect();
 *   els.subscribe((state) => render(state));
 *   button.onclick = () => els.toggleStage(1);
 *
 * Works with any framework, or none. See docs/themes.md in MISS-ELS-UI.
 */
export { connect } from "./client.js";
export type { ConnectOptions, ThemeClient, WindowLike } from "./client.js";
export {
  findStage,
  initialState,
  normalizeVehicle,
  reduce,
  toList,
} from "./state.js";
export { API_VERSION } from "./types.js";
export type {
  ElsAction,
  HudPosition,
  Indicators,
  LuaMessage,
  Settings,
  StageView,
  ThemeEvent,
  ThemeState,
  VehicleView,
} from "./types.js";
