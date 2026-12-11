import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createANetLocalService } from "../src/anet-local/anetLocalService.js";
import type { IANetLocalService } from "../src/anet-local/contract.js";
import { createANetLocalClient } from "../src/anet-local/localClient.js";
import { resolveANetLocalSocket } from "../src/anet-local/localPaths.js";
import {
  ANET_LOCAL_READ_ONLY,
  scopeANetLocalServiceForMobile,
} from "../src/anet-local/readOnly.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";
import { isSafeQrSvg, mapPermissions } from "../src/anet-local/coreWire.js";
import {
  ADMISSION_HUB,
  AID_A,
  AID_B,
  NODE_AID,
  OFFER_SECRET,
  QR_SVG,
  SUGGESTED_HUB,
  createFakeCore,
  type FakeCore,
} from "./fixtures/fakeANetLocalCore.js";

/* Host 侧 ANet Local 服务（specs/anet-local-core-link.md）：离线情形、按 ANet Local 0.2.0 的形状读取与映射、
   修改与读回（限频逐类写入、授权路由）、较早的核心（0.1.x，没有 GET /api/core）、节点初始化的逐步结果、
   输入校验、日志，以及手机远程控制的只读包装。 */

const NOW_MS = 1_766_000_000_000;

let dir: string;
let socketPath: string;
let core: FakeCore | null;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-local-service-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "api.sock");
  core = null;
});

afterEach(async () => {
  await core?.close();
  await rm(dir, { recursive: true, force: true });
});

function quietLogger() {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } satisfies ServiceLogger;
}

function serviceFor(platform: NodeJS.Platform = "darwin", logger = quietLogger()) {
  const createClient = vi.fn((path: string) => createANetLocalClient({ socketPath: path }));
  const service = createANetLocalService({
    resolveSocket: () =>
      resolveANetLocalSocket({ env: { ANET_LOCAL_DIR: dir }, platform, cwd: "/" }),
    createClient,
    logger,
  });
  return { service, createClient, logger };
}

async function connected(options: { legacy?: boolean; headless?: boolean } = {}) {
  core = createFakeCore(options);
  await core.listen(socketPath);
  return { core, ...serviceFor() };
}

function bodiesOf(fake: FakeCore, method: string, url: string): unknown[] {
  return fake.requests
    .filter((req) => req.method === method && req.url === url)
    .map((req) => JSON.parse(req.body) as unknown);
}

