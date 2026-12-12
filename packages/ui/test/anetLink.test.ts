import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxDevice,
  ANetInboxMessage,
  ANetInboxPanel,
} from "@anet-one/services";
import { answerFeedbackOf, describeAsk, sortAsksForDisplay } from "@/anet-link/domain/asks.js";
import {
  buildConversations,
  buildRecipients,
  checkDraft,
} from "@/anet-link/domain/conversations.js";
import {
  deviceKindOf,
  lastSeenOf,
  shortAid,
  sortDevicesForDisplay,
} from "@/anet-link/domain/devices.js";
import { firstPollDelay, pollingClassOf, pollingPlanOf } from "@/anet-link/domain/polling.js";
import {
  ANET_OVERVIEW_SECTION,
  currentANetPageSection,
  isANetPageSectionId,
} from "@/anet-link/domain/sections.js";
import {
  addANetPageOpenListener,
  getANetPageSection,
  requestANetPageOpen,
  selectANetPageSection,
} from "@/anet-link/app/anetPageNavigation.js";
import { INITIAL_ANET_VIEW_STATE, reduceANetView } from "@/anet-link/domain/state.js";

/* ANet 页的界面逻辑（specs/anet-inbox-link.md）：轮询档位、应答归约、请求操作、会话分组与设备。 */

const NOW = 1_765_000_000;

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "ask-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: NOW - 10,
    text: "Delete the build folder?",
    title: null,
    agent: "builder",
    thread: null,
    type: "approval",
    risk: 0,
    highRisk: false,
    category: null,
    expires: NOW + 300,
    options: ["Allow", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: [],
    form: null,
    free: 0,
    multi: null,
    questions: [],
    taskId: null,
    src: null,
    ...overrides,
  };
}

function message(overrides: Partial<ANetInboxMessage> & { id: string }): ANetInboxMessage {
  return {
    kind: "text",
    direction: "in",
    peer: null,
    inbox: "",
    inboxName: null,
    at: NOW,
    received: NOW,
    text: "Hello",
    title: null,
    agent: null,
    thread: null,
    replyTo: null,
    progress: null,
    priority: null,
    ...overrides,
  };
}

function panel(overrides: Partial<ANetInboxPanel> = {}): ANetInboxPanel {
  return {
    seq: 1,
    inboxName: "Desk",
    asks: [],
    recent: [],
    messages: [],
    upstreams: [],
    ...overrides,
  };
}

function device(overrides: Partial<ANetInboxDevice> & { aid: string }): ANetInboxDevice {
  return {
    kind: "card",
    name: "Card",
    added: NOW - 1000,
    lastSeen: null,
    registeredBy: null,
    maxRisk: 1,
    ...overrides,
  };
}

describe("polling", () => {
  it("reads everything while visible and connected, status only while offline", () => {
    expect(pollingPlanOf(pollingClassOf({ visible: true, connection: "checking" }))).toEqual({
      status: 10_000,
      devices: 10_000,
      panel: 2_000,
    });
    expect(pollingClassOf({ visible: true, connection: "connected" })).toBe("online");
    for (const connection of ["not-installed", "unavailable"] as const) {
      expect(pollingPlanOf(pollingClassOf({ visible: true, connection }))).toEqual({
        status: 10_000,
        devices: null,
        panel: null,
      });
    }
  });

  it("stops when hidden or unsupported", () => {
    const none = { status: null, devices: null, panel: null };
    expect(pollingPlanOf(pollingClassOf({ visible: false, connection: "connected" }))).toEqual(
      none,
    );
    expect(pollingPlanOf(pollingClassOf({ visible: true, connection: "unsupported" }))).toEqual(
      none,
    );
  });

  it("reads at once when due, otherwise waits for the rest of the interval", () => {
    expect(firstPollDelay({ intervalMs: 2_000, lastSettledAt: null, now: 5_000 })).toBe(0);
    expect(firstPollDelay({ intervalMs: 2_000, lastSettledAt: 1_000, now: 5_000 })).toBe(0);
    expect(firstPollDelay({ intervalMs: 10_000, lastSettledAt: 1_000, now: 5_000 })).toBe(6_000);
    // 时钟回拨时不超过一个间隔。
    expect(firstPollDelay({ intervalMs: 2_000, lastSettledAt: 9_000, now: 5_000 })).toBe(2_000);
  });
});

