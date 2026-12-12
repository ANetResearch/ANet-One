import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import {
  ANetInboxApiError,
  ANetInboxTransportError,
  type ANetInboxClient,
} from "../src/anet-inbox/inboxClient.js";
import type { WirePanel, WireStatus, WireStoredMessage } from "../src/anet-inbox/inboxWire.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Host 侧 ANet Inbox 服务（specs/anet-inbox-link.md）：未安装时不连接、不记日志；
   应答映射；回答与发送的结果；输入校验；不可用原因变化时只记一次日志。 */

const SOCKET = "/inbox/run/inbox.sock";

const STATUS: WireStatus = {
  aid: "node.agentnetwork.org.cn",
  name: "Desk",
  version: "0.1.0",
  devices: [],
  pending: [{}, {}],
  node_up: true,
  node_version: "0.3.9",
};

const LOCAL_ASK = {
  id: "ask-1",
  inbox: "",
  inbox_name: "Desk",
  state: "waiting",
  received: 1_765_000_000,
  message: {
    id: "ask-1",
    kind: "ask",
    at: 1_765_000_000,
    text: "Delete the build folder?",
    agent: "builder",
    thread: "",
    ask: {
      type: "approval",
      risk: 1,
      kind: "p0raw",
      expires: 1_765_000_300,
      options: ["Allow", "Deny"],
      deny: 1,
      detail: "rm -rf build",
    },
  },
};

const UPSTREAM_NOTICE = {
  id: "n-1",
  inbox: "up.agentnetwork.org.cn",
  inbox_name: "Office",
  state: "unread",
  received: 1_765_000_010,
  message: { id: "n-1", kind: "notice", at: 1_765_000_009, text: "Backup done" },
};

const OWNER_QUESTION = {
  ...UPSTREAM_NOTICE,
  id: "s-1",
  message: { id: "s-1", kind: "sent", at: 1_765_000_020, text: "Status?" },
};

const PANEL: WirePanel = {
  seq: 4,
  name: "Desk",
  asks: [LOCAL_ASK, { ...UPSTREAM_NOTICE, id: "not-an-ask" }],
  recent: [UPSTREAM_NOTICE, OWNER_QUESTION],
  inboxes: [{ aid: "up.agentnetwork.org.cn", name: "Office" }],
};

const STORED: WireStoredMessage[] = [
  {
    peer: "card-1",
    dir: "in",
    received: 1_765_000_030,
    message: { id: "m-1", kind: "text", at: 1_765_000_029, text: "Hello", thread: "agent" },
  },
  {
    dir: "out",
    received: 1_765_000_040,
    message: {
      id: "m-2",
      kind: "status",
      at: 1_765_000_040,
      thread: "agent",
      status: { state: "running", step: "" },
    },
  },
];

function fakeLogger() {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } satisfies ServiceLogger;
}

function fakeClient(overrides: Partial<ANetInboxClient> = {}): ANetInboxClient {
  return {
    status: vi.fn(async () => STATUS),
    devices: vi.fn(async () => []),
    panel: vi.fn(async () => PANEL),
    messages: vi.fn(async () => STORED),
    answer: vi.fn(async () => ({ id: "ask-1", state: "answered", accepted: true })),
    send: vi.fn(async () => ({ id: "m-9" })),
    notify: vi.fn(async () => ({ id: "n-9", devices: 2 })),
    ...overrides,
  };
}

function serviceWith(client: ANetInboxClient, logger = fakeLogger()) {
  const createClient = vi.fn(() => client);
  const service = createANetInboxService({
    resolveSocket: () => ({ supported: true, socketPath: SOCKET }),
    socketExists: async () => true,
    createClient,
    logger,
  });
  return { service, createClient, logger };
}

