import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxPermissionAnswer } from "../src/anet-inbox/contract.js";
import {
  createANetInboxPermissionBridge,
  type ANetInboxPermissionBridge,
  type ANetInboxPermissionBridgeOptions,
  type ANetInboxPermissionRequest,
} from "../src/anet-inbox/permissionBridge.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* 权限桥（specs/anet-inbox-link.md「Permission bridge」）：以 Unix 套接字上的假 Inbox
   （POST /v1/ask、GET /v1/ask?wait=、POST /v1/ask/cancel，语义取自 Inbox 的 internal/localapi
   与 internal/core）验证先到先得、撤回、缺席、中途失败、到期与高风险映射。
   本测试从不连接真实的 Inbox。 */

interface FakeAsk {
  id: string;
  state: string;
  by?: string;
  choice?: number;
  expires: number;
  body: Record<string, unknown>;
}

interface Recorded {
  readonly method: string;
  readonly url: string;
  readonly body: string;
}

class FakeInbox {
  readonly asks = new Map<string, FakeAsk>();
  readonly recorded: Recorded[] = [];
  /** 读取请求时断开连接，模拟 Inbox 中途失败。 */
  failReads = false;
  /** 创建请求时的拒绝（422 与错误码），例如 no_surface。 */
  createRefusal: string | null = null;
  private waiters = new Set<() => void>();
  private next = 1;
  private server: Server | null = null;

  constructor(private readonly socketPath: string) {}

  async start(): Promise<void> {
    this.server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const entry = {
          method: req.method ?? "",
          url: req.url ?? "",
          body: Buffer.concat(chunks).toString("utf8"),
        };
        this.recorded.push(entry);
        void this.handle(entry, res);
      });
    });
    await new Promise<void>((resolve) => this.server!.listen(this.socketPath, resolve));
  }

  async stop(): Promise<void> {
    for (const wake of this.waiters) wake();
    if (!this.server) return;
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
    this.server = null;
  }

  /** 设备的回答或 Inbox 的到期：与 core.DecideAsk 相同，只决定仍在等待的请求。 */
  decide(id: string, state: string, by?: string): void {
    const ask = this.asks.get(id);
    if (!ask || ask.state !== "waiting") return;
    ask.state = state;
    if (by) ask.by = by;
    if (state === "allowed") ask.choice = 0;
    if (state === "denied") ask.choice = 1;
    for (const wake of this.waiters) wake();
  }

  only(): FakeAsk {
    expect(this.asks.size).toBe(1);
    return [...this.asks.values()][0]!;
  }

  requests(method: string, path: string): Recorded[] {
    return this.recorded.filter(
      (entry) =>
        entry.method === method && (entry.url === path || entry.url.startsWith(`${path}?`)),
    );
  }

  private view(ask: FakeAsk) {
    return {
      id: ask.id,
      state: ask.state,
      ...(ask.choice !== undefined ? { choice: ask.choice } : {}),
      ...(ask.by ? { by: ask.by } : {}),
      expires: ask.expires,
    };
  }

  private async handle(entry: Recorded, res: ServerResponse): Promise<void> {
    const url = new URL(entry.url, "http://inbox");
    if (entry.method === "POST" && url.pathname === "/v1/ask") {
      if (this.createRefusal) {
        sendJson(res, 422, { error: this.createRefusal, message: "refused" });
        return;
      }
      const id = `a-${this.next++}`;
      const ask: FakeAsk = {
        id,
        state: "waiting",
        expires: Math.floor(Date.now() / 1000) + 300,
        body: JSON.parse(entry.body) as Record<string, unknown>,
      };
      this.asks.set(id, ask);
      sendJson(res, 200, this.view(ask));
      return;
    }
    if (entry.method === "GET" && url.pathname === "/v1/ask") {
      if (this.failReads) {
        res.socket?.destroy();
        return;
      }
      const ask = this.asks.get(url.searchParams.get("id") ?? "");
      if (!ask) {
        sendJson(res, 422, { error: "unknown_request", message: "no ask" });
        return;
      }
      const wait = Number(url.searchParams.get("wait") ?? "0");
      if (ask.state === "waiting" && wait > 0) {
        await new Promise<void>((resolve) => {
          const wake = () => {
            this.waiters.delete(wake);
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(wake, wait * 1000);
          this.waiters.add(wake);
        });
      }
      if (this.failReads) {
        res.socket?.destroy();
        return;
      }
      sendJson(res, 200, this.view(ask));
      return;
    }
    if (entry.method === "POST" && url.pathname === "/v1/ask/cancel") {
      const { id } = JSON.parse(entry.body) as { id: string };
      const ask = this.asks.get(id);
      if (!ask || ask.state !== "waiting") {
        sendJson(res, 422, { error: "closed", message: "already decided" });
        return;
      }
      ask.state = "cancelled";
      for (const wake of this.waiters) wake();
      sendJson(res, 200, { ok: true });
      return;
    }
    sendJson(res, 404, { error: "not_found" });
  }
}

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  if (res.destroyed) return;
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