describe("view state", () => {
  const identity = {
    aid: "node",
    name: "Desk",
    version: "0.1.0",
    nodeUp: true,
    nodeVersion: null,
    pendingAsks: 0,
    devices: 0,
  };

  it("goes online with data and keeps the same object for unchanged replies", () => {
    const online = reduceANetView(INITIAL_ANET_VIEW_STATE, {
      type: "status",
      reply: { state: "connected", inbox: identity },
    });
    expect(online).toMatchObject({ connection: "connected", identity, devices: null });
    const again = reduceANetView(online, {
      type: "status",
      reply: { state: "connected", inbox: { ...identity } },
    });
    expect(again).toBe(online);
    const withPanel = reduceANetView(online, {
      type: "panel",
      reply: { state: "connected", panel: panel() },
    });
    expect(withPanel.panel).toEqual(panel());
    expect(withPanel.identity).toBe(identity);
  });

  it("clears data when the Inbox goes away", () => {
    const online = reduceANetView(INITIAL_ANET_VIEW_STATE, {
      type: "devices",
      reply: { state: "connected", devices: [device({ aid: "card-1" })] },
    });
    const offline = reduceANetView(online, {
      type: "panel",
      reply: { state: "unavailable", reason: "timeout", detail: "no reply" },
    });
    expect(offline).toEqual({
      connection: "unavailable",
      offline: { state: "unavailable", reason: "timeout", detail: "no reply" },
      identity: null,
      devices: null,
      panel: null,
    });
    expect(
      reduceANetView(offline, {
        type: "offline",
        offline: { state: "unavailable", reason: "timeout", detail: "no reply" },
      }),
    ).toBe(offline);
    expect(
      reduceANetView(offline, { type: "status", reply: { state: "not-installed" } }).connection,
    ).toBe("not-installed");
  });
});