describe("offline states", () => {
  it("reports not-installed on macOS without connecting or logging", async () => {
    const { service, createClient, logger } = serviceFor("darwin");
    expect(await service.getCore()).toEqual({ state: "not-installed" });
    expect(await service.getServices()).toEqual({ state: "not-installed" });
    expect(createClient).not.toHaveBeenCalled();
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it("reports unsupported elsewhere when there is no socket, and on Windows", async () => {
    expect(await serviceFor("linux").service.getCore()).toEqual({ state: "unsupported" });
    expect(await serviceFor("win32").service.getNode()).toEqual({ state: "unsupported" });
  });

  it("connects outside macOS when the socket exists", async () => {
    core = createFakeCore();
    await core.listen(socketPath);
    const reply = await serviceFor("linux").service.getCore();
    expect(reply.state).toBe("connected");
  });

  it("logs an unavailable core once per change of reason", async () => {
    await writeFile(socketPath, "");
    const { service, logger } = serviceFor();
    const first = await service.getServices();
    expect(first).toMatchObject({ state: "unavailable", reason: "connection-failed" });
    await service.getServices();
    await service.getInference();
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it("reports an error reply to a read as unavailable", async () => {
    const { core: fake, service } = await connected();
    fake.failNext("GET", "/api/services", 500, { error: "internal", detail: "database locked" });
    expect(await service.getServices()).toMatchObject({
      state: "unavailable",
      reason: "core-error",
      detail: "internal: database locked",
    });
  });
});

describe("reads", () => {
  it("maps the core with its declared features", async () => {
    const { service } = await connected();
    expect(await service.getCore()).toEqual({
      state: "connected",
      core: {
        version: "0.2.0",
        build: "202612110341",
        api: "1.0",
        platform: "macos",
        mode: null,
        features: {
          limits: true,
          grants: true,
          usage: true,
          nodeSetup: true,
          devices: true,
          pairOffers: true,
          changes: false,
        },
      },
    });
  });

  it("treats a core without GET /api/core as older: version from settings, no features", async () => {
    const { service } = await connected({ legacy: true });
    expect(await service.getCore()).toEqual({
      state: "connected",
      core: {
        version: "0.1.4",
        build: "",
        api: null,
        platform: null,
        mode: null,
        features: {
          limits: false,
          grants: false,
          usage: false,
          nodeSetup: false,
          devices: false,
          pairOffers: false,
          changes: false,
        },
      },
    });
  });

  it("maps services with grants and limits, and without them on an older core", async () => {
    const current = await connected();
    const reply = await current.service.getServices();
    if (reply.state !== "connected") throw new Error(reply.state);
    const chat = reply.services[0]!;
    const peer = {
      perCallerPerMinute: 10,
      perCallerPerDay: 200,
      totalPerMinute: 30,
      concurrent: 2,
    };
    expect(chat).toMatchObject({
      key: "chat",
      scope: "people",
      publicAllowed: true,
      calls24h: 12,
      engines: expect.arrayContaining([
        { id: "openai", title: "openai", ready: false, note: "not configured" },
      ]),
      limits: {
        card: { perCallerPerMinute: 0, perCallerPerDay: 0, totalPerMinute: 0, concurrent: 0 },
        peer,
      },
      limitDefaults: {
        peer: { perCallerPerMinute: 6, perCallerPerDay: 200, totalPerMinute: 30, concurrent: 2 },
      },
    });
    // 授权的单独限频只保存部分字段：合同给出与 peer 类合并后的生效值。
    expect(chat.grants).toEqual([
      {
        aid: AID_A,
        label: "Lab",
        addedAt: 1_765_000_000,
        expiresAt: null,
        enabled: true,
        limits: { ...peer, perCallerPerDay: 50 },
        state: "active",
      },
      {
        aid: AID_B,
        label: "",
        addedAt: null,
        expiresAt: 1_700_000_000,
        enabled: true,
        limits: null,
        state: "expired",
      },
    ]);
    expect(chat).not.toHaveProperty("peers");
    expect(reply.services[1]).toMatchObject({ key: "memory", publicAllowed: false });
    await current.core.close();
    await rm(socketPath, { force: true });

    const older = createFakeCore({ legacy: true });
    core = older;
    await older.listen(socketPath);
    const legacy = await current.service.getServices();
    if (legacy.state !== "connected") throw new Error(legacy.state);
    expect(legacy.services[0]).toMatchObject({ grants: null, limits: null, limitDefaults: null });
  });

  it("reads usage per caller with the core's totals, and null on an older core", async () => {
    const current = await connected();
    expect(await current.service.getServiceUsage({ key: "chat" })).toEqual({
      state: "connected",
      usage: {
        key: "chat",
        hours: 24,
        since: 1_796_850_000,
        callers: [
          {
            caller: AID_A,
            kind: "peer",
            name: "Lab",
            grant: "active",
            calls: 9,
            failures: 1,
            refused: 1,
            limited: 2,
            avgMs: 340,
            units: 900,
            lastCall: 1_796_931_400.2,
          },
          {
            caller: "CARD01",
            kind: "card",
            name: "Desk card",
            grant: null,
            calls: 3,
            failures: 0,
            refused: 0,
            limited: 0,
            avgMs: 120,
            units: 30,
            lastCall: 1_796_931_000,
          },
        ],
        totals: { calls: 12, failures: 1, refused: 1, limited: 2, avgMs: 285, units: 930 },
      },
    });
    await current.core.close();
    await rm(socketPath, { force: true });
    core = createFakeCore({ legacy: true });
    await core.listen(socketPath);
    expect(await current.service.getServiceUsage({ key: "chat", hours: 24 })).toEqual({
      state: "connected",
      usage: null,
    });
  });

  it("maps the local model with its catalogue and autostart setting", async () => {
    const { service } = await connected();
    const reply = await service.getInference();
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.inference).toMatchObject({
      state: "installed",
      progress: 1,
      selected: { id: "qwen3-4b", size: "2.3 GB", installed: true },
      runtimeInstalled: true,
      startedAt: null,
      source: "modelscope",
      autostart: false,
    });
    expect(reply.inference).not.toHaveProperty("launchAtLogin");
    expect(reply.inference.catalog.map((model) => [model.id, model.installed])).toEqual([
      ["qwen3-4b", true],
      ["qwen3-1.7b", false],
    ]);
  });

  it("maps the node and its offered capabilities", async () => {
    const { service } = await connected();
    expect(await service.getNode()).toEqual({
      state: "connected",
      node: {
        running: true,
        aid: NODE_AID,
        name: "Desk",
        hub: "",
        hubState: "",
        registered: false,
        version: "0.3.9",
        message: "",
        offered: ["llm.chat/1"],
      },
    });
  });

  it("reads the providers' settings without any key", async () => {
    const { core: fake, service } = await connected();
    fake.secrets.minimax = "sk-minimax-secret";
    const reply = await service.getProviders();
    expect(reply).toEqual({
      state: "connected",
      providers: {
        minimax: { configured: true, chatModel: "MiniMax-M3.1-Flash", voice: "female-tianmei" },
        openai: {
          configured: true,
          hasKey: false,
          baseURL: "http://127.0.0.1:11434/v1",
          model: "local-model",
        },
        apple: {
          voice: "",
          voices: [
            { id: "com.apple.voice.compact.zh-CN.Tingting", name: "Tingting", language: "zh-CN" },
          ],
        },
      },
    });
    expect(JSON.stringify(reply)).not.toContain("sk-minimax-secret");
  });
});

describe("service changes", () => {
  it("sends settings and returns the core's list", async () => {
    const { core: fake, service } = await connected();
    const reply = await service.changeService({ kind: "settings", key: "chat", engine: "mlx" });
    expect(reply).toMatchObject({ state: "connected", result: { outcome: "applied" } });
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.services[0]!.engine).toBe("mlx");
    expect(bodiesOf(fake, "POST", "/api/services/chat")).toEqual([{ engine: "mlx" }]);
  });

  it("returns the core's refusal and reads the list again", async () => {
    const { core: fake, service } = await connected();
    const reply = await service.changeService({ kind: "settings", key: "memory", scope: "public" });
    expect(reply).toMatchObject({
      state: "connected",
      result: {
        outcome: "refused",
        refusal: { code: "personal_data_not_public", detail: "personal data", retryAfter: null },
      },
    });
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.services[1]!.scope).toBe("mine");
    expect(fake.requests.at(-1)).toMatchObject({ method: "GET", url: "/api/services" });
  });

  it("adds, changes and revokes grants through the grant routes", async () => {
    const { core: fake, service } = await connected();
    const added = await service.changeService({
      kind: "grant-add",
      key: "chat",
      aid: AID_B.toUpperCase().replace("BAFY", "bafy"),
      label: "  Partner  ",
      expiresAt: 1_900_000_000,
    });
    expect(added).toMatchObject({ result: { outcome: "applied" } });
    await service.changeService({ kind: "grant-update", key: "chat", aid: AID_A, enabled: false });
    await service.changeService({
      kind: "grant-update",
      key: "chat",
      aid: AID_A,
      limits: { perCallerPerMinute: 2, perCallerPerDay: 20, totalPerMinute: 0, concurrent: 1 },
    });
    await service.changeService({ kind: "grant-update", key: "chat", aid: AID_A, limits: null });
    const revoked = await service.changeService({ kind: "grant-revoke", key: "chat", aid: AID_B });
    expect(bodiesOf(fake, "POST", "/api/services/chat/grants")).toEqual([
      {
        aid: AID_B.toUpperCase().replace("BAFY", "bafy"),
        label: "Partner",
        expiresAt: 1_900_000_000,
      },
      { aid: AID_A, enabled: false },
      {
        aid: AID_A,
        limits: { perCallerPerMinute: 2, perCallerPerDay: 20, totalPerMinute: 0, concurrent: 1 },
      },
      { aid: AID_A, limits: null },
    ]);
    expect(bodiesOf(fake, "POST", `/api/services/chat/grants/${AID_B}/revoke`)).toEqual([{}]);
    // 授权的整个列表从不写回服务设置。
    expect(bodiesOf(fake, "POST", "/api/services/chat")).toEqual([]);
    if (revoked.state !== "connected") throw new Error(revoked.state);
    expect(revoked).toMatchObject({ result: { outcome: "applied" } });
    expect(revoked.services[0]!.grants).toEqual([
      expect.objectContaining({ aid: AID_A, enabled: false, limits: null, state: "disabled" }),
      expect.objectContaining({ label: "Partner", state: "active" }),
    ]);
  });

  it("refuses adding a listed user and changing a removed one without writing", async () => {
    const { core: fake, service } = await connected();
    const duplicate = await service.changeService({
      kind: "grant-add",
      key: "chat",
      aid: AID_A,
      label: "",
      expiresAt: null,
    });
    expect(duplicate).toMatchObject({
      result: { outcome: "refused", refusal: { code: "duplicate_grant" } },
    });
    const gone = await service.changeService({
      kind: "grant-update",
      key: "chat",
      aid: "bafyreiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      enabled: true,
    });
    expect(gone).toMatchObject({
      result: { outcome: "refused", refusal: { code: "no_such_grant" } },
    });
    expect(fake.requests.filter((req) => req.method === "POST")).toEqual([]);
  });

  it("returns the core's own refusals of grant routes as results", async () => {
    const { core: fake, service } = await connected();
    const missing = await service.changeService({
      kind: "grant-revoke",
      key: "chat",
      aid: "bafyreiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    });
    expect(missing).toMatchObject({
      state: "connected",
      result: { outcome: "refused", refusal: { code: "no_such_grant", detail: null } },
    });
    fake.failNext("POST", "/api/services/chat/grants", 400, {
      error: "too_many_grants",
      detail: "at most 500",
    });
    const full = await service.changeService({
      kind: "grant-add",
      key: "chat",
      aid: "bafyreiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      label: "",
      expiresAt: null,
    });
    expect(full).toMatchObject({
      result: { outcome: "refused", refusal: { code: "too_many_grants", detail: "at most 500" } },
      services: expect.any(Array),
    });
  });

  it("writes one caller class, and null restores its defaults", async () => {
    const { core: fake, service } = await connected();
    const saved = await service.changeService({
      kind: "limits",
      key: "chat",
      callerClass: "card",
      limits: { perCallerPerMinute: 3, perCallerPerDay: 50, totalPerMinute: 10, concurrent: 1 },
    });
    if (saved.state !== "connected") throw new Error(saved.state);
    expect(saved.services[0]!.limits).toEqual({
      card: { perCallerPerMinute: 3, perCallerPerDay: 50, totalPerMinute: 10, concurrent: 1 },
      peer: { perCallerPerMinute: 10, perCallerPerDay: 200, totalPerMinute: 30, concurrent: 2 },
    });
    const reset = await service.changeService({
      kind: "limits",
      key: "chat",
      callerClass: "peer",
      limits: null,
    });
    if (reset.state !== "connected") throw new Error(reset.state);
    expect(reset.services[0]!.limits?.peer).toEqual(reset.services[0]!.limitDefaults?.peer);
    expect(bodiesOf(fake, "POST", "/api/services/chat")).toEqual([
      {
        limits: {
          card: { perCallerPerMinute: 3, perCallerPerDay: 50, totalPerMinute: 10, concurrent: 1 },
        },
      },
      { limits: { peer: null } },
    ]);
  });

  it("does not send limits or grants to an older core", async () => {
    const { core: fake, service } = await connected({ legacy: true });
    const limits = await service.changeService({
      kind: "limits",
      key: "chat",
      callerClass: "card",
      limits: { perCallerPerMinute: 1, perCallerPerDay: 1, totalPerMinute: 1, concurrent: 1 },
    });
    const grant = await service.changeService({ kind: "grant-revoke", key: "chat", aid: AID_A });
    expect(limits).toMatchObject({ state: "connected", result: { outcome: "unsupported" } });
    expect(grant).toMatchObject({ state: "connected", result: { outcome: "unsupported" } });
    expect(fake.requests.filter((req) => req.method === "POST")).toEqual([]);
  });

  it("rejects malformed changes before contacting the core", async () => {
    const { core: fake, service } = await connected();
    const attempts: Array<Parameters<IANetLocalService["changeService"]>[0]> = [
      { kind: "settings", key: "chat" },
      { kind: "settings", key: "../x", enabled: true },
      { kind: "grant-add", key: "chat", aid: "card-1", label: "", expiresAt: null },
      { kind: "grant-add", key: "chat", aid: AID_B, label: "line\nbreak", expiresAt: null },
      { kind: "grant-add", key: "chat", aid: AID_B, label: "", expiresAt: NOW_MS },
      {
        kind: "limits",
        key: "chat",
        callerClass: "peer",
        limits: { perCallerPerMinute: -1, perCallerPerDay: 0, totalPerMinute: 0, concurrent: 0 },
      },
      { kind: "grant-update", key: "chat", aid: AID_A },
    ];
    for (const attempt of attempts) {
      await expect(service.changeService(attempt)).rejects.toMatchObject({
        code: "anet-local.invalid-request",
      });
    }
    expect(fake.requests).toEqual([]);
  });
});

describe("local model", () => {
  it("starts the model and reads its state back", async () => {
    const { core: fake, service } = await connected();
    const reply = await service.changeInference({ kind: "start" });
    expect(reply).toMatchObject({
      state: "connected",
      result: { outcome: "applied" },
      inference: { state: "starting" },
    });
    expect(fake.requests.map((req) => `${req.method} ${req.url}`)).toEqual([
      "POST /api/engines/mlx/start",
      "GET /api/engines",
      "GET /api/settings",
    ]);
  });

  it("sets only the model autostart and never the core's login item", async () => {
    const { core: fake, service } = await connected();
    await service.changeInference({ kind: "autostart", enabled: true });
    await service.changeInference({ kind: "autostart", enabled: false });
    expect(bodiesOf(fake, "POST", "/api/settings")).toEqual([
      { "llm.autostart": true },
      { "llm.autostart": false },
    ]);
  });

  it("returns a refusal of the core as a result", async () => {
    const { service } = await connected();
    const reply = await service.changeInference({ kind: "select", model: "unknown-model" });
    expect(reply).toMatchObject({
      state: "connected",
      result: { outcome: "refused", refusal: { code: "bad_model" } },
      inference: { selected: { id: "qwen3-4b" } },
    });
  });

  it("installs a model and sets the source", async () => {
    const { core: fake, service } = await connected();
    await service.changeInference({ kind: "install", model: "qwen3-1.7b" });
    await service.changeInference({ kind: "source", source: "huggingface" });
    expect(bodiesOf(fake, "POST", "/api/engines/mlx/install")).toEqual([{ model: "qwen3-1.7b" }]);
    expect(bodiesOf(fake, "POST", "/api/settings")).toEqual([{ "llm.source": "huggingface" }]);
  });
});

describe("node setup, try-out and ANet Local pages", () => {
  it("reports the hub step as needing a name and hub, then joins with them", async () => {
    const { core: fake, service } = await connected();
    const first = await service.setupNode();
    if (first.state !== "connected") throw new Error(first.state);
    expect(first).toMatchObject({ result: { outcome: "applied" }, ok: false });
    expect(first.steps.map((step) => [step.id, step.outcome])).toEqual([
      ["installed", "ok"],
      ["identity", "ok"],
      ["hub", "needs_action"],
      ["running", "ok"],
      ["capabilities", "done"],
    ]);
    expect(first.steps[1]).toMatchObject({
      detail: NODE_AID,
      advice: {
        detail: "This identity has no recovery passphrase yet.",
        command: "anet identity protect",
      },
    });
    expect(first.steps[2]).toEqual({
      id: "hub",
      outcome: "needs_action",
      reason: "hub_required",
      detail: "give the hub's address and a name for this node (hub, name)",
      command: "anet hub-register <hub> --name <name> --passphrase-later",
      advice: null,
      suggestedHub: SUGGESTED_HUB,
      hub: null,
    });
    expect(first.node.registered).toBe(false);

    const joined = await service.setupNode({ hub: ` ${SUGGESTED_HUB} `, name: " Desk " });
    expect(joined).toMatchObject({
      ok: true,
      steps: expect.arrayContaining([
        expect.objectContaining({ id: "hub", outcome: "done", hub: SUGGESTED_HUB }),
      ]),
      node: { registered: true, hub: SUGGESTED_HUB },
    });
    expect(bodiesOf(fake, "POST", "/api/node/setup")).toEqual([
      {},
      { hub: SUGGESTED_HUB, name: "Desk" },
    ]);
    // 应答带有 node：不另外读取 GET /api/node。
    expect(fake.requests.some((req) => req.url === "/api/node")).toBe(false);
  });

  it("passes on the command for a hub that admits by AID", async () => {
    const { service } = await connected();
    const reply = await service.setupNode({ hub: ADMISSION_HUB, name: "Desk" });
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.steps.find((step) => step.id === "hub")).toMatchObject({
      outcome: "needs_action",
      reason: "hub_admission_pending",
      command: `anet-hub admit ${NODE_AID} --name Desk`,
      hub: ADMISSION_HUB,
    });
  });

  it("checks the hub address and node name before contacting the core", async () => {
    const { core: fake, service } = await connected();
    for (const request of [
      { hub: "ftp://hub.example.org", name: "Desk" },
      { hub: "http://hub.example.org", name: "Desk" },
      { hub: "https://user@hub.example.org", name: "Desk" },
      { hub: SUGGESTED_HUB, name: "" },
      { hub: SUGGESTED_HUB, name: "x".repeat(65) },
      { hub: SUGGESTED_HUB, name: "line\nbreak" },
    ]) {
      await expect(service.setupNode(request)).rejects.toMatchObject({
        code: "anet-local.invalid-request",
      });
    }
    expect(fake.requests).toEqual([]);
    const loopback = await service.setupNode({ hub: "http://127.0.0.1:8080", name: "Lab" });
    expect(loopback.state).toBe("connected");
  });

  it("does not run the setup on an older core", async () => {
    const { core: fake, service } = await connected({ legacy: true });
    const reply = await service.setupNode();
    expect(reply).toMatchObject({ result: { outcome: "unsupported" }, ok: false, steps: [] });
    expect(fake.requests.some((req) => req.url === "/api/node/setup")).toBe(false);
  });

  it("tries a text capability as the local caller", async () => {
    const { core: fake, service } = await connected();
    const chat = await service.tryService({ capability: "llm.chat/1", text: "  One plus one?  " });
    expect(chat).toEqual({
      state: "connected",
      result: {
        outcome: "done",
        output: { kind: "reply", text: "Two." },
        ms: 812,
        model: "qwen3-4b",
      },
    });
    expect(bodiesOf(fake, "POST", "/api/try")[0]).toEqual({
      capability: "llm.chat/1",
      args: { messages: [{ role: "user", content: "One plus one?" }], max_tokens: 400 },
    });
    const summary = await service.tryService({ capability: "text.summarize/1", text: "Notes" });
    expect(summary).toMatchObject({
      result: {
        output: { kind: "summary", title: "Review", summary: "Short.", todos: ["Send notes"] },
      },
    });
    const refused = await service.tryService({ capability: "text.embed/1", text: "Hello" });
    expect(refused).toMatchObject({
      result: {
        outcome: "refused",
        refusal: { code: "provider_not_configured", detail: "MiniMax", retryAfter: null },
      },
    });
    const limited = await service.tryService({ capability: "intent.classify", text: "Hello" });
    expect(limited).toMatchObject({
      result: {
        outcome: "refused",
        refusal: { code: "rate_limited", retryAfter: 42 },
      },
    });
    await expect(
      service.tryService({ capability: "memory.recall/1", text: "x" }),
    ).rejects.toMatchObject({
      code: "anet-local.invalid-request",
    });
  });
});

describe("mobile remote control", () => {
  it("passes reads and refuses every other method in the Host", async () => {
    const { service } = await connected();
    const mobile = scopeANetLocalServiceForMobile(service);
    expect((await mobile.getCore()).state).toBe("connected");
    expect((await mobile.getServiceUsage({ key: "chat" })).state).toBe("connected");
    const writes: Array<() => Promise<unknown>> = [
      () => mobile.changeService({ kind: "settings", key: "chat", enabled: false }),
      () => mobile.changeInference({ kind: "stop" }),
      () => mobile.setupNode(),
      () => mobile.tryService({ capability: "llm.chat/1", text: "hi" }),
      () => mobile.changeDevices({ kind: "offer-create", name: "Phone" }),
      () => mobile.changeDevices({ kind: "pairing-open", seconds: 120 }),
      () => mobile.changeDevices({ kind: "pairing-answer", session: "s1", accept: true }),
      () => mobile.changeDevices({ kind: "revoke", id: "CARD01" }),
      () => mobile.changeCardSettings({ id: "CARD01", settings: { volume: 3 } }),
      () => mobile.changeProvider({ provider: "minimax", key: "sk-phone" }),
      () => mobile.testProvider({ provider: "minimax" }),
      () => mobile.changeEngine({ engine: "intent", action: "start" }),
      () => mobile.changeStorage({ kind: "memory-delete", id: 3 }),
      () => mobile.searchMemory({ query: "tea" }),
      () => mobile.changeNode({ action: "stop" }),
      () => (mobile as unknown as { futureWrite: () => Promise<unknown> }).futureWrite(),
    ];
    for (const write of writes) {
      await expect(write()).rejects.toMatchObject({
        code: ANET_LOCAL_READ_ONLY,
        kind: "feature_disabled",
      });
    }
    expect(core!.requests.filter((req) => req.method === "POST")).toEqual([]);
    expect((mobile as unknown as { then?: unknown }).then).toBeUndefined();
  });

  it("reads every core section but never the pairing window or its codes", async () => {
    const { service } = await connected();
    const mobile = scopeANetLocalServiceForMobile(service);
    const devices = await mobile.getDevices();
    if (devices.state !== "connected") throw new Error(devices.state);
    expect(devices.devices.pairing).toBeNull();
    expect(JSON.stringify(devices)).not.toContain("482913");
    expect(devices.devices.devices.map((device) => device.id)).toEqual(["CARD01", "P1A2B3C4"]);
    for (const read of [
      () => mobile.getCardSettings({ id: "CARD01" }),
      () => mobile.getStorage(),
      () => mobile.getDiagnostics(),
      () => mobile.getUsage({ hours: 24 }),
      () => mobile.getEngines(),
      () => mobile.getProviders(),
    ]) {
      expect((await read()).state).toBe("connected");
    }
    const desktop = await service.getDevices();
    if (desktop.state !== "connected") throw new Error(desktop.state);
    expect(desktop.devices.pairing?.sessions.map((session) => session.code)).toEqual(["482913"]);
  });
});

describe("devices and pairing", () => {
  it("maps both device kinds, the pairing window and the gateway", async () => {
    const { service } = await connected();
    const reply = await service.getDevices();
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.devices.devices).toEqual([
      {
        id: "CARD01",
        kind: "card",
        name: "Desk card",
        displayName: "Lin",
        enrolledAt: 1_796_000_000,
        lastSeen: 1_796_931_000,
        online: true,
        address: "192.168.1.31",
        calls24h: 7,
        aid: AID_B,
        contacts: 2,
        pendingSync: false,
      },
      {
        id: "P1A2B3C4",
        kind: "phone",
        name: "Phone",
        displayName: "",
        enrolledAt: 1_796_500_000,
        lastSeen: null,
        online: false,
        address: "",
        calls24h: 0,
        aid: "",
        contacts: 0,
        pendingSync: false,
      },
    ]);
    expect(reply.devices).toMatchObject({
      pairing: {
        open: true,
        sessions: [{ id: "s1", card: "CARD02", code: "482913", confirmed: false }],
      },
      localNetwork: "allowed",
      gateway: { url: "http://192.168.1.20:47300", addresses: ["192.168.1.20"], port: 47300 },
      wakeCards: true,
      phones: true,
    });
  });

  it("opens the card pairing window, confirms a code and reads the list back", async () => {
    const { core: fake, service } = await connected();
    const opened = await service.changeDevices({ kind: "pairing-open", seconds: 120 });
    expect(opened).toMatchObject({ result: { outcome: "applied" }, offer: null });
    const answered = await service.changeDevices({
      kind: "pairing-answer",
      session: "s1",
      accept: true,
    });
    expect(answered).toMatchObject({
      devices: { pairing: { sessions: [{ id: "s1", confirmed: true }] } },
    });
    const missing = await service.changeDevices({
      kind: "pairing-answer",
      session: "nope",
      accept: false,
    });
    expect(missing).toMatchObject({
      result: { outcome: "refused", refusal: { code: "no_such_session" } },
    });
    expect(bodiesOf(fake, "POST", "/api/cards/pair")).toEqual([{ seconds: 120 }]);
    expect(bodiesOf(fake, "POST", "/api/cards/pair/s1")).toEqual([{ accept: true }]);
    await expect(service.changeDevices({ kind: "pairing-open", seconds: 5 })).rejects.toMatchObject(
      { code: "anet-local.invalid-request" },
    );
  });

  it("creates a phone pairing offer with a plain SVG QR code and no secret", async () => {
    const { core: fake, service } = await connected();
    const reply = await service.changeDevices({ kind: "offer-create", name: "Work phone" });
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.result).toEqual({ outcome: "applied" });
    expect(reply.offer).toMatchObject({ name: "Work phone", qrSvg: QR_SVG });
    expect(JSON.stringify(reply)).not.toContain(OFFER_SECRET);
    expect(reply.devices.offers[0]).toMatchObject({ state: "open", name: "Work phone" });
    const withdrawn = await service.changeDevices({
      kind: "offer-withdraw",
      id: reply.offer!.id,
    });
    expect(withdrawn).toMatchObject({ devices: { offers: [{ state: "withdrawn" }] } });
    expect(bodiesOf(fake, "POST", "/api/devices/pair-offer")).toEqual([
      { kind: "phone", name: "Work phone" },
    ]);
  });

  it("refuses a QR code that is not a plain SVG and withdraws its offer", async () => {
    for (const qr of [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.org/x.png"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><div/></foreignObject></svg>',
      '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x "y">]><svg xmlns="http://www.w3.org/2000/svg"/>',
      '<div><svg xmlns="http://www.w3.org/2000/svg"></svg></div>',
      '<svg xmlns="http://www.w3.org/2000/svg"><rect style="fill:url(#a)"/></svg>',
    ]) {
      await core?.close();
      core = createFakeCore({ qr });
      await core.listen(socketPath);
      const { service } = serviceFor();
      const reply = await service.changeDevices({ kind: "offer-create", name: "" });
      expect(reply).toMatchObject({
        result: { outcome: "refused", refusal: { code: "unsafe_qr" } },
        offer: null,
        devices: { offers: [{ state: "withdrawn" }] },
      });
    }
    expect(isSafeQrSvg(QR_SVG)).toBe(true);
  });

  it("renames and revokes through the device routes, or the card routes of older cores", async () => {
    const { core: fake, service } = await connected();
    await service.changeDevices({ kind: "rename", id: "P1A2B3C4", name: "  Work phone " });
    await service.changeDevices({ kind: "revoke", id: "CARD01" });
    expect(fake.requests.filter((req) => req.method === "POST").map((req) => req.url)).toEqual([
      "/api/devices/P1A2B3C4/rename",
      "/api/devices/CARD01/revoke",
    ]);
    expect(bodiesOf(fake, "POST", "/api/devices/P1A2B3C4/rename")).toEqual([
      { name: "Work phone" },
    ]);
    await fake.close();
    core = createFakeCore({ legacy: true });
    await core.listen(socketPath);
    await service.changeDevices({ kind: "rename", id: "CARD01", name: "Desk" });
    expect(core.requests.filter((req) => req.method === "POST").map((req) => req.url)).toEqual([
      "/api/cards/CARD01/rename",
    ]);
    expect(await service.changeDevices({ kind: "offer-create", name: "" })).toMatchObject({
      result: { outcome: "unsupported" },
    });
  });

  it("reads and changes card settings with the core's values", async () => {
    const { core: fake, service } = await connected();
    expect(await service.getCardSettings({ id: "CARD01" })).toEqual({
      state: "connected",
      card: {
        card: "CARD01",
        name: "Lin",
        settings: {
          readout: "never",
          screenOffBattery: 30,
          screenOffPower: 60,
          autoLock: 300,
          volume: 8,
          network: "ask",
        },
        syncedAt: 1_796_931_000,
        pending: false,
      },
    });
    const changed = await service.changeCardSettings({
      id: "CARD01",
      settings: { volume: 4, screenOffPower: 0 },
    });
    expect(changed).toMatchObject({
      result: { outcome: "applied" },
      card: { settings: { volume: 4, screenOffPower: 0 }, pending: true },
    });
    expect(bodiesOf(fake, "POST", "/api/cards/CARD01/state")).toEqual([
      { settings: { volume: 4, screen_off_ac_s: 0 } },
    ]);
    expect(await service.getCardSettings({ id: "P1A2B3C4" })).toEqual({
      state: "connected",
      card: null,
    });
    await expect(
      service.changeCardSettings({ id: "CARD01", settings: { volume: 11 } }),
    ).rejects.toMatchObject({ code: "anet-local.invalid-request" });
    await expect(
      service.changeCardSettings({ id: "CARD01", name: "A name that is far too long" }),
    ).rejects.toMatchObject({ code: "anet-local.invalid-request" });
  });
});

