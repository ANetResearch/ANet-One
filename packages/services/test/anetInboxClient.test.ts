import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ANetInboxApiError,
  ANetInboxTransportError,
  createANetInboxClient,
} from "../src/anet-inbox/inboxClient.js";
import { resolveANetInboxSocket } from "../src/anet-inbox/inboxPaths.js";

/* ANet Inbox 本机接口客户端（specs/anet-inbox-link.md「Interface to ANet Inbox」）：
   以 Unix 套接字上的假 HTTP 服务器验证请求的方法、路径与正文，以及应答校验和各类失败。 */

interface Recorded {
  readonly method: string;
  readonly url: string;
  readonly headers: IncomingMessage["headers"];
  readonly body: string;
}

type Handler = (req: Recorded, res: ServerResponse) => void;

let dir: string;
let socketPath: string;
let server: Server | null;
let recorded: Recorded[];

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json" });
  res.end(body);
}

async function serve(handler: Handler): Promise<void> {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const entry: Recorded = {
        method: req.method ?? "",
        url: req.url ?? "",
        headers: req.headers,
        body: Buffer.concat(chunks).toString("utf8"),
      };
      recorded.push(entry);
      handler(entry, res);
    });
  });
  await new Promise<void>((resolve) => server!.listen(socketPath, resolve));
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-client-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "inbox.sock");
  server = null;
  recorded = [];
});

afterEach(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server!.close(() => resolve()));
  }
  await rm(dir, { recursive: true, force: true });
});

const DEVICE = {
  aid: "card-1.agentnetwork.org.cn",
  kind: "card",
  name: "Card",
  features: ["ask"],
  limits: { max_text: 4000 },
  max_risk: 1,
  added: 1_765_000_000,
  allowed_by_us: true,
  last_seen: 1_765_000_100,
};

describe("socket location", () => {
  it("uses $ANET_INBOX_DIR made absolute, else ~/.anet-inbox", () => {
    expect(
      resolveANetInboxSocket({
        env: { ANET_INBOX_DIR: "inbox-s" },
        platform: "linux",
        homeDir: "/home/owner",
        cwd: "/work",
      }),
    ).toEqual({ supported: true, socketPath: "/work/inbox-s/run/inbox.sock" });
    expect(
      resolveANetInboxSocket({ env: {}, platform: "darwin", homeDir: "/Users/owner", cwd: "/" }),
    ).toEqual({ supported: true, socketPath: "/Users/owner/.anet-inbox/run/inbox.sock" });
  });

  it("reports Windows as unsupported", () => {
    expect(resolveANetInboxSocket({ env: {}, platform: "win32" })).toEqual({ supported: false });
  });
});