describe("pending approvals", () => {
  it("offers Allow and Deny on an approval", () => {
    expect(describeAsk(ask(), NOW)).toEqual({
      phase: "open",
      riskLevel: "low",
      actions: [
        { kind: "allow", choice: 0, confirm: false },
        { kind: "deny", choice: 1 },
      ],
      outcome: null,
      allowElsewhere: false,
      lowRiskOnly: false,
      peer: false,
    });
  });

  it("asks for confirmation before allowing a high-risk request", () => {
    const view = describeAsk(ask({ risk: 2, highRisk: true }), NOW);
    expect(view.riskLevel).toBe("high");
    expect(view.actions[0]).toEqual({ kind: "allow", choice: 0, confirm: true });
    expect(view.actions[1]).toEqual({ kind: "deny", choice: 1 });
  });

  it("offers each option of a choice, with the deny option as Deny", () => {
    const view = describeAsk(
      ask({ type: "choice", risk: 1, options: ["Staging", "Production", "Cancel"], deny: 2 }),
      NOW,
    );
    expect(view.riskLevel).toBe("medium");
    expect(view.actions).toEqual([
      { kind: "option", choice: 0, label: "Staging", confirm: false },
      { kind: "option", choice: 1, label: "Production", confirm: false },
      { kind: "deny", choice: 2 },
    ]);
  });

  it("offers only Deny for requests answered on a phone", () => {
    expect(describeAsk(ask({ type: "context" }), NOW).actions).toEqual([
      { kind: "deny", choice: 1 },
    ]);
  });

  it("offers nothing once expired, answering or decided", () => {
    expect(describeAsk(ask({ expires: NOW - 1 }), NOW)).toMatchObject({
      phase: "expired",
      actions: [],
      outcome: { kind: "expired" },
    });
    expect(describeAsk(ask({ state: "answering" }), NOW)).toMatchObject({
      phase: "answering",
      actions: [],
    });
    expect(
      describeAsk(
        ask({
          state: "closed",
          verdict: { accepted: null, reason: "closed", by: "Phone", choice: 0, error: null },
        }),
        NOW,
      ),
    ).toMatchObject({ phase: "decided", outcome: { kind: "closed", by: "Phone" } });
    expect(describeAsk(ask({ state: "answered" }), NOW).outcome).toEqual({ kind: "answered" });
  });

  it("asks for a new answer when delivery failed", () => {
    const view = describeAsk(
      ask({ verdict: { accepted: null, reason: null, by: null, choice: null, error: "offline" } }),
      NOW,
    );
    expect(view.phase).toBe("open");
    expect(view.outcome).toEqual({ kind: "delivery-failed" });
    expect(view.actions).toHaveLength(2);
  });

  it("lists open requests first, higher risk and earlier expiry first", () => {
    const sorted = sortAsksForDisplay(
      [
        ask({ id: "decided", state: "answered", risk: 2 }),
        ask({ id: "late", expires: NOW + 900 }),
        ask({ id: "high", risk: 2, highRisk: true, expires: NOW + 600 }),
        ask({ id: "soon", expires: NOW + 60 }),
      ],
      NOW,
    );
    expect(sorted.map((item) => item.id)).toEqual(["high", "soon", "late", "decided"]);
  });

  it("explains refused and queued answers", () => {
    const from = { inboxName: "Office" };
    expect(answerFeedbackOf({ outcome: "accepted", reason: null, by: null }, from)).toBeNull();
    expect(answerFeedbackOf({ outcome: "queued", reason: null, by: null }, from)).toEqual({
      id: "anetLink.answer.queued",
      values: { inbox: "Office" },
    });
    expect(answerFeedbackOf({ outcome: "refused", reason: "closed", by: "Card" }, from)).toEqual({
      id: "anetLink.answer.closedBy",
      values: { device: "Card" },
    });
    expect(answerFeedbackOf({ outcome: "refused", reason: "needs_hold", by: null }, from)).toEqual({
      id: "anetLink.answer.needsConfirmation",
    });
    expect(answerFeedbackOf({ outcome: "refused", reason: "busy", by: null }, from)).toEqual({
      id: "anetLink.answer.refused",
      values: { reason: "busy" },
    });
  });
});

describe("conversations", () => {
  const upstream = { aid: "up.agentnetwork.org.cn", name: "Office", peer: false };

  it("groups local messages by thread and adds one conversation per upstream Inbox", () => {
    const conversations = buildConversations({
      panel: panel({
        upstreams: [upstream],
        messages: [
          message({ id: "m1", thread: "agent", peer: "card-1", received: NOW - 50 }),
          message({
            id: "m2",
            thread: "agent",
            direction: "out",
            kind: "notice",
            agent: "builder",
            text: "Build passed",
            received: NOW - 40,
          }),
          message({ id: "m3", thread: "agent", direction: "in", kind: "answer", text: "0" }),
          message({ id: "m4", thread: "other", peer: "node", received: NOW - 100 }),
        ],
        recent: [
          message({
            id: "r1",
            inbox: upstream.aid,
            inboxName: "Office",
            direction: "in",
            peer: upstream.aid,
            kind: "notice",
            text: "Backup done",
            received: NOW - 5,
          }),
        ],
      }),
      devices: [device({ aid: "card-1", name: "My card" })],
      selfAid: "node",
    });
    expect(conversations.map((item) => [item.key, item.title, item.entries.length])).toEqual([
      ["upstream:up.agentnetwork.org.cn", "Office", 1],
      ["local:agent", "builder", 2],
      ["local:other", "other", 1],
    ]);
    const local = conversations[1]!;
    expect(local.entries.map((entry) => [entry.from, entry.author, entry.text])).toEqual([
      ["owner", "My card", "Hello"],
      ["agent", "builder", "Build passed"],
    ]);
    // 本人在这台电脑上发出的消息不标作者。
    expect(conversations[2]!.entries[0]).toMatchObject({ from: "owner", author: null });
    expect(conversations[0]!.entries[0]).toMatchObject({ from: "agent", author: "Office" });
  });

  it("offers the local agent, each upstream agent and all devices as recipients", () => {
    expect(
      buildRecipients(panel({ upstreams: [upstream] })).map((option) => [
        option.key,
        option.target,
        option.recipient,
      ]),
    ).toEqual([
      ["agent:", "local-agent", { kind: "agent", inbox: "" }],
      ["agent:up.agentnetwork.org.cn", "upstream-agent", { kind: "agent", inbox: upstream.aid }],
      ["devices", "devices", { kind: "devices" }],
    ]);
  });

  it("checks the draft length in characters", () => {
    expect(checkDraft("   ")).toEqual({ ok: false, reason: "empty" });
    expect(checkDraft(` ${"字".repeat(4000)} `)).toEqual({ ok: true, text: "字".repeat(4000) });
    expect(checkDraft("字".repeat(4001))).toEqual({ ok: false, reason: "too-long" });
  });
});