async function waitFor(check: () => boolean, timeoutMs = 4_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("condition not met in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const settle = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeLogger(): ServiceLogger & { debug: ReturnType<typeof vi.fn> } {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

const TARGET = {
  workspacePath: "/home/owner/firmware",
  sessionId: "sess-1",
  requestId: "perm-1",
};

function request(overrides: Partial<ANetInboxPermissionRequest> = {}): ANetInboxPermissionRequest {
  return {
    ...TARGET,
    toolName: "Bash",
    input: { command: "make flash PORT=/dev/ttyUSB0" },
    riskLevel: "medium",
    options: [
      { optionId: "allow_once", kind: "allow_once" },
      { optionId: "allow_project", kind: "allow_always" },
      { optionId: "deny", kind: "deny" },
    ],
    ...overrides,
  };
}

let dir: string;
let socketPath: string;
let inbox: FakeInbox;
let bridge: ANetInboxPermissionBridge | null;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-bridge-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "inbox.sock");
  inbox = new FakeInbox(socketPath);
  bridge = null;
});

afterEach(async () => {
  bridge?.dispose();
  await inbox.stop();
  await rm(dir, { recursive: true, force: true });
});

function createBridge(overrides: Partial<ANetInboxPermissionBridgeOptions> = {}) {
  const logger = fakeLogger();
  const answerLocally = vi.fn(async () => true);
  const answers: ANetInboxPermissionAnswer[] = [];
  bridge = createANetInboxPermissionBridge({
    isEnabled: async () => true,
    answerLocally,
    resolveSocket: () => ({ supported: true, socketPath }),
    logger,
    pollWaitSeconds: 1,
    retryDelaysMs: [20],
    ...overrides,
  });
  bridge.onDidAnswer((answer) => answers.push(answer));
  return { bridge, logger, answerLocally, answers };
}

