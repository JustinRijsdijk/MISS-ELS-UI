import { describe, expect, it } from "vitest";
import {
  findStage,
  initialState,
  normalizeVehicle,
  reduce,
  toList,
} from "../src";

const view = {
  stages: [
    { number: 1, name: "Primary", key: "Q", on: true, isEmergency: true },
    { number: 4, name: "Scene lights", on: false, isEmergency: false },
  ],
  siren: 2,
  sirens: [1, 2],
  sirenNeedsStage: true,
  horn: false,
  hornAllowed: true,
  highBeam: true,
  detailed: true,
};

describe("toList", () => {
  it("accepts Lua's empty table and lists with gaps", () => {
    expect(toList([1, 2])).toEqual([1, 2]);
    expect(toList({})).toEqual([]);
    expect(toList({ 1: "a", 3: "c" })).toEqual(["a", "c"]);
    expect(toList(null)).toEqual([]);
    expect(toList("x")).toEqual([]);
  });
});

describe("normalizeVehicle", () => {
  it("fills in what Lua leaves out", () => {
    const vehicle = normalizeVehicle({ stages: {}, sirens: {} })!;
    expect(vehicle.stages).toEqual([]);
    expect(vehicle.sirens).toEqual([]);
    expect(vehicle.siren).toBe(0);
    expect(vehicle.highBeam).toBe(true);
  });

  it("gives every stage all fields, and key null when unbound", () => {
    const vehicle = normalizeVehicle(view)!;
    expect(vehicle.stages[1]).toEqual({
      number: 4,
      name: "Scene lights",
      key: null,
      on: false,
      isEmergency: false,
    });
  });

  it("drops what isn't valid", () => {
    expect(normalizeVehicle(null)).toBeNull();
    const vehicle = normalizeVehicle({
      stages: [null, "x", { name: 5 }],
      sirens: [1, "2", 2.5],
    })!;
    expect(vehicle.stages).toHaveLength(1);
    expect(vehicle.stages[0]!.name).toBe("Stage 3");
    expect(vehicle.sirens).toEqual([1]);
  });
});

describe("reduce", () => {
  it("vehicle, panel and settings messages", () => {
    let state = initialState();

    state = reduce(state, {
      type: "vehicle",
      view,
      canControl: true,
      indicators: { left: true },
    });
    expect(state.vehicle?.stages).toHaveLength(2);
    expect(state.canControl).toBe(true);
    expect(state.indicators).toEqual({ left: true, right: false });

    state = reduce(state, { type: "panel", open: true });
    expect(state.panelOpen).toBe(true);

    state = reduce(state, {
      type: "settings",
      showHud: false,
      position: "top-left",
      scale: 9,
    });
    expect(state.settings).toEqual({
      showHud: false,
      position: "top-left",
      scale: 3,
    });
  });

  it("leaving the vehicle closes the panel, and it can't open without one", () => {
    let state = reduce(initialState(), {
      type: "vehicle",
      view,
      canControl: true,
    });
    state = reduce(state, { type: "panel", open: true });

    state = reduce(state, { type: "vehicle", view: null });
    expect(state.vehicle).toBeNull();
    expect(state.panelOpen).toBe(false);
    expect(state.canControl).toBe(false);

    state = reduce(state, { type: "panel", open: true });
    expect(state.panelOpen).toBe(false);
  });

  it("ignores unknown messages and bad settings", () => {
    const state = initialState();
    expect(reduce(state, { type: "nope" })).toBe(state);
    expect(reduce(state, null)).toBe(state);
    expect(
      reduce(state, { type: "settings", position: "middle", scale: -1 })
        .settings,
    ).toEqual({
      showHud: true,
      position: "bottom-right",
      scale: 1,
    });
  });
});

describe("findStage", () => {
  const vehicle = normalizeVehicle(view);

  it("by number or by name", () => {
    expect(findStage(vehicle, 4)?.name).toBe("Scene lights");
    expect(findStage(vehicle, "scene")?.number).toBe(4);
    expect(findStage(vehicle, /^primary$/i)?.number).toBe(1);
    expect(findStage(vehicle, 9)).toBeNull();
    expect(findStage(null, 1)).toBeNull();
  });

  it("an invalid pattern finds nothing instead of throwing", () => {
    expect(findStage(vehicle, "(")).toBeNull();
  });
});
