import { createServer, type Server } from "node:http";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ANetLocalApiError,
  ANetLocalTransportError,
  createANetLocalClient,
} from "../src/anet-local/localClient.js";
import { resolveANetLocalSocket } from "../src/anet-local/localPaths.js";
import { AID_A, AID_B, createFakeCore, type FakeCore } from "./fixtures/fakeANetLocalCore.js";

/* ANet Local 本机接口客户端（specs/anet-local-core-link.md「Interface to ANet Local」）：
   以 Unix 套接字上按 ANet Local 0.2.0 应答的假核心验证每个请求的方法、路径与正文，应答校验，
   较早的核心（0.1.x），以及各类失败。 */

let dir: string;
let socketPath: string;
let core: FakeCore | null;
let raw: Server | null;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-local-client-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "api.sock");
  core = null;
  raw = null;
});

afterEach(async () => {
  await core?.close();
  if (raw) {
    raw.closeAllConnections();
    await new Promise<void>((resolve) => raw!.close(() => resolve()));
  }
  await rm(dir, { recursive: true, force: true });
});

async function startCore(options: { legacy?: boolean; headless?: boolean } = {}) {
  core = createFakeCore(options);
  await core.listen(socketPath);
  return core;
}

async function serveRaw(handler: (res: import("node:http").ServerResponse) => void) {
  raw = createServer((_req, res) => handler(res));
  await new Promise<void>((resolve) => raw!.listen(socketPath, resolve));
}

describe("socket location", () => {
  it("uses $ANET_LOCAL_DIR made absolute, else ~/.anet-local", () => {
    expect(
      resolveANetLocalSocket({
        env: { ANET_LOCAL_DIR: "local-s" },
        platform: "darwin",
        homeDir: "/Users/owner",
        cwd: "/work",
      }),
    ).toEqual({
      supported: true,
      socketPath: "/work/local-s/run/api.sock",
      whenMissing: "not-installed",
    });
    expect(
      resolveANetLocalSocket({ env: {}, platform: "darwin", homeDir: "/Users/owner", cwd: "/" }),
    ).toEqual({
      supported: true,
      socketPath: "/Users/owner/.anet-local/run/api.sock",
      whenMissing: "not-installed",
    });
  });

  it("honours ANet Local's own $ANETLOCAL_RUN after the $ANET_LOCAL_DIR override", () => {
    expect(
      resolveANetLocalSocket({
        env: { ANETLOCAL_RUN: "/tmp/local-run" },
        platform: "darwin",
        homeDir: "/Users/owner",
        cwd: "/",
      }),
    ).toMatchObject({ socketPath: "/tmp/local-run/api.sock" });
    expect(
      resolveANetLocalSocket({
        env: { ANETLOCAL_RUN: "/tmp/local-run", ANET_LOCAL_DIR: "/tmp/local-dir" },
        platform: "darwin",
        homeDir: "/Users/owner",
        cwd: "/",
      }),
    ).toMatchObject({ socketPath: "/tmp/local-dir/run/api.sock" });
  });

  it("reports a missing socket as unsupported outside macOS, and Windows as unsupported", () => {
    expect(
      resolveANetLocalSocket({ env: {}, platform: "linux", homeDir: "/home/owner", cwd: "/" }),
    ).toMatchObject({ supported: true, whenMissing: "unsupported" });
    expect(resolveANetLocalSocket({ env: {}, platform: "win32" })).toEqual({ supported: false });
  });
});

