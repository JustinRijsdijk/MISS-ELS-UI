import "../src/global.js";
import { expect, test } from "vitest";
import * as Sdk from "../src/index.js";

test("the global types describe the single-file version", () => {
  // type-level: window.MissElsUi has the same API as the module
  const sdk: typeof Sdk = Sdk;
  globalThis.MissElsUi = sdk;
  expect(typeof MissElsUi.connect).toBe("function");
  expect(MissElsUi.toList({})).toEqual([]);
});
