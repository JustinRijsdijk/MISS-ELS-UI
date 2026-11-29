import { describe, expect, it, vi } from "vitest";
import { connect, type WindowLike } from "../src";

type Listener = (event: MessageEvent) => void;

/** A theme window inside the host page: its parent records what it gets. */
const setup = (inHost = true) => {
  const listeners = new Set<Listener>();
  const sent: { message: unknown }[] = [];

  const parent = {
    postMessage: (message: unknown) => sent.push({ message }),
  };

  const win: WindowLike = {
    parent: undefined as unknown,
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  win.parent = inHost ? parent : win;

  /** a message arriving at the theme window */
  const deliver = (data: unknown, source: unknown = parent) =>
    listeners.forEach((listener) => listener({ data, source } as MessageEvent));

  return { win, parent, sent, deliver, listeners };
};

describe("inside the host", () => {
  it("says ready on connect, through the host", () => {
    const { win, sent } = setup();
    connect({ window: win });

    expect(sent).toHaveLength(1);
    expect(sent[0]!.message).toMatchObject({
      source: "miss-els-ui",
      event: "ready",
      data: {},
    });
  });

  it("actions go through the host and resolve with Lua's answer", async () => {
    const { win, sent, deliver } = setup();
    const els = connect({ window: win, autoReady: false });

    const answer = els.toggleStage(2);
    const request = sent[0]!.message as {
      id: number;
      event: string;
      data: unknown;
    };
    expect(request).toMatchObject({
      event: "action",
      data: { type: "stage", number: 2 },
    });

    deliver({ source: "miss-els-ui", id: request.id, response: { ok: true } });
    await expect(answer).resolves.toEqual({ ok: true });
  });

  it("every shorthand sends the right action", () => {
    const { win, sent } = setup();
    const els = connect({ window: win, autoReady: false });

    void els.setSiren(3);
    void els.toggleHighBeam();
    void els.horn(true);
    void els.closePanel();

    expect(
      sent.map(
        ({ message }) => (message as { data: unknown; event: string }).data,
      ),
    ).toEqual([
      { type: "siren", tone: 3 },
      { type: "highBeam" },
      { type: "horn", down: true },
      {},
    ]);
    expect((sent[3]!.message as { event: string }).event).toBe("close");
  });

  it("keeps the state up to date and tells subscribers", () => {
    const { win, deliver } = setup();
    const els = connect({ window: win, autoReady: false });
    const seen: (string | undefined)[] = [];

    els.subscribe((state) => seen.push(state.vehicle?.stages[0]?.name));
    deliver({
      type: "vehicle",
      canControl: true,
      view: { stages: [{ number: 1, name: "Primary", on: true }] },
    });

    expect(seen).toEqual([undefined, "Primary"]);
    expect(els.state.canControl).toBe(true);
  });

  it("ignores messages that don't come from the host", () => {
    const { win, deliver } = setup();
    const els = connect({ window: win, autoReady: false });

    deliver({ type: "panel", open: true }, {});
    deliver({ type: "vehicle", view: { stages: [] } }, { not: "the host" });
    expect(els.state.vehicle).toBeNull();
  });

  it("gives up waiting after the timeout", async () => {
    vi.useFakeTimers();
    const { win } = setup();
    const els = connect({ window: win, autoReady: false, timeout: 100 });

    const answer = els.toggleHighBeam();
    vi.advanceTimersByTime(150);
    await expect(answer).resolves.toBeNull();
    vi.useRealTimers();
  });

  it("disconnect stops listening and answers pending calls", async () => {
    const { win, listeners } = setup();
    const els = connect({ window: win, autoReady: false });

    const answer = els.toggleHighBeam();
    els.disconnect();
    await expect(answer).resolves.toBeNull();
    expect(listeners.size).toBe(0);
  });
});

describe("on its own (development)", () => {
  it("calls the NUI callbacks with fetch", async () => {
    const { win } = setup(false);
    const fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true })));
    const els = connect({ window: win, autoReady: false, fetch });

    await expect(els.setSiren(1)).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      "https://miss-els-ui/action",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ type: "siren", tone: 1 }),
      }),
    );
  });

  it("resolves with null when nobody answers", async () => {
    const { win } = setup(false);
    const fetch = vi.fn(async () => {
      throw new Error("offline");
    });
    const els = connect({ window: win, autoReady: false, fetch });

    await expect(els.ready()).resolves.toBeNull();
  });

  it("receive() applies a message by hand, for demos", () => {
    const { win } = setup(false);
    const els = connect({ window: win, autoReady: false, fetch: vi.fn() });

    els.receive({
      type: "settings",
      showHud: false,
      position: "top-left",
      scale: 1,
    });
    expect(els.state.settings.showHud).toBe(false);
  });
});