describe("permission bridge", () => {
  it("resolves the local request with allow once when a device answers first", async () => {
    await inbox.start();
    // 与 Host 装配一致：本桥自己的 resolveInteraction 被接受后，Agent 服务同样通知 settled。
    const answerLocally = vi.fn(async (target: typeof TARGET) => {
      bridge!.settled(target);
      return true;
    });
    const { bridge: created, answers } = createBridge({ answerLocally });
    const bridgeUnderTest = created;
    bridgeUnderTest.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    // 运行时重发同一请求：不创建第二个 Inbox 请求。
    bridgeUnderTest.requested(request());
    const ask = inbox.only();
    expect(ask.body).toEqual({
      text: "Bash: make flash PORT=/dev/ttyUSB0",
      thread: "anet-one:firmware",
      agent: "ANet One",
      risk: 1,
      category: "exec",
      detail: 'cwd=/home/owner/firmware\n{"command":"make flash PORT=/dev/ttyUSB0"}',
      source: "anet-one",
    });

    inbox.decide(ask.id, "allowed", "Pixel 9");
    await waitFor(() => answers.length === 1);
    expect(answerLocally).toHaveBeenCalledTimes(1);
    expect(answerLocally).toHaveBeenCalledWith(TARGET, "allow_once");
    expect(answers[0]).toEqual({
      workspacePath: TARGET.workspacePath,
      workspaceIdentity: null,
      sessionId: TARGET.sessionId,
      requestId: TARGET.requestId,
      toolName: "Bash",
      decision: "allowed",
      device: "Pixel 9",
    });
    // 回答期间收到的 settled 来自本桥自己的命令：不撤回已决定的请求。
    await settle();
    expect(inbox.requests("POST", "/v1/ask/cancel")).toHaveLength(0);
    expect(inbox.asks.size).toBe(1);
  });

  it("denies the local request when a device denies", async () => {
    await inbox.start();
    const { bridge, answerLocally, answers } = createBridge();
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    inbox.decide(inbox.only().id, "denied", "ANet Card");
    await waitFor(() => answers.length === 1);
    expect(answerLocally).toHaveBeenCalledWith(TARGET, "deny");
    expect(answers[0]).toMatchObject({ decision: "denied", device: "ANet Card" });
  });

  it("withdraws the Inbox request when the local dialog answers first", async () => {
    await inbox.start();
    const { bridge, answerLocally, answers } = createBridge();
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    const ask = inbox.only();
    await waitFor(() => inbox.requests("GET", "/v1/ask").length > 0);

    bridge.settled(TARGET);
    await waitFor(() => inbox.requests("POST", "/v1/ask/cancel").length === 1);
    expect(JSON.parse(inbox.requests("POST", "/v1/ask/cancel")[0]!.body)).toEqual({ id: ask.id });
    expect(ask.state).toBe("cancelled");
    // 撤回后的设备回答不再影响本机请求；迟到的重发不再创建请求。
    inbox.decide(ask.id, "allowed", "Pixel 9");
    bridge.requested(request());
    await settle();
    expect(answerLocally).not.toHaveBeenCalled();
    expect(answers).toEqual([]);
    expect(inbox.requests("POST", "/v1/ask")).toHaveLength(1);
  });

  it("withdraws a request that the local dialog answered while it was being created", async () => {
    await inbox.start();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { bridge } = createBridge({
      isEnabled: async () => {
        await gate;
        return true;
      },
    });
    bridge.requested(request());
    bridge.settled(TARGET);
    release();
    await settle();
    // 设置读取期间本地已回答：根本不创建请求。
    expect(inbox.asks.size).toBe(0);
  });

  it("leaves the local dialog alone when the Inbox is absent", async () => {
    // 没有启动假 Inbox：套接字不存在。
    const { bridge, logger, answerLocally, answers } = createBridge();
    bridge.requested(request());
    await settle();
    bridge.settled(TARGET);
    await settle();
    expect(answerLocally).not.toHaveBeenCalled();
    expect(answers).toEqual([]);
    // 未安装是正常状态，不记日志。
    expect(logger.debug).not.toHaveBeenCalled();
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it("logs a failure once at debug level and keeps following the request", async () => {
    await inbox.start();
    const { bridge, logger, answerLocally, answers } = createBridge();
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    const ask = inbox.only();
    inbox.failReads = true;
    await waitFor(() => inbox.requests("GET", "/v1/ask").length >= 4);
    expect(logger.debug).toHaveBeenCalledTimes(1);
    expect(String(logger.debug.mock.calls[0]![1])).toContain("read: connection-failed");
    expect(logger.warn).not.toHaveBeenCalled();
    expect(answerLocally).not.toHaveBeenCalled();

    // Inbox 恢复：请求仍在它的数据库里，设备的回答照常生效。
    inbox.failReads = false;
    inbox.decide(ask.id, "allowed", "Pixel 9");
    await waitFor(() => answers.length === 1);
    expect(answerLocally).toHaveBeenCalledWith(TARGET, "allow_once");
  });

  it("stops following when the Inbox goes away and the local request ends", async () => {
    await inbox.start();
    const { bridge, answerLocally } = createBridge();
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    await inbox.stop();
    await settle();
    bridge.settled(TARGET);
    await settle();
    expect(answerLocally).not.toHaveBeenCalled();
  });

  it("leaves the local dialog open when the request expires at the Inbox", async () => {
    await inbox.start();
    const { bridge, answerLocally, answers } = createBridge();
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    const ask = inbox.only();
    inbox.decide(ask.id, "expired");
    await settle(300);
    expect(answerLocally).not.toHaveBeenCalled();
    expect(answers).toEqual([]);
    // 弹窗仍开着，运行时继续重发：不为同一请求再创建 Inbox 请求。
    bridge.requested(request());
    await settle();
    expect(inbox.requests("POST", "/v1/ask")).toHaveLength(1);
    // 到期后本地回答：Inbox 中已没有等待的请求，不再撤回。
    bridge.settled(TARGET);
    await settle();
    expect(inbox.requests("POST", "/v1/ask/cancel")).toHaveLength(0);
  });

  it("maps high-risk requests with the Inbox rules and the runtime's own rating", async () => {
    await inbox.start();
    createBridge();
    bridge!.requested(request({ input: { command: "rm -rf build" }, riskLevel: "low" }));
    bridge!.requested(
      request({
        requestId: "perm-2",
        toolName: "Edit",
        input: { file_path: "/home/owner/firmware/main.c" },
        riskLevel: "high",
      }),
    );
    await waitFor(() => inbox.asks.size === 2);
    const bodies = [...inbox.asks.values()].map((ask) => ask.body);
    expect(bodies).toContainEqual(
      expect.objectContaining({
        text: "Bash: rm -rf build",
        risk: 2,
        category: "delete",
        reason: "destructive, outbound or privileged command",
      }),
    );
    expect(bodies).toContainEqual(
      expect.objectContaining({
        text: "Edit /home/owner/firmware/main.c",
        risk: 2,
        category: "write",
        reason: "rated 2 by the agent",
      }),
    );
  });

  it("does not offer requests when the setting is off or the dialog has no allow-once option", async () => {
    await inbox.start();
    let enabled = false;
    createBridge({ isEnabled: async () => enabled });
    bridge!.requested(request());
    await settle();
    expect(inbox.asks.size).toBe(0);

    enabled = true;
    bridge!.requested(
      request({
        requestId: "perm-2",
        options: [
          { optionId: "allow_project", kind: "allow_always" },
          { optionId: "deny", kind: "deny" },
        ],
      }),
    );
    bridge!.requested(request({ requestId: "perm-3", toolName: "CreateWorkflow" }));
    await settle();
    expect(inbox.asks.size).toBe(0);
    expect(inbox.recorded).toHaveLength(0);
  });

  it("gives up quietly when no device can answer", async () => {
    await inbox.start();
    inbox.createRefusal = "no_surface";
    const { bridge, logger, answerLocally } = createBridge();
    bridge.requested(request());
    bridge.requested(request({ requestId: "perm-2" }));
    await settle();
    expect(inbox.requests("POST", "/v1/ask")).toHaveLength(2);
    expect(inbox.requests("GET", "/v1/ask")).toHaveLength(0);
    // 同一原因只记一次。
    expect(logger.debug).toHaveBeenCalledTimes(1);
    expect(String(logger.debug.mock.calls[0]![1])).toContain("refused (no_surface)");
    expect(answerLocally).not.toHaveBeenCalled();
  });

  it("withdraws the request when the runtime stops re-announcing it", async () => {
    await inbox.start();
    createBridge({ staleAfterMs: 100 });
    bridge!.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    await waitFor(() => inbox.requests("POST", "/v1/ask/cancel").length === 1, 3_000);
    expect(inbox.only().state).toBe("cancelled");
  });

  it("does not report a device answer that the runtime refused", async () => {
    await inbox.start();
    const { bridge, answers, logger } = createBridge({ answerLocally: vi.fn(async () => false) });
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    inbox.decide(inbox.only().id, "allowed", "Pixel 9");
    await settle(300);
    expect(answers).toEqual([]);
    expect(logger.debug).toHaveBeenCalledTimes(1);
  });

  it("withdraws waiting requests when disposed", async () => {
    await inbox.start();
    const { bridge } = createBridge();
    bridge.requested(request());
    await waitFor(() => inbox.asks.size === 1);
    await waitFor(() => inbox.requests("GET", "/v1/ask").length > 0);
    bridge.dispose();
    await waitFor(() => inbox.requests("POST", "/v1/ask/cancel").length === 1);
  });
});

describe("ask requests of the client", () => {
  it("creates, reads with a wait and withdraws asks with the Inbox's paths and bodies", async () => {
    await inbox.start();
    const client = createANetInboxClient({ socketPath, timeoutMs: 200 });
    const created = await client.createAsk({ text: "Bash: ls", risk: 0, source: "anet-one" });
    expect(created).toMatchObject({ id: "a-1", state: "waiting" });
    // 等待 1 秒的长轮询超过 200 ms 的基本截止时间：截止时间随 wait 延长。
    expect(await client.readAsk({ id: "a-1", waitSeconds: 1 })).toMatchObject({
      state: "waiting",
    });
    await client.cancelAsk({ id: "a-1" });
    await expect(client.cancelAsk({ id: "a-1" })).rejects.toMatchObject({ code: "closed" });
    expect(inbox.recorded.map((entry) => `${entry.method} ${entry.url} ${entry.body}`)).toEqual([
      'POST /v1/ask {"text":"Bash: ls","risk":0,"source":"anet-one"}',
      "GET /v1/ask?id=a-1&wait=1 ",
      'POST /v1/ask/cancel {"id":"a-1"}',
      'POST /v1/ask/cancel {"id":"a-1"}',
    ]);
  });

  it("closes a waiting read when its signal aborts", async () => {
    await inbox.start();
    const client = createANetInboxClient({ socketPath });
    await client.createAsk({ text: "Bash: ls", risk: 0 });
    const controller = new AbortController();
    const reading = client.readAsk({ id: "a-1", waitSeconds: 30 }, { signal: controller.signal });
    await waitFor(() => inbox.requests("GET", "/v1/ask").length === 1);
    const started = Date.now();
    controller.abort(new Error("settled"));
    await expect(reading).rejects.toThrow("settled");
    expect(Date.now() - started).toBeLessThan(1_000);
  });
});
