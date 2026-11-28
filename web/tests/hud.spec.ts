import { expect, send, test, vehicle } from "./fixtures";

test("tells Lua it is ready, and shows nothing outside an ELS vehicle", async ({
  page,
  calls,
}) => {
  await expect.poll(() => calls.map((call) => call.event)).toContain("ready");
  await expect(page.getByTestId("hud")).toHaveCount(0);

  // the page must stay transparent over the game
  const background = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(background).toBe("rgba(0, 0, 0, 0)");
});

test("shows the stages with their keys and state", async ({ page }) => {
  await send(page, vehicle());
  const hud = page.getByTestId("hud");

  await expect(hud).toBeVisible();
  await expect(hud.getByRole("listitem")).toHaveCount(4);
  await expect(hud.getByRole("listitem").nth(0)).toContainText("Primary");
  await expect(hud.getByRole("listitem").nth(0)).toHaveAttribute(
    "data-on",
    "true",
  );
  await expect(hud.getByRole("listitem").nth(1)).toHaveAttribute(
    "data-on",
    "false",
  );
  await expect(hud.getByTitle("Key Q")).toBeVisible();
  // stage 4 has no key: players bind it themselves
  await expect(
    hud
      .getByRole("listitem")
      .nth(3)
      .getByTitle(/No key bound/),
  ).toBeVisible();
});

test("shows the siren, high beams, horn and indicators", async ({ page }) => {
  await send(
    page,
    vehicle({
      view: { siren: 2, horn: true, highBeam: false },
      indicators: { left: true, right: false },
    }),
  );
  const hud = page.getByTestId("hud");

  await expect(hud.getByTestId("siren")).toHaveText("Siren 2");
  await expect(hud.getByTitle("Horn")).toBeVisible();
  await expect(hud.getByTitle("Flashing high beams off")).toBeVisible();
  await expect(hud.getByLabel("Left indicator on")).toBeVisible();
  await expect(hud.getByLabel("Right indicator off")).toBeVisible();
});

test("updates live and hides when leaving the vehicle", async ({ page }) => {
  await send(page, vehicle());
  await expect(page.getByTestId("siren")).toHaveText("Siren off");

  await send(page, vehicle({ view: { siren: 1 } }));
  await expect(page.getByTestId("siren")).toHaveText("Siren 1");

  await send(page, { type: "vehicle", view: null });
  await expect(page.getByTestId("hud")).toHaveCount(0);
});

test("accepts empty Lua tables encoded as objects", async ({ page }) => {
  // json.encode({}) in Lua gives {} instead of []
  await send(page, vehicle({ view: { stages: {}, sirens: {} } }));

  await expect(page.getByTestId("hud")).toContainText("No light stages yet.");
});

test("stage names are shown as text, never as HTML", async ({ page }) => {
  await send(
    page,
    vehicle({
      view: {
        stages: [
          {
            number: 1,
            name: "<img src=x onerror=alert(1)>",
            key: "Q",
            on: false,
            isEmergency: true,
          },
        ],
      },
    }),
  );

  await expect(page.getByTestId("hud")).toContainText(
    "<img src=x onerror=alert(1)>",
  );
  await expect(page.getByTestId("hud").locator("img")).toHaveCount(0);
});

test("settings: position, scale and hiding the HUD", async ({ page }) => {
  await send(page, vehicle());
  await send(page, {
    type: "settings",
    showHud: true,
    position: "top-left",
    scale: 1.5,
  });

  const hud = page.getByTestId("hud");
  const box = await hud.boundingBox();
  expect(box!.x).toBeLessThan(100);
  expect(box!.y).toBeLessThan(100);
  await expect(hud).toHaveCSS("transform", "matrix(1.5, 0, 0, 1.5, 0, 0)");

  await send(page, {
    type: "settings",
    showHud: false,
    position: "top-left",
    scale: 1,
  });
  await expect(hud).toHaveCount(0);
});

test("ignores unknown settings values", async ({ page }) => {
  await send(page, vehicle());
  await send(page, {
    type: "settings",
    showHud: true,
    position: "middle",
    scale: -4,
  });

  const box = await page.getByTestId("hud").boundingBox();
  // falls back to bottom-right at normal size
  expect(box!.x).toBeGreaterThan(1500);
  await expect(page.getByTestId("hud")).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 0, 0)",
  );
});