describe("requests against a 1.0 core", () => {
  it("reads the core with a fresh connection and validates the reply", async () => {
    const fake = await startCore();
    const reply = await createANetLocalClient({ socketPath }).core();
    expect(reply).toMatchObject({
      api: "1.0",
      app: { name: "ANet Local", version: "0.2.0", build: "202612110341" },
      platform: "macos",
      os: "Version 27.2",
    });
    expect(reply?.features).toContain("services.grants");
    expect(fake.requests[0]).toMatchObject({ method: "GET", url: "/api/core", body: "" });
    expect(fake.requests[0]!.headers).toMatchObject({
      host: "anet-local",
      accept: "application/json",
      connection: "close",
    });
  });

  it("sends every route with its method, path and body", async () => {
    const fake = await startCore();
    const client = createANetLocalClient({ socketPath });
    await client.settings();
    await client.updateSettings({ "llm.autostart": true });
    await client.services();
    await client.service("chat");
    await client.updateService("chat", { scope: "people" });
    await client.updateService("chat", { limits: { peer: null } });
    await client.putGrant("chat", { aid: AID_B, enabled: false });
    await client.revokeGrant("chat", AID_B);
    await client.serviceUsage("chat", 24);
    await client.engines();
    await client.localModel("select", { model: "qwen3-1.7b" });
    await client.localModel("start", {});
    await client.providers();
    await client.node();
    await client.nodeSetup({ hub: "https://hub.example.org", name: "Desk" });
    await client.tryCapability({ capability: "llm.chat/1", args: { messages: [] } });
    await client.updateProvider("minimax", { chatModel: "M2" });
    await client.testProvider("apple");
    await client.engineAction("intent", "start");
    await client.devices();
    await client.devicePost("/api/cards/pair", { seconds: 120 });
    await client.createPairOffer({ kind: "phone", name: "Work" });
    await client.cardState("CARD01");
    await client.updateCardState("CARD01", { settings: { volume: 5 } });
    await client.storage();
    await client.storagePost("/api/storage/memory", { text: "Tea" });
    await client.recall("tea");
    await client.status();
    await client.nodeDetails();
    await client.nodeAction("sync");
    await client.usage(168);
    expect(await client.permissions()).toBeNull();
    expect(fake.requests.map((req) => [req.method, req.url, req.body])).toEqual([
      ["GET", "/api/settings", ""],
      ["POST", "/api/settings", '{"llm.autostart":true}'],
      ["GET", "/api/services", ""],
      ["GET", "/api/services/chat", ""],
      ["POST", "/api/services/chat", '{"scope":"people"}'],
      ["POST", "/api/services/chat", '{"limits":{"peer":null}}'],
      ["POST", "/api/services/chat/grants", `{"aid":"${AID_B}","enabled":false}`],
      ["POST", `/api/services/chat/grants/${AID_B}/revoke`, "{}"],
      ["GET", "/api/services/chat/usage?hours=24", ""],
      ["GET", "/api/engines", ""],
      ["POST", "/api/engines/mlx/select", '{"model":"qwen3-1.7b"}'],
      ["POST", "/api/engines/mlx/start", "{}"],
      ["GET", "/api/providers", ""],
      ["GET", "/api/node", ""],
      ["POST", "/api/node/setup", '{"hub":"https://hub.example.org","name":"Desk"}'],
      ["POST", "/api/try", '{"capability":"llm.chat/1","args":{"messages":[]}}'],
      ["POST", "/api/providers/minimax", '{"chatModel":"M2"}'],
      ["POST", "/api/providers/apple/test", "{}"],
      ["POST", "/api/engines/intent/start", "{}"],
      ["GET", "/api/cards", ""],
      ["POST", "/api/cards/pair", '{"seconds":120}'],
      ["POST", "/api/devices/pair-offer", '{"kind":"phone","name":"Work"}'],
      ["GET", "/api/cards/CARD01/state", ""],
      ["POST", "/api/cards/CARD01/state", '{"settings":{"volume":5}}'],
      ["GET", "/api/storage", ""],
      ["POST", "/api/storage/memory", '{"text":"Tea"}'],
      ["POST", "/api/storage/recall", '{"query":"tea"}'],
      ["GET", "/api/status", ""],
      ["GET", "/api/node", ""],
      ["POST", "/api/node/sync", "{}"],
      ["GET", "/api/usage?hours=168", ""],
      ["GET", "/api/permissions", ""],
    ]);
    expect(fake.requests[1]!.headers["content-type"]).toBe("application/json");
  });

  it("drops unknown fields and skips malformed list entries", async () => {
    await startCore();
    const client = createANetLocalClient({ socketPath });
    const services = await client.services();
    expect(services.map((service) => service.key)).toEqual(["chat", "memory"]);
    expect(services[0]).not.toHaveProperty("future");
    expect(services[0]).not.toHaveProperty("peers");
    const usage = await client.serviceUsage("chat", 24);
    expect(usage.callers.map((caller) => caller.caller)).toEqual([AID_A, "CARD01"]);
    expect(usage.totals).toMatchObject({ calls: 12, failures: 1, refused: 1, limited: 2 });
    const setup = await client.nodeSetup({});
    expect(setup.steps.map((step) => step.id)).toEqual([
      "installed",
      "identity",
      "hub",
      "running",
      "capabilities",
    ]);
    const node = await client.node();
    expect(node.publicCapabilities).toEqual([{ id: "llm.chat/1" }]);
    const settings = await client.settings();
    expect(settings).toEqual({
      "llm.autostart": false,
      "llm.source": "modelscope",
      "inbox.wakeCards": true,
      launchAtLogin: false,
      version: "0.2.0",
      dataDir: "/Users/owner/Library/Application Support/ANetLocal",
      log: "/Users/owner/Library/Logs/ANetLocal.log",
      apiSocketPath: "/Users/owner/.anet-local/run/api.sock",
      secretsBackend: "keychain",
    });
    const devices = await client.devices();
    expect(devices.cards.map((device) => device.id)).toEqual(["CARD01", "P1A2B3C4"]);
  });
});

