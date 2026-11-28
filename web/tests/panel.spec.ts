import { actions, expect, send, test, vehicle } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await send(page, vehicle());
  await send(page, { type: "panel", open: true });
});

test("opens and closes with Esc", async ({ page, calls }) => {
  const panel = page.getByRole("dialog", { name: "Emergency lights" });
  await expect(panel).toBeVisible();

  await page.keyboard.press("Escape");
  await expect.poll(() => calls.map((call) => call.event)).toContain("close");

  // Lua answers by closing it
  await send(page, { type: "panel", open: false });
  await expect(panel).toHaveCount(0);
});

test("the close button asks Lua to close", async ({ page, calls }) => {
  await page.getByRole("button", { name: "Close" }).click();
  await expect.poll(() => calls.map((call) => call.event)).toContain("close");
});

test("toggles stages", async ({ page, calls }) => {
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("button", { name: /Primary/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await panel.getByRole("button", { name: /Secondary/ }).click();
  await panel.getByRole("button", { name: /Scene lights/ }).click();

  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "stage", number: 2 },
      { type: "stage", number: 4 },
    ]);
});

test("chooses siren tones, only the allowed ones", async ({ page, calls }) => {
  const tones = page.getByRole("group", { name: "Siren tone" });
  await expect(tones.getByRole("button")).toHaveText(["Off", "1", "2", "3"]);

  await tones.getByRole("button", { name: "3" }).click();
  await tones.getByRole("button", { name: "Off" }).click();

  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "siren", tone: 3 },
      { type: "siren", tone: 0 },
    ]);
});

test("explains that the siren needs stage 1", async ({ page }) => {
  await expect(page.getByText("Turn on stage 1 to use the siren.")).toHaveCount(
    0,
  );

  const stages = [
    { number: 1, name: "Primary", key: "Q", on: false, isEmergency: true },
  ];
  await send(page, vehicle({ view: { stages } }));
  await expect(
    page.getByText("Turn on stage 1 to use the siren."),
  ).toBeVisible();

  await send(page, vehicle({ view: { stages, sirenNeedsStage: false } }));
  await expect(page.getByText("Turn on stage 1 to use the siren.")).toHaveCount(
    0,
  );
});

test("toggles flashing high beams", async ({ page, calls }) => {
  const toggle = page.getByRole("switch", { name: "Flashing high beams" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  await toggle.click();
  await expect.poll(() => actions(calls)).toEqual([{ type: "highBeam" }]);
});

test("the horn sounds while held", async ({ page, calls }) => {
  const horn = page.getByRole("button", { name: "Horn" });

  await horn.hover();
  await page.mouse.down();
  await expect
    .poll(() => actions(calls))
    .toEqual([{ type: "horn", down: true }]);

  await page.mouse.up();
  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "horn", down: true },
      { type: "horn", down: false },
    ]);
});

test("the horn stops when the pointer leaves the button", async ({
  page,
  calls,
}) => {
  await page.getByRole("button", { name: "Horn" }).hover();
  await page.mouse.down();
  await page.mouse.move(0, 0);

  await expect
    .poll(() => actions(calls))
    .toEqual([
      { type: "horn", down: true },
      { type: "horn", down: false },
    ]);
});

test("no horn button when the VCF doesn't allow it", async ({ page }) => {
  await send(page, vehicle({ view: { hornAllowed: false } }));
  await expect(page.getByRole("button", { name: "Horn" })).toHaveCount(0);
});

test("passengers see the state but can't change it", async ({
  page,
  calls,
}) => {
  await send(page, vehicle({ canControl: false }));

  await expect(
    page.getByText("Only the driver can control the lights."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Secondary/ })).toBeDisabled();
  await expect(
    page.getByRole("group", { name: "Siren tone" }).getByRole("button").first(),
  ).toBeDisabled();
  expect(actions(calls)).toEqual([]);
});

test("closes by itself when leaving the vehicle", async ({ page }) => {
  await send(page, { type: "vehicle", view: null });
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // and doesn't open without a vehicle
  await send(page, { type: "panel", open: true });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("says when stage names aren't available", async ({ page }) => {
  await send(page, vehicle({ view: { detailed: false } }));
  await expect(page.getByRole("dialog")).toContainText("basic mode");
});
