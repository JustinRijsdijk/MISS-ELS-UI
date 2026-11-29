import {
  connect,
  type ElsAction,
  type ThemeState,
} from "@justinrijsdijk/miss-els-ui-theme-sdk";
import { reactive, readonly } from "vue";

// the default theme on the SDK, like any other theme: the SDK talks to Lua
// (through the host page) and keeps the state; Vue only renders it
export type {
  HudPosition,
  StageView,
  VehicleView,
} from "@justinrijsdijk/miss-els-ui-theme-sdk";

export const client = connect({ autoReady: false });

const state = reactive<ThemeState>(structuredClone(client.state));
client.subscribe((next) => Object.assign(state, next));

export const nuiState = readonly(state);

export const sendAction = (action: ElsAction) => client.action(action);
export const closePanel = () => client.closePanel();
