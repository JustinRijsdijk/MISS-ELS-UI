import { test as base, expect, type Page } from "@playwright/test";

type Call = { event: string; data: unknown };

/**
 * The page as FiveM shows it: messages from Lua are sent with postMessage, and
 * every NUI callback (fetch to https://miss-els-ui/...) is recorded.
 */
export const test = base.extend<{ calls: Call[] }>({
  calls: [
    async ({ page }, use) => {
      const calls: Call[] = [];

      await page.route("https://miss-els-ui/**", async (route) => {
        const event = new URL(route.request().url()).pathname.slice(1);
        calls.push({ event, data: route.request().postDataJSON() });
        await route.fulfill({ json: { ok: true } });
      });

      // the default theme on its own; host.spec.ts tests it inside the host
      await page.goto("themes/default/index.html");
      await use(calls);
    },
    // every test opens the page, also those that don't look at the calls
    { auto: true },
  ],
});

export { expect };

export const send = (page: Page, message: unknown) =>
  page.evaluate((data) => window.postMessage(data, "*"), message);

/** A vehicle like client/view.lua builds it. */
export const vehicle = (overrides: Record<string, unknown> = {}) => ({
  type: "vehicle",
  canControl: true,
  indicators: { left: false, right: false },
  view: {
    stages: [
      { number: 1, name: "Primary", key: "Q", on: true, isEmergency: true },
      { number: 2, name: "Secondary", key: "K", on: false, isEmergency: false },
      { number: 3, name: "Warning", key: "L", on: false, isEmergency: true },
      { number: 4, name: "Scene lights", on: false, isEmergency: false },
    ],
    siren: 0,
    sirens: [1, 2, 3],
    sirenNeedsStage: true,
    horn: false,
    hornAllowed: true,
    highBeam: true,
    detailed: true,
    ...((overrides.view as object) ?? {}),
  },
  ...Object.fromEntries(
    Object.entries(overrides).filter(([key]) => key !== "view"),
  ),
});

export const actions = (calls: Call[]) =>
  calls.filter((call) => call.event === "action").map((call) => call.data);
