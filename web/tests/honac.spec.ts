import { test as base, expect, type Frame, type Page } from "@playwright/test";

type Call = { event: string; data: unknown };

const stage = (
  number: number,
  name: string,
  on = false,
  isEmergency = true,
) => ({
  number,
  name,
  on,
  isEmergency,
});

const STAGES = [
  stage(1, "Primary", false),
  stage(2, "Takedown", true, false),
  stage(3, "Stop voor"),
  stage(4, "Stop achter"),
  stage(5, "Volg"),
  stage(6, "PD lichten"),
  stage(7, "Amber", false, false),
  stage(8, "Alley links"),
  stage(9, "Grille"),
];

const vehicleMessage = (
  view: Record<string, unknown> = {},
  canControl = true,
) => ({
  type: "vehicle",
  canControl,
  indicators: { left: false, right: false },
  view: {
    stages: STAGES,
    siren: 0,
    sirens: [2, 3],
    sirenNeedsStage: true,
    horn: false,
    hornAllowed: true,
    highBeam: false,
    detailed: true,
    ...view,
  },
});

/** The host page with the ECU remote theme loaded, and every NUI callback recorded. */
const test = base.extend<{ calls: Call[]; remote: Frame; buttons: unknown }>({
  buttons: [null, { option: true }],
  calls: async ({ page }, use) => {
    const calls: Call[] = [];
    await page.route("https://miss-els-ui/**", async (route) => {
      const event = new URL(route.request().url()).pathname.slice(1);
      calls.push({ event, data: route.request().postDataJSON() });
      await route.fulfill({ json: { ok: true } });
    });
    await use(calls);
  },
  remote: async ({ page, calls, buttons }, use) => {
    if (buttons) {
      await page.route("**/themes/honac/buttons.json", (route) =>
        route.fulfill({ json: buttons }),
      );
    }
    await page.goto("html/index.html");
    await send(page, { type: "host:theme", name: "honac" });

    await expect
      .poll(() => page.frame({ url: /\/themes\/honac\/index.html$/ }) !== null)
      .toBe(true);
    await expect.poll(() => calls.map((call) => call.event)).toContain("ready");

    await send(page, {
      type: "settings",
      showHud: true,
      position: "bottom-right",
      scale: 1,
    });
    await send(page, vehicleMessage());
    await send(page, { type: "panel", open: true });

    await use(page.frame({ url: /\/themes\/honac\/index.html$/ })!);
  },
});

const send = (page: Page, message: unknown) =>
  page.evaluate((data) => window.postMessage(data, "*"), message);

const actions = (calls: Call[]) =>
  calls.filter((call) => call.event === "action").map((call) => call.data);

const key = (remote: Frame, label: string | RegExp) =>
  remote.getByRole("button", { name: label, exact: typeof label === "string" });

test("shows all twelve keys, lit for the stages that are on", async ({
  remote,
}) => {
  await expect(remote.getByRole("button")).toHaveCount(12);

  await expect(key(remote, "Takedown lights")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(key(remote, "Stop matrix front")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(key(remote, "Power")).toHaveAttribute("aria-pressed", "true");
});

test("keys find their stage by name; keys without one are dimmed", async ({
  remote,
}) => {
  await expect(key(remote, "Alley light left")).toBeEnabled();
  // no stage named like "alley right" on this vehicle
  await expect(key(remote, "Alley light right")).toBeDisabled();
  await expect(key(remote, "Alley light right")).toHaveAttribute(
    "title",
    /not on this vehicle/,
  );
});

test("function keys toggle their stage", async ({ remote, calls }) => {
  await key(remote, "Stop matrix front").click();
  await key(remote, "Follow matrix rear").click();
  await key(remote, "PD lights / command vehicle").click();
  await key(remote, "Amber signals").click();
  await key(remote, "Optical signals").click();

  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "stage", number: 3 },
      { type: "stage", number: 5 },
      { type: "stage", number: 6 },
      { type: "stage", number: 7 },
      { type: "stage", number: 1 },
    ]);
});

test("the signals key turns on stage 1 and the first allowed siren tone", async ({
  page,
  remote,
  calls,
}) => {
  await key(remote, "Optical and audible signals").click();
  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "stage", number: 1 },
      { type: "siren", tone: 2 },
    ]);

  // with the siren on, it switches the siren off
  await send(page, vehicleMessage({ siren: 2 }));
  await expect(key(remote, "Optical and audible signals")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await key(remote, "Optical and audible signals").click();
  await expect
    .poll(() => actions(calls).at(-1))
    .toEqual({ type: "siren", tone: 0 });
});

test("KK: short press = grille flashers, long press = flashing high beams", async ({
  page,
  remote,
  calls,
}) => {
  const kk = key(remote, /Grille flashers/);

  await kk.click();
  await expect
    .poll(() => actions(calls))
    .toEqual([{ type: "stage", number: 9 }]);

  await kk.hover();
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await expect
    .poll(() => actions(calls))
    .toEqual([{ type: "stage", number: 9 }, { type: "highBeam" }]);

  await send(page, vehicleMessage({ highBeam: true }));
  await expect(kk).toHaveAttribute("data-high-beam", "true");
});

test("power switches everything off and goes to standby", async ({
  page,
  remote,
  calls,
}) => {
  await send(
    page,
    vehicleMessage({
      siren: 3,
      stages: [
        stage(1, "Primary", true),
        stage(2, "Takedown", true),
        stage(3, "Stop voor"),
      ],
    }),
  );

  await key(remote, "Power").click();
  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "siren", tone: 0 },
      { type: "stage", number: 1 },
      { type: "stage", number: 2 },
    ]);
  await expect(key(remote, "Power")).toHaveAttribute("aria-pressed", "false");

  // in standby the other keys do nothing, until power is pressed again
  await key(remote, "Stop matrix front").click();
  expect(actions(calls)).toHaveLength(3);

  await key(remote, "Power").click();
  await key(remote, "Stop matrix front").click();
  await expect
    .poll(() => actions(calls).at(-1))
    .toEqual({ type: "stage", number: 3 });
});

test("outside the control panel the remote only shows the state", async ({
  page,
  remote,
  calls,
}) => {
  await send(page, { type: "panel", open: false });

  await expect(remote.locator("#remote")).toBeVisible();
  await expect(remote.locator("#remote")).not.toHaveClass(/interactive/);
  await key(remote, "Stop matrix front").click({ force: true });
  expect(actions(calls)).toEqual([]);
});

test("passengers can't use the keys", async ({ page, remote, calls }) => {
  await send(page, vehicleMessage({}, false));
  await key(remote, "Stop matrix front").click({ force: true });
  expect(actions(calls)).toEqual([]);
});

test.describe("buttons.json", () => {
  test.use({
    buttons: {
      label: "MY REMOTE",
      keys: { optical: 2, alleyRight: "^stop voor$", takedown: "(" },
    },
  });

  test("maps keys by number or name, and sets the label", async ({
    remote,
    calls,
  }) => {
    await expect(remote.getByText("MY REMOTE")).toBeVisible();

    await key(remote, "Optical signals").click();
    await key(remote, "Alley light right").click();
    await expect
      .poll(() => actions(calls))
      .toEqual([
        { type: "stage", number: 2 },
        { type: "stage", number: 3 },
      ]);

    // an invalid pattern just leaves the key without a stage
    await expect(key(remote, "Takedown lights")).toBeDisabled();
  });
});
