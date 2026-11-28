// ECU remote theme: a plain JavaScript theme (no build step).
// Protocol: see docs/themes.md. Keys -> stages: see buttons.json.
import { icons } from "./icons.js";

/** What each key does, its label, and how to find its stage by name. */
const KEYS = {
  sirenSignals: { label: "Optical and audible signals" },
  optical: { label: "Optical signals", stage: /primary|optic/i },
  alleyLeft: { label: "Alley light left", stage: /alley.*(left|links)|(left|links).*alley/i },
  takedown: { label: "Takedown lights", stage: /take\s*-?down/i },
  alleyRight: { label: "Alley light right", stage: /alley.*(right|rechts)|(right|rechts).*alley/i },
  command: { label: "PD lights / command vehicle", stage: /\bpd\b|command|commando/i },
  grille: {
    label: "Grille flashers (hold: flashing high beams)",
    stage: /grille|grill|\bkk\b|flitser/i,
  },
  stopFront: { label: "Stop matrix front", stage: /stop.*(front|voor)/i },
  stopRear: { label: "Stop matrix rear", stage: /stop.*(rear|achter)/i },
  follow: { label: "Follow matrix rear", stage: /volg|follow/i },
  amber: { label: "Amber signals", stage: /amber|oranje|warn/i },
  power: { label: "Power" },
};

/** Holding the grille key this long toggles flashing high beams instead. */
const LONG_PRESS_MS = 600;

const remote = document.getElementById("remote");
const keys = Object.fromEntries(
  [...remote.querySelectorAll(".key")].map((el) => [el.dataset.key, el]),
);

let vehicle = null;
let canControl = false;
let panelOpen = false;
let settings = { showHud: true, position: "bottom-right", scale: 1 };
let configured = {}; // buttons.json "keys"
let standby = false; // switched off with the power key

// --- theme protocol ------------------------------------------------------

let nextId = 1;
const pending = new Map();

const callLua = (event, data = {}) =>
  new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    window.parent.postMessage({ source: "miss-els-ui", id, event, data }, "*");
    setTimeout(() => pending.delete(id) && resolve(null), 5000);
  });

const action = (data) => callLua("action", data);

window.addEventListener("message", (event) => {
  const data = event.data || {};

  if (data.source === "miss-els-ui") {
    pending.get(data.id)?.(data.response);
    pending.delete(data.id);
    return;
  }

  if (data.type === "vehicle") {
    vehicle = data.view || null;
    canControl = data.canControl === true;
    if (!vehicle) panelOpen = false;
  } else if (data.type === "panel") {
    panelOpen = data.open === true && vehicle !== null;
  } else if (data.type === "settings") {
    settings = {
      showHud: data.showHud !== false,
      position: ["bottom-right", "bottom-left", "top-right", "top-left"].includes(data.position)
        ? data.position
        : "bottom-right",
      scale: typeof data.scale === "number" && data.scale > 0 ? Math.min(data.scale, 3) : 1,
    };
  }

  render();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && panelOpen) callLua("close");
});

// --- stages --------------------------------------------------------------

/** Lua encodes an empty table as {} instead of []. */
const list = (value) =>
  Array.isArray(value) ? value : value && typeof value === "object" ? Object.values(value) : [];

const stages = () => list(vehicle?.stages);

/** The stage a key switches: from buttons.json (number or name), else by name. */
const stageFor = (key) => {
  const wanted = configured[key] ?? KEYS[key].stage;
  if (wanted === undefined || wanted === null) return null;

  if (typeof wanted === "number") {
    return stages().find((stage) => stage.number === wanted) ?? null;
  }

  let pattern = wanted;
  if (typeof wanted === "string") {
    try {
      pattern = new RegExp(wanted, "i");
    } catch {
      return null;
    }
  }

  return stages().find((stage) => pattern.test(stage.name)) ?? null;
};

const toggleStage = (stage) => stage && action({ type: "stage", number: stage.number });