describe("an older core", () => {
  it("answers GET /api/core with null instead of an error", async () => {
    await startCore({ legacy: true });
    expect(await createANetLocalClient({ socketPath }).core()).toBeNull();
  });

  it("reports the missing 1.0 routes as refusals with the core's code", async () => {
    await startCore({ legacy: true });
    const client = createANetLocalClient({ socketPath });
    const usage = await client.serviceUsage("chat", 24).catch((caught: unknown) => caught);
    expect(usage).toBeInstanceOf(ANetLocalApiError);
    expect(usage).toMatchObject({ code: "not_found", httpStatus: 404 });
    const setup = await client.nodeSetup({}).catch((caught: unknown) => caught);
    expect(setup).toMatchObject({ code: "not_found", httpStatus: 404 });
    const grant = await client.putGrant("chat", { aid: AID_A }).catch((caught: unknown) => caught);
    expect(grant).toMatchObject({ code: "not_found", httpStatus: 404 });
  });
});

describe("failures", () => {
  it("turns an error reply into ANetLocalApiError with code and detail", async () => {
    await startCore();
    const error = await createANetLocalClient({ socketPath })
      .updateService("memory", { scope: "public" })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetLocalApiError);
    expect(error).toMatchObject({
      code: "personal_data_not_public",
      detail: "personal data",
      httpStatus: 400,
    });
  });

  it("keeps retry_after of a rate limit and turns an empty detail into null", async () => {
    await startCore();
    const client = createANetLocalClient({ socketPath });
    const limited = await client
      .tryCapability({ capability: "intent.classify", args: { text: "x" } })
      .catch((caught: unknown) => caught);
    expect(limited).toMatchObject({
      code: "rate_limited",
      detail: "intent: perCallerPerMinute",
      httpStatus: 429,
      retryAfter: 42,
    });
    const missing = await client
      .revokeGrant("chat", "bafynotthere")
      .catch((caught: unknown) => caught);
    expect(missing).toMatchObject({
      code: "no_such_grant",
      detail: null,
      httpStatus: 404,
      retryAfter: null,
    });
  });

  it("names an error reply without a body by its status", async () => {
    await serveRaw((res) => {
      res.writeHead(500);
      res.end("oops");
    });
    const error = await createANetLocalClient({ socketPath })
      .settings()
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: "http_500", detail: null, httpStatus: 500 });
  });

  it("reports a missing socket", async () => {
    const error = await createANetLocalClient({ socketPath })
      .settings()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetLocalTransportError);
    expect(error).toMatchObject({ reason: "socket-missing" });
  });

  it("reports a path that nobody listens on as a failed connection", async () => {
    await writeFile(socketPath, "");
    const error = await createANetLocalClient({ socketPath })
      .settings()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetLocalTransportError);
    expect(error).toMatchObject({ reason: "connection-failed" });
  });

  it("gives up when the core does not reply in time", async () => {
    await serveRaw(() => {
      // 不应答，等待客户端的截止时间。
    });
    const started = Date.now();
    const error = await createANetLocalClient({ socketPath, timeoutMs: 150 })
      .settings()
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ reason: "timeout" });
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it("rejects replies above the size limit and replies that are not JSON", async () => {
    await serveRaw((res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ services: [], padding: "x".repeat(4096) }));
    });
    const tooLarge = await createANetLocalClient({ socketPath, maxResponseBytes: 1024 })
      .services()
      .catch((caught: unknown) => caught);
    expect(tooLarge).toMatchObject({ reason: "bad-response" });
    const wrongShape = await createANetLocalClient({ socketPath })
      .engines()
      .catch((caught: unknown) => caught);
    expect(wrongShape).toMatchObject({ reason: "bad-response" });
  });
});