describe("devices", () => {
  it("maps kinds and orders by last contact", () => {
    expect(["card", "phone", "desktop", "registrar", "watch"].map(deviceKindOf)).toEqual([
      "card",
      "phone",
      "desktop",
      "registrar",
      "other",
    ]);
    const sorted = sortDevicesForDisplay([
      device({ aid: "never", name: "A" }),
      device({ aid: "old", name: "B", lastSeen: NOW - 3600 }),
      device({ aid: "new", name: "C", lastSeen: NOW - 5 }),
    ]);
    expect(sorted.map((item) => item.aid)).toEqual(["new", "old", "never"]);
  });

  it("describes the last contact", () => {
    expect(lastSeenOf(null, NOW)).toEqual({ kind: "never" });
    expect(lastSeenOf(NOW - 59, NOW)).toEqual({ kind: "just-now" });
    expect(lastSeenOf(NOW - 120, NOW)).toEqual({ kind: "at", timestampMs: (NOW - 120) * 1000 });
  });

  it("shortens long AIDs only", () => {
    expect(shortAid("short.aid")).toBe("short.aid");
    expect(shortAid("abcdefghijklmnopqrstuvwxyz.example")).toBe("abcdefghijkl…xample");
  });
});

describe("page sections", () => {
  afterEach(() => {
    selectANetPageSection(ANET_OVERVIEW_SECTION);
    vi.unstubAllGlobals();
  });

  it("shows the chosen section only where the window offers it", () => {
    const available = ["services", "models", "components"];
    expect(currentANetPageSection("components", available)).toBe("components");
    // 手机没有组件分区：显示概览，而不是空分区。
    expect(currentANetPageSection("components", ["services", "models"])).toBe(
      ANET_OVERVIEW_SECTION,
    );
    expect(currentANetPageSection(ANET_OVERVIEW_SECTION, [])).toBe(ANET_OVERVIEW_SECTION);
  });

  it("accepts only well-formed section identifiers", () => {
    expect(["overview", "services", "models", "components"].every(isANetPageSectionId)).toBe(true);
    expect(
      ["", "Components", "../x", "a b", "x".repeat(33), 3, null].some(isANetPageSectionId),
    ).toBe(false);
  });

  it("keeps the selection for the window session and ignores invalid requests", () => {
    selectANetPageSection("models");
    expect(getANetPageSection()).toBe("models");
    selectANetPageSection("Not A Section");
    expect(getANetPageSection()).toBe("models");
  });

  it("opens the page at a requested section", () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    const opened: string[] = [];
    const stop = addANetPageOpenListener(() => opened.push(getANetPageSection()));
    requestANetPageOpen("components");
    // 无效的分区只打开页面，保留原来的选择。
    requestANetPageOpen("../services");
    requestANetPageOpen();
    stop();
    requestANetPageOpen("services");
    expect(opened).toEqual(["components", "components", "components"]);
    expect(getANetPageSection()).toBe("services");
  });
});