/** Optical and audible signals: the siren, with the lights it needs. */
const sirenSignals = async () => {
  if (vehicle.siren > 0) {
    await action({ type: "siren", tone: 0 });
    return;
  }

  // the siren needs stage 1 on (unless the server allows it without)
  const primary = stages().find((stage) => stage.number === 1);
  if (vehicle.sirenNeedsStage && primary && !primary.on) await toggleStage(primary);

  await action({ type: "siren", tone: list(vehicle.sirens)[0] ?? 1 });
};

/** Power off: everything off, and the remote goes to standby. */
const power = async () => {
  if (standby) {
    standby = false;
    render();
    return;
  }

  standby = true;
  render();

  if (vehicle.siren > 0) await action({ type: "siren", tone: 0 });
  for (const stage of stages()) {
    if (stage.on) await toggleStage(stage);
  }
};

// --- keys ----------------------------------------------------------------

for (const [key, el] of Object.entries(keys)) {
  el.innerHTML = icons[key]; // static SVG from icons.js
  el.setAttribute("aria-label", KEYS[key].label);
  el.title = KEYS[key].label;
}

const press = (key) => {
  if (!vehicle || !canControl) return;
  if (standby && key !== "power") return;

  if (key === "power") return void power();
  if (key === "sirenSignals") return void sirenSignals();

  toggleStage(stageFor(key));
};

for (const [key, el] of Object.entries(keys)) {
  if (key === "grille") continue;
  el.addEventListener("click", () => press(key));
}

// grille key: short press = grille flashers, long press = flashing high beams
let grilleTimer = null;
let grilleLong = false;

const grilleDown = () => {
  if (!vehicle || !canControl || standby || grilleTimer) return;
  grilleLong = false;
  grilleTimer = setTimeout(() => {
    grilleLong = true;
    action({ type: "highBeam" });
  }, LONG_PRESS_MS);
};

const grilleUp = (cancelled = false) => {
  if (!grilleTimer) return;
  clearTimeout(grilleTimer);
  grilleTimer = null;
  if (!grilleLong && !cancelled) toggleStage(stageFor("grille"));
};

keys.grille.addEventListener("pointerdown", grilleDown);
keys.grille.addEventListener("pointerup", () => grilleUp());
keys.grille.addEventListener("pointerleave", () => grilleUp(true));
keys.grille.addEventListener("pointercancel", () => grilleUp(true));
keys.grille.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
    event.preventDefault();
    grilleDown();
  }
});
keys.grille.addEventListener("keyup", (event) => {
  if (event.key === "Enter" || event.key === " ") grilleUp();
});

// --- rendering -----------------------------------------------------------

const render = () => {
  remote.hidden = !vehicle || (!settings.showHud && !panelOpen);
  if (remote.hidden) return;

  remote.className = `remote pos-${settings.position}`;
  remote.classList.toggle("interactive", panelOpen && canControl);
  remote.classList.toggle("standby", standby);
  remote.style.transform = `scale(${settings.scale})`;

  for (const [key, el] of Object.entries(keys)) {
    let on = false;
    let available = true;

    if (key === "power") {
      on = !standby;
    } else if (key === "sirenSignals") {
      on = vehicle.siren > 0;
    } else {
      const stage = stageFor(key);
      on = stage?.on === true;
      // the grille key also does flashing high beams, so it's never unavailable
      available = stage !== null || key === "grille";
    }

    el.setAttribute("aria-pressed", String(on));
    el.disabled = !available;
    el.title = available ? KEYS[key].label : `${KEYS[key].label}: not on this vehicle`;
  }

  keys.grille.dataset.highBeam = String(vehicle.highBeam === true);
};

// --- start ---------------------------------------------------------------

const loadButtons = async () => {
  try {
    const response = await fetch("buttons.json");
    const config = await response.json();
    configured = config && typeof config.keys === "object" ? config.keys : {};
    if (typeof config?.label === "string") {
      document.getElementById("label").textContent = config.label;
    }
  } catch {
    configured = {};
  }
};

await loadButtons();
render();
callLua("ready");