describe("provider keys", () => {
  it("sends a key once, never returns or logs it, and clears it with null", async () => {
    const logger = quietLogger();
    core = createFakeCore();
    await core.listen(socketPath);
    const { service } = serviceFor("darwin", logger);
    const key = "sk-test-0123456789abcdef";
    const set = await service.changeProvider({ provider: "minimax", key: `  ${key} ` });
    expect(set).toMatchObject({
      result: { outcome: "applied" },
      providers: { minimax: { configured: true } },
    });
    expect(core.secrets.minimax).toBe(key);
    expect(JSON.stringify(set)).not.toContain(key);
    const read = await service.getProviders();
    expect(JSON.stringify(read)).not.toContain(key);
    const cleared = await service.changeProvider({ provider: "minimax", key: null });
    expect(cleared).toMatchObject({ providers: { minimax: { configured: false } } });
    expect(core.secrets.minimax).toBeUndefined();
    expect(bodiesOf(core, "POST", "/api/providers/minimax")).toEqual([{ key }, { key: "" }]);
    const calls = JSON.stringify([
      logger.debug.mock.calls,
      logger.info.mock.calls,
      logger.warn.mock.calls,
      logger.error.mock.calls,
    ]);
    expect(calls).not.toContain(key);
    // 不合规的密钥在 Host 内拒绝，错误中不含密钥。
    const bad = `${key}\nsecond line`;
    const error = await service
      .changeProvider({ provider: "openai", key: bad })
      .catch((caught: unknown) => caught as Error);
    expect(error).toMatchObject({ code: "anet-local.invalid-request" });
    expect((error as Error).message).not.toContain(key);
  });

  it("sets non-secret provider settings, tests a provider and reports refusals", async () => {
    const { core: fake, service } = await connected();
    expect(
      await service
        .changeProvider({ provider: "openai", baseURL: "ftp://example.org", model: "x" })
        .catch((caught: unknown) => caught),
    ).toMatchObject({ code: "anet-local.invalid-request" });
    const reply = await service.changeProvider({
      provider: "openai",
      baseURL: "http://127.0.0.1:8080/v1",
      model: "qwen3",
    });
    expect(reply).toMatchObject({
      providers: { openai: { baseURL: "http://127.0.0.1:8080/v1", model: "qwen3" } },
    });
    expect(await service.testProvider({ provider: "minimax" })).toMatchObject({
      result: { outcome: "refused", refusal: { code: "provider_not_configured" } },
    });
    fake.secrets.minimax = "configured";
    expect(await service.testProvider({ provider: "minimax" })).toMatchObject({
      result: { outcome: "done", reply: "Two.", ms: 640 },
    });
    const engines = await service.getEngines();
    expect(engines).toMatchObject({
      engines: {
        servers: [{ name: "Ollama", baseURL: "http://127.0.0.1:11434/v1", models: ["qwen3:4b"] }],
        intent: { installed: true, loaded: false },
        asr: { installed: false, supported: false },
      },
    });
    expect(await service.changeEngine({ engine: "intent", action: "start" })).toMatchObject({
      result: { outcome: "applied" },
      engines: { intent: { loaded: true } },
    });
    expect(await service.changeEngine({ engine: "asr", action: "install" })).toMatchObject({
      result: { outcome: "refused", refusal: { code: "engine_unavailable" } },
    });
  });
});

