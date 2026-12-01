import { initialState, reduce } from "./state.js";
import type { ElsAction, ThemeEvent, ThemeState } from "./types.js";

/** The parts of window the client uses (a real window in a theme). */
export type WindowLike = {
  parent: unknown;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent) => void,
  ): void;
  removeEventListener(
    type: "message",
    listener: (event: MessageEvent) => void,
  ): void;
  GetParentResourceName?: () => string;
};

export type ConnectOptions = {
  /** tell Lua the theme is ready right away (default true) */
  autoReady?: boolean;
  /** how long to wait for an answer from Lua, in ms (default 5000) */
  timeout?: number;
  /** the window to use; for tests */
  window?: WindowLike;
  /** fetch for standalone use; for tests */
  fetch?: typeof fetch;
};

export type ThemeClient = {
  /** the current state */
  readonly state: ThemeState;
  /**
   * Calls the listener with the state now and after every change.
   * Returns a function that stops listening.
   */
  subscribe(listener: (state: ThemeState) => void): () => void;
  /** tells Lua the theme is loaded, so it sends the settings and the vehicle */
  ready(): Promise<unknown>;
  toggleStage(number: number): Promise<unknown>;
  /** 1-4 for a tone, 0 for off */
  setSiren(tone: number): Promise<unknown>;
  toggleHighBeam(): Promise<unknown>;
  /** true while the horn button is held, false on release */
  horn(down: boolean): Promise<unknown>;
  /** asks Lua to close the control panel, e.g. on Escape */
  closePanel(): Promise<unknown>;
  /** sends any action; the functions above are shorthands */
  action(action: ElsAction): Promise<unknown>;
  /** applies a message as if it came from Lua; for development and tests */
  receive(message: unknown): void;
  /** stops listening for messages */
  disconnect(): void;
};

const SOURCE = "miss-els-ui";

/**
 * Connects a theme to MISS-ELS-UI.
 *
 * Inside the resource the theme runs in the host page's iframe, and calls go
 * through the host (see docs/themes.md). Opened on its own, e.g. with a dev
 * server, calls go straight to the NUI callbacks with fetch.
 */
export const connect = (options: ConnectOptions = {}): ThemeClient => {
  const win = options.window ?? (window as unknown as WindowLike);
  const timeout = options.timeout ?? 5000;
  const inHost = win.parent !== win;

  let state = initialState();
  const listeners = new Set<(state: ThemeState) => void>();
  const pending = new Map<number, (response: unknown) => void>();
  let nextId = 1;

  const setState = (next: ThemeState) => {
    if (next === state) return;
    state = next;
    listeners.forEach((listener) => listener(state));
  };

  const onMessage = (event: MessageEvent) => {
    // inside the host, only the host may talk to the theme
    if (inHost && event.source !== win.parent) return;

    const data = event.data as {
      source?: string;
      id?: number;
      response?: unknown;
    } | null;

    // an answer to one of our calls
    if (data && data.source === SOURCE) {
      if (typeof data.id === "number" && pending.has(data.id)) {
        pending.get(data.id)!(data.response ?? null);
        pending.delete(data.id);
      }
      return;
    }

    setState(reduce(state, data));
  };

  win.addEventListener("message", onMessage);

  const call = (event: ThemeEvent, data: unknown = {}): Promise<unknown> => {
    if (inHost) {
      const id = nextId++;
      return new Promise((resolve) => {
        pending.set(id, resolve);
        (win.parent as Window).postMessage(
          { source: SOURCE, id, event, data },
          "*",
        );
        setTimeout(() => {
          if (pending.delete(id)) resolve(null);
        }, timeout);
      });
    }

    const resource = win.GetParentResourceName?.() ?? SOURCE;
    const doFetch = options.fetch ?? fetch;
    return doFetch(`https://${resource}/${event}`, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(data),
    })
      .then((response) => response.json())
      .catch(() => null); // nobody answers outside FiveM
  };

  const action = (data: ElsAction) => call("action", data);

  const client: ThemeClient = {
    get state() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
      return () => listeners.delete(listener);
    },
    ready: () => call("ready"),
    toggleStage: (number) => action({ type: "stage", number }),
    setSiren: (tone) => action({ type: "siren", tone }),
    toggleHighBeam: () => action({ type: "highBeam" }),
    horn: (down) => action({ type: "horn", down }),
    closePanel: () => call("close"),
    action,
    receive: (message) => setState(reduce(state, message)),
    disconnect: () => {
      win.removeEventListener("message", onMessage);
      listeners.clear();
      pending.forEach((resolve) => resolve(null));
      pending.clear();
    },
  };

  if (options.autoReady !== false) void client.ready();

  return client;
};