describe("when ANet Inbox is absent", () => {
  it("reports not-installed without connecting or logging", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-inbox-absent-"));
    try {
      const logger = fakeLogger();
      const createClient = vi.fn(() => fakeClient());
      const service = createANetInboxService({
        resolveSocket: () => ({ supported: true, socketPath: join(dir, "run", "inbox.sock") }),
        createClient,
        logger,
      });
      expect(await service.getStatus()).toEqual({ state: "not-installed" });
      expect(await service.getPanel()).toEqual({ state: "not-installed" });
      expect(await service.sendMessage({ to: { kind: "devices" }, text: "Hello" })).toEqual({
        state: "not-installed",
      });
      expect(createClient).not.toHaveBeenCalled();
      for (const level of ["debug", "info", "warn", "error"] as const) {
        expect(logger[level]).not.toHaveBeenCalled();
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("reports unsupported on Windows", async () => {
    const createClient = vi.fn(() => fakeClient());
    const service = createANetInboxService({
      resolveSocket: () => ({ supported: false }),
      createClient,
      logger: fakeLogger(),
    });
    expect(await service.listDevices()).toEqual({ state: "unsupported" });
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("reads", () => {
  it("maps the status", async () => {
    const { service } = serviceWith(fakeClient());
    expect(await service.getStatus()).toEqual({
      state: "connected",
      inbox: {
        aid: "node.agentnetwork.org.cn",
        name: "Desk",
        version: "0.1.0",
        nodeUp: true,
        nodeVersion: "0.3.9",
        pendingAsks: 2,
        devices: 0,
        // ANet Inbox 0.1.0 不给出合同版本与特性：任务、路由与 1.1 回答表单不可用。
        contract: null,
        features: [],
      },
    });
  });

  it("maps devices, with never-seen devices as null", async () => {
    const { service } = serviceWith(
      fakeClient({
        devices: vi.fn(async () => [
          { aid: "card-1", kind: "card", name: "Card", max_risk: 1, added: 10, last_seen: 20 },
          { aid: "phone-1", kind: "phone", name: "Phone", max_risk: 2, added: 11, via: "local" },
        ]),
      }),
    );
    expect(await service.listDevices()).toEqual({
      state: "connected",
      devices: [
        {
          aid: "card-1",
          kind: "card",
          name: "Card",
          added: 10,
          lastSeen: 20,
          registeredBy: null,
          maxRisk: 1,
        },
        {
          aid: "phone-1",
          kind: "phone",
          name: "Phone",
          added: 11,
          lastSeen: null,
          registeredBy: "local",
          maxRisk: 2,
        },
      ],
    });
  });

  it("maps the panel: asks, upstream items and local messages", async () => {
    const client = fakeClient();
    const { service } = serviceWith(client);
    const reply = await service.getPanel();
    expect(client.messages).toHaveBeenCalledWith({ limit: 100 });
    if (reply.state !== "connected") throw new Error(`unexpected ${reply.state}`);
    const { panel } = reply;
    expect(panel.seq).toBe(4);
    expect(panel.upstreams).toEqual([
      { aid: "up.agentnetwork.org.cn", name: "Office", peer: false },
    ]);
    expect(panel.asks).toHaveLength(1);
    expect(panel.asks[0]).toMatchObject({
      id: "ask-1",
      inbox: "",
      type: "approval",
      risk: 1,
      // 原文外发（p0raw）即使风险为 1 也是高风险。
      highRisk: true,
      options: ["Allow", "Deny"],
      deny: 1,
      detail: "rm -rf build",
      agent: "builder",
      thread: null,
      verdict: null,
    });
    expect(panel.recent.map((item) => [item.id, item.direction, item.peer])).toEqual([
      ["n-1", "in", "up.agentnetwork.org.cn"],
      ["s-1", "out", null],
    ]);
    expect(panel.messages).toEqual([
      expect.objectContaining({ id: "m-1", direction: "in", peer: "card-1", inbox: "" }),
      expect.objectContaining({
        id: "m-2",
        direction: "out",
        peer: null,
        progress: { state: "running", step: null },
      }),
    ]);
  });
});

describe("answers", () => {
  it("returns accepted, queued and refused outcomes", async () => {
    const answer = vi
      .fn<ANetInboxClient["answer"]>()
      .mockResolvedValueOnce({ id: "ask-1", state: "answered", accepted: true })
      .mockResolvedValueOnce({ id: "ask-2", state: "queued" })
      .mockResolvedValueOnce({
        id: "ask-3",
        state: "closed",
        accepted: false,
        reason: "closed",
        by: "Card",
      })
      .mockRejectedValueOnce(new ANetInboxApiError("needs_hold", "confirm first", 422));
    const { service } = serviceWith(fakeClient({ answer }));
    const request = { id: "ask-1", inbox: "", choice: 0, hold: false };
    expect(await service.answerAsk(request)).toEqual({
      state: "connected",
      answer: { outcome: "accepted", reason: null, by: null },
    });
    expect(await service.answerAsk({ ...request, inbox: "up" })).toEqual({
      state: "connected",
      answer: { outcome: "queued", reason: null, by: null },
    });
    expect(await service.answerAsk(request)).toEqual({
      state: "connected",
      answer: { outcome: "refused", reason: "closed", by: "Card" },
    });
    expect(await service.answerAsk(request)).toEqual({
      state: "connected",
      answer: { outcome: "refused", reason: "needs_hold", by: null },
    });
    // 电脑上的回答标明表面 panel（合同 1.1；0.1.0 忽略该字段）。
    expect(answer).toHaveBeenNthCalledWith(2, {
      id: "ask-1",
      inbox: "up",
      choice: 0,
      hold: false,
      via: "panel",
    });
  });

  it("rejects malformed answers before contacting the Inbox", async () => {
    const { service, createClient } = serviceWith(fakeClient());
    const valid = { id: "ask-1", inbox: "", choice: 1, hold: false };
    for (const request of [
      { ...valid, id: "" },
      { ...valid, id: "x".repeat(65) },
      { ...valid, choice: 8 },
      { ...valid, choice: -1 },
      { ...valid, choice: 0.5 },
      { ...valid, inbox: 7 as unknown as string },
    ]) {
      await expect(service.answerAsk(request)).rejects.toThrow("anet-inbox.invalid-request");
    }
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("messages", () => {
  it("sends to an agent and to all devices", async () => {
    const client = fakeClient();
    const { service } = serviceWith(client);
    expect(
      await service.sendMessage({ to: { kind: "agent", inbox: "" }, text: "  Build it  " }),
    ).toEqual({
      state: "connected",
      sent: { outcome: "sent", id: "m-9", devices: null, reason: null },
    });
    expect(client.send).toHaveBeenCalledWith({ inbox: "", text: "Build it" });
    expect(await service.sendMessage({ to: { kind: "devices" }, text: "Back at 6" })).toEqual({
      state: "connected",
      sent: { outcome: "sent", id: "n-9", devices: 2, reason: null },
    });
    expect(client.notify).toHaveBeenCalledWith({ text: "Back at 6", kind: "text" });
  });

  it("returns a refusal as a result", async () => {
    const { service } = serviceWith(
      fakeClient({
        send: vi.fn(async () => {
          throw new ANetInboxApiError("unknown_inbox", "", 422);
        }),
      }),
    );
    expect(
      await service.sendMessage({ to: { kind: "agent", inbox: "gone" }, text: "Hello" }),
    ).toEqual({
      state: "connected",
      sent: { outcome: "refused", id: null, devices: null, reason: "unknown_inbox" },
    });
  });

  it("rejects empty, oversized and unaddressed messages", async () => {
    const { service, createClient } = serviceWith(fakeClient());
    const to = { kind: "agent", inbox: "" } as const;
    await expect(service.sendMessage({ to, text: "   " })).rejects.toThrow("invalid-request");
    await expect(service.sendMessage({ to, text: "字".repeat(4001) })).rejects.toThrow(
      "invalid-request",
    );
    await expect(
      service.sendMessage({ to: { kind: "device" } as never, text: "Hello" }),
    ).rejects.toThrow("invalid-request");
    expect(createClient).not.toHaveBeenCalled();
    // 4000 个字符（按码点计）可以发送。
    await expect(service.sendMessage({ to, text: "字".repeat(4000) })).resolves.toMatchObject({
      state: "connected",
    });
  });
});

describe("unavailable Inbox", () => {
  it("maps failures and logs once per change of reason", async () => {
    const status = vi
      .fn<ANetInboxClient["status"]>()
      .mockRejectedValueOnce(new ANetInboxTransportError("timeout", "no reply within 5000 ms"))
      .mockRejectedValueOnce(new ANetInboxTransportError("timeout", "no reply within 5000 ms"))
      .mockRejectedValueOnce(new ANetInboxTransportError("connection-failed", "ECONNREFUSED"))
      .mockRejectedValueOnce(new ANetInboxApiError("http_500", "", 500))
      .mockResolvedValueOnce(STATUS)
      .mockResolvedValueOnce(STATUS);
    const { service, logger } = serviceWith(fakeClient({ status }));
    expect(await service.getStatus()).toEqual({
      state: "unavailable",
      reason: "timeout",
      detail: "no reply within 5000 ms",
    });
    await service.getStatus();
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(await service.getStatus()).toMatchObject({ reason: "connection-failed" });
    expect(await service.getStatus()).toMatchObject({ reason: "inbox-error" });
    expect(logger.warn).toHaveBeenCalledTimes(3);
    expect((await service.getStatus()).state).toBe("connected");
    await service.getStatus();
    expect(logger.info).toHaveBeenCalledTimes(1);
  });

  it("reports a socket that disappears during the call as not-installed", async () => {
    const { service, logger } = serviceWith(
      fakeClient({
        status: vi.fn(async () => {
          throw new ANetInboxTransportError("socket-missing", "ENOENT");
        }),
      }),
    );
    expect(await service.getStatus()).toEqual({ state: "not-installed" });
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it("treats a server error on an answer as unavailable, not as a refusal", async () => {
    const { service } = serviceWith(
      fakeClient({
        answer: vi.fn(async () => {
          throw new ANetInboxApiError("http_500", "", 500);
        }),
      }),
    );
    expect(await service.answerAsk({ id: "ask-1", inbox: "", choice: 1, hold: false })).toEqual({
      state: "unavailable",
      reason: "inbox-error",
      detail: "http_500",
    });
  });
});
