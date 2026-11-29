import { readFileSync } from "node:fs";
import { test as base, expect, type Frame, type Page } from "@playwright/test";
import { vehicle } from "./fixtures";

type Call = { event: string; data: unknown };

/** The host page as FiveM loads it, with every NUI callback recorded. */
const test = base.extend<{ calls: Call[] }>({
  calls: [
    async ({ page }, use) => {
      const calls: Call[] = [];
      await page.route("https://miss-els-ui/**", async (route) => {
        const event = new URL(route.request().url()).pathname.slice(1);
        calls.push({ event, data: route.request().postDataJSON() });
        await route.fulfill({ json: { ok: true, event } });
      });
      await page.goto("html/index.html");
      await use(calls);
    },
    { auto: true },
  ],
});

/** A message from Lua (SendNUIMessage) to the host page. */
const send = (page: Page, message: unknown) =>
  page.evaluate((data) => window.postMessage(data, "*"), message);

const themeFrame = async (page: Page, name: string): Promise<Frame> => {
  await expect(page.locator("#theme")).toHaveAttribute(
    "src",
    `../themes/${name}/index.html`,
  );
  // the iframe navigates right after its src changes
  const url = new RegExp(`/themes/${name}/index.html$`);
  await expect.poll(() => page.frame({ url }) !== null).toBe(true);
  return page.frame({ url })!;
};

const events = (calls: Call[]) => calls.map((call) => call.event);

test("asks Lua for the theme, then loads it", async ({ page, calls }) => {
  await expect.poll(() => events(calls)).toContain("hostReady");

  await send(page, { type: "host:theme", name: "default" });
  await themeFrame(page, "default");

  // the theme's own 'ready' reaches Lua through the host
  await expect.poll(() => events(calls)).toContain("ready");
});

test("passes Lua's messages to the theme", async ({ page }) => {
  await send(page, { type: "host:theme", name: "default" });
  const frame = await themeFrame(page, "default");
  await expect.poll(async () => frame.url()).toContain("default");

  await send(page, vehicle());
  await expect(frame.getByTestId("hud")).toContainText("Primary");
});

test("relays the theme's actions to Lua", async ({ page, calls }) => {
  await send(page, { type: "host:theme", name: "default" });
  const frame = await themeFrame(page, "default");
  await expect.poll(() => events(calls)).toContain("ready");

  await send(page, vehicle());
  await send(page, { type: "panel", open: true });
  await frame.getByRole("button", { name: /Secondary/ }).click();

  await expect
    .poll(() =>
      calls.filter((call) => call.event === "action").map((call) => call.data),
    )
    .toEqual([{ type: "stage", number: 2 }]);
});

test("switches themes, e.g. per vehicle or on the player's request", async ({
  page,
  calls,
}) => {
  await send(page, { type: "host:theme", name: "default" });
  await themeFrame(page, "default");
  await expect.poll(() => events(calls)).toContain("ready");

  await send(page, { type: "host:theme", name: "minimal" });
  const minimal = await themeFrame(page, "minimal");
  await expect
    .poll(() => events(calls).filter((event) => event === "ready").length)
    .toBe(2);

  // the plain HTML theme works through the same protocol
  await send(page, vehicle());
  await expect(
    minimal.getByRole("button", { name: "Q Primary" }),
  ).toHaveAttribute("aria-pressed", "true");

  await send(page, { type: "panel", open: true });
  await minimal.getByRole("button", { name: "2", exact: true }).click();
  await expect
    .poll(() =>
      calls.filter((call) => call.event === "action").map((call) => call.data),
    )
    .toEqual([{ type: "siren", tone: 2 }]);
});

test("refuses theme names that aren't folder names", async ({ page }) => {
  await send(page, { type: "host:theme", name: "default" });
  await themeFrame(page, "default");

  await send(page, { type: "host:theme", name: "../html" });
  await expect(page.locator("#theme")).not.toHaveAttribute("src", /.+/);
});

test("only relays the events a theme may use", async ({ page, calls }) => {
  await send(page, { type: "host:theme", name: "minimal" });
  const frame = await themeFrame(page, "minimal");
  await expect.poll(() => events(calls)).toContain("ready");

  await frame.evaluate(() => {
    window.parent.postMessage(
      { source: "miss-els-ui", id: 99, event: "hostReady" },
      "*",
    );
    window.parent.postMessage(
      { source: "miss-els-ui", id: 98, event: "anything" },
      "*",
    );
    window.parent.postMessage(
      { source: "miss-els-ui", id: 97, event: "close" },
      "*",
    );
  });

  await expect.poll(() => events(calls)).toContain("close");
  expect(events(calls).filter((event) => event === "hostReady")).toHaveLength(
    1,
  );
  expect(events(calls)).not.toContain("anything");
});

test("Lua's host messages never reach the theme", async ({ page }) => {
  await send(page, { type: "host:theme", name: "default" });
  const frame = await themeFrame(page, "default");

  await frame.evaluate(() => {
    (window as unknown as { seen: unknown[] }).seen = [];
    window.addEventListener("message", (event) =>
      (window as unknown as { seen: unknown[] }).seen.push(event.data),
    );
  });
  await send(page, { type: "host:theme", name: "default" });
  await send(page, { type: "panel", open: false });

  // only Lua's messages (with a type); the host's replies to the theme's own
  // calls ({ source, id, response }) are part of the protocol
  await expect
    .poll(() =>
      frame.evaluate(() =>
        (window as unknown as { seen: { type?: string }[] }).seen
          .filter((message) => message?.type)
          .map((message) => message.type),
      ),
    )
    .toEqual(["panel"]);
});

test.describe("themes that are their own resource", () => {
  const url = "https://cfx-nui-My-Theme/dist/index.html";

  test.beforeEach(async ({ page }) => {
    // stands in for NUI serving another resource's files
    const minimal = readFileSync(
      new URL("../../themes/minimal/index.html", import.meta.url),
      "utf8",
    );
    await page.route("https://cfx-nui-my-theme/**", (route) =>
      route.fulfill({ contentType: "text/html", body: minimal }),
    );
  });

  test("loads from the resource and talks through the host", async ({
    page,
    calls,
  }) => {
    await send(page, { type: "host:theme", name: "my-theme", url });

    await expect(page.locator("#theme")).toHaveAttribute("src", url);
    await expect.poll(() => events(calls)).toContain("ready");

    const frame = page.frame({ url: /cfx-nui-my-theme/i })!;
    await send(page, vehicle());
    await send(page, { type: "panel", open: true });
    await frame.getByRole("button", { name: "Q Primary" }).click();

    await expect
      .poll(() =>
        calls
          .filter((call) => call.event === "action")
          .map((call) => call.data),
      )
      .toEqual([{ type: "stage", number: 1 }]);
  });

  test("refuses pages that aren't a theme", async ({ page }) => {
    await send(page, { type: "host:theme", name: "default" });
    await themeFrame(page, "default");

    for (const bad of [
      "https://example.com/index.html",
      "https://cfx-nui-x/../other/index.html",
      "../themes/../html/index.html",
      "javascript:alert(1)",
      "https://cfx-nui-x/page.php",
    ]) {
      await send(page, { type: "host:theme", name: "bad", url: bad });
      await expect(page.locator("#theme")).not.toHaveAttribute("src", /.+/);
      // back to a valid theme, so the next check starts from a loaded one
      await send(page, { type: "host:theme", name: "default" });
      await themeFrame(page, "default");
    }
  });
});