describe("requests", () => {
  it("reads the status with a fresh connection and validates the reply", async () => {
    await serve((_req, res) =>
      sendJson(res, 200, {
        aid: "node.agentnetwork.org.cn",
        name: "Desk",
        version: "0.1.0",
        config_writer: "inbox",
        devices: null,
        pending: null,
        outbox: {},
        node_up: true,
        future_field: { nested: true },
      }),
    );
    const status = await createANetInboxClient({ socketPath }).status();
    expect(status).toEqual({
      aid: "node.agentnetwork.org.cn",
      name: "Desk",
      version: "0.1.0",
      devices: [],
      pending: null,
      node_up: true,
    });
    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({ method: "GET", url: "/v1/status", body: "" });
    expect(recorded[0]!.headers).toMatchObject({
      host: "inbox",
      accept: "application/json",
      connection: "close",
    });
  });

  it("treats null lists as empty and skips malformed entries", async () => {
    await serve((req, res) => {
      if (req.url === "/v1/devices") {
        sendJson(res, 200, { devices: [DEVICE, { aid: 42 }, { ...DEVICE, aid: "phone-1" }] });
        return;
      }
      sendJson(res, 200, { seq: 7, name: "Desk", asks: null, recent: null, inboxes: null });
    });
    const client = createANetInboxClient({ socketPath });
    const devices = await client.devices();
    expect(devices.map((device) => device.aid)).toEqual(["card-1.agentnetwork.org.cn", "phone-1"]);
    expect(devices[0]).not.toHaveProperty("features");
    expect(await client.panel()).toEqual({
      seq: 7,
      name: "Desk",
      asks: [],
      recent: [],
      inboxes: [],
    });
  });

  it("builds the message query from the given filters only", async () => {
    await serve((_req, res) => sendJson(res, 200, { messages: null }));
    const client = createANetInboxClient({ socketPath });
    expect(await client.messages({ thread: "agent", after: 12.7, limit: 100 })).toEqual([]);
    expect(await client.messages()).toEqual([]);
    expect(recorded.map((entry) => entry.url)).toEqual([
      "/v1/messages?thread=agent&after=12&limit=100",
      "/v1/messages",
    ]);
  });

  it("posts answers, messages and notices as JSON", async () => {
    await serve((req, res) => {
      if (req.url === "/v1/panel/answer") {
        sendJson(res, 200, { id: "a1", state: "answered", accepted: true, choice: 0 });
      } else if (req.url === "/v1/panel/send") {
        sendJson(res, 200, { id: "m1" });
      } else {
        sendJson(res, 200, { id: "n1", devices: 3 });
      }
    });
    const client = createANetInboxClient({ socketPath });
    expect(await client.answer({ id: "a1", inbox: "", choice: 0, hold: true })).toEqual({
      id: "a1",
      state: "answered",
      accepted: true,
      choice: 0,
    });
    expect(await client.send({ inbox: "up.agentnetwork.org.cn", text: "Status?" })).toEqual({
      id: "m1",
    });
    expect(await client.notify({ text: "Back at 6", kind: "text" })).toEqual({
      id: "n1",
      devices: 3,
    });
    expect(
      recorded.map((entry) => ({ method: entry.method, url: entry.url, body: entry.body })),
    ).toEqual([
      {
        method: "POST",
        url: "/v1/panel/answer",
        body: JSON.stringify({ id: "a1", inbox: "", choice: 0, hold: true }),
      },
      {
        method: "POST",
        url: "/v1/panel/send",
        body: JSON.stringify({ inbox: "up.agentnetwork.org.cn", text: "Status?" }),
      },
      {
        method: "POST",
        url: "/v1/notify",
        body: JSON.stringify({ text: "Back at 6", kind: "text" }),
      },
    ]);
    expect(recorded[0]!.headers["content-type"]).toBe("application/json");
  });
});

describe("refusals and failures", () => {
  it("turns a 422 reply into an API error with the Inbox's code", async () => {
    await serve((_req, res) =>
      sendJson(res, 422, { error: "closed", message: "already answered on Card" }),
    );
    const error = await createANetInboxClient({ socketPath })
      .answer({ id: "a1", inbox: "", choice: 0, hold: false })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetInboxApiError);
    expect(error).toMatchObject({ code: "closed", httpStatus: 422 });
  });

  it("names a plain-text error reply by its HTTP status", async () => {
    await serve((_req, res) => {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("404 page not found\n");
    });
    const error = await createANetInboxClient({ socketPath })
      .status()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetInboxApiError);
    expect(error).toMatchObject({ code: "http_404", httpStatus: 404 });
  });

  it("reports a missing socket", async () => {
    const error = await createANetInboxClient({ socketPath })
      .status()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetInboxTransportError);
    expect(error).toMatchObject({ reason: "socket-missing" });
  });

  it("reports a path that nobody listens on as a failed connection", async () => {
    await writeFile(socketPath, "");
    const error = await createANetInboxClient({ socketPath })
      .status()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetInboxTransportError);
    expect(error).toMatchObject({ reason: "connection-failed" });
  });

  it("gives up when the Inbox does not reply in time", async () => {
    await serve(() => {
      // 不应答，等待客户端的截止时间。
    });
    const started = Date.now();
    const error = await createANetInboxClient({ socketPath, timeoutMs: 150 })
      .status()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetInboxTransportError);
    expect(error).toMatchObject({ reason: "timeout" });
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it("rejects replies above the size limit", async () => {
    await serve((_req, res) => sendJson(res, 200, { messages: [], padding: "x".repeat(4096) }));
    const error = await createANetInboxClient({ socketPath, maxResponseBytes: 1024 })
      .messages()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ANetInboxTransportError);
    expect(error).toMatchObject({ reason: "bad-response" });
  });

  it("rejects malformed and mis-shaped replies", async () => {
    await serve((req, res) => {
      if (req.url === "/v1/status") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end("{not json");
        return;
      }
      sendJson(res, 200, { devices: "none" });
    });
    const client = createANetInboxClient({ socketPath });
    await expect(client.status()).rejects.toMatchObject({ reason: "bad-response" });
    await expect(client.devices()).rejects.toMatchObject({ reason: "bad-response" });
  });
});