describe("change notifications", () => {
  it("long-polls a 0.3.0 core and maps its attention items without the core's texts", async () => {
    core = createFakeCore({ version: "0.3.0", mode: "background" });
    await core.listen(socketPath);
    const { service } = serviceFor();
    expect(await service.waitForChanges()).toEqual({
      state: "connected",
      changes: {
        seq: 5,
        changed: false,
        attention: [
          { code: "pairing_request", severity: "decision", service: null, session: "s1" },
          { code: "service_not_ready", severity: "problem", service: "chat", session: null },
        ],
      },
    });
    const next = await service.waitForChanges({ since: 5 });
    expect(next).toMatchObject({ changes: { seq: 6, changed: true } });
    expect(JSON.stringify(next)).not.toContain("482913");
    expect(core.requests.map((req) => req.url)).toEqual([
      "/api/changes",
      "/api/changes?since=5&wait=20",
    ]);
    await expect(service.waitForChanges({ since: -1 })).rejects.toMatchObject({
      code: "anet-local.invalid-request",
    });
  });

  it("reports no change notifications for an older core", async () => {
    const { service } = await connected();
    expect(await service.waitForChanges({ since: 3 })).toEqual({
      state: "connected",
      changes: null,
    });
  });
});

describe("data and diagnostics", () => {
  it("reads storage, adds and deletes memory, searches and deletes a recording", async () => {
    const { core: fake, service } = await connected();
    const storage = await service.getStorage();
    expect(storage).toMatchObject({
      storage: {
        memory: { count: 1 },
        files: { count: 1, bytes: 32000 },
        databaseBytes: 409600,
        memories: [{ id: 3, text: "Prefers tea" }],
        recordings: [{ cid: "bafkreiabc123def456", name: "memo.wav", size: 32000 }],
      },
    });
    const added = await service.changeStorage({ kind: "memory-add", text: " Likes jasmine tea " });
    expect(added).toMatchObject({
      result: { outcome: "applied" },
      storage: { memory: { count: 2 } },
    });
    expect(bodiesOf(fake, "POST", "/api/storage/memory")).toEqual([{ text: "Likes jasmine tea" }]);
    expect(await service.searchMemory({ query: "likes" })).toMatchObject({
      result: { outcome: "done", items: [{ text: "Likes jasmine tea", score: 0.82 }] },
    });
    expect(await service.changeStorage({ kind: "memory-delete", id: 3 })).toMatchObject({
      storage: { memories: [{ text: "Likes jasmine tea" }] },
    });
    expect(
      await service.changeStorage({ kind: "recording-delete", cid: "bafkreiabc123def456" }),
    ).toMatchObject({ storage: { recordings: [] } });
    await expect(service.changeStorage({ kind: "memory-add", text: "   " })).rejects.toMatchObject({
      code: "anet-local.invalid-request",
    });
  });

  it("reads the run state, policy, files and permissions, and controls the node", async () => {
    const { core: fake, service } = await connected();
    const reply = await service.getDiagnostics();
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.diagnostics).toMatchObject({
      uptime: 3600,
      gateway: { listening: true, port: 47300, addresses: ["192.168.1.20"], error: null },
      capabilityInterface: { ok: true, error: null },
      files: {
        dataDir: "/Users/owner/Library/Application Support/ANetLocal",
        log: "/Users/owner/Library/Logs/ANetLocal.log",
        apiSocket: "/Users/owner/.anet-local/run/api.sock",
      },
      secretsBackend: "keychain",
      // 0.2.x 只有本地网络的判断（GET /api/status 的 pairing.localNetwork）。
      permissions: [{ id: "local-network", state: "denied", detail: null, needed: true }],
    });
    expect(await service.changeNode({ action: "restart" })).toMatchObject({
      result: { outcome: "applied" },
      node: { running: true },
    });
    expect(
      fake.requests.some((req) => req.method === "POST" && req.url === "/api/node/restart"),
    ).toBe(true);
    const usage = await service.getUsage({ hours: 168 });
    expect(usage).toMatchObject({
      usage: {
        hours: 168,
        totals: { calls: 11, failures: 1 },
        byCapability: [{ capability: "llm.chat/1", calls: 9 }, { capability: "speech.asr/1" }],
        recent: [{ ok: true }, { ok: false, error: "rate_limited" }],
      },
    });
  });

  it("takes permissions from a 0.3.0 core, in either shape", async () => {
    core = createFakeCore({
      version: "0.3.0",
      mode: "background",
      permissions: {
        localNetwork: { state: "allowed", detail: "", needed: true },
        speechRecognition: { state: "denied", needed: false, instruction: "" },
        keychain: { backend: "keychain", state: "locked", instruction: "Log in again." },
      },
    });
    await core.listen(socketPath);
    const { service } = serviceFor();
    expect(await service.getDiagnostics()).toMatchObject({
      diagnostics: {
        permissions: [
          { id: "local-network", state: "granted", detail: null, needed: true },
          { id: "speech-recognition", state: "denied", detail: null, needed: false },
          { id: "keychain", state: "restricted", detail: "Log in again.", needed: true },
        ],
      },
    });
    expect(await service.getCore()).toMatchObject({
      core: { version: "0.3.0", mode: "background" },
    });
    expect(
      mapPermissions({
        permissions: [{ id: "speechRecognition", state: "denied" }, { state: "x" }, "bad"],
      }),
    ).toEqual([{ id: "speech-recognition", state: "denied", detail: null, needed: true }]);
    expect(mapPermissions({ keychain: { state: "not used" } })).toBeNull();
  });
});
