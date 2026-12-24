import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import { ANET_INBOX_REMOTE_READ_ONLY_REFUSAL } from "../src/anet-inbox/contract.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* The ANet page's pairing, device removal and accept switch (ia-spec 2.8.2, 2.8.3): the service
   calls the Inbox's local interface over a Unix socket; replies are mapped, refusals are results,
   transport failures are the offline states, and the phone's instance refuses every change. */

interface Recorded {
  readonly method: string;
  readonly url: string;
  readonly body: string;
}

type Handler = (req: Recorded, res: ServerResponse) => void;

let dir: string;
let socketPath: string;
let server: Server | null;
let recorded: Recorded[];

const quietLogger: ServiceLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

async function serve(handler: Handler): Promise<void> {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const entry: Recorded = {
        method: req.method ?? "",
        url: req.url ?? "",
        body: Buffer.concat(chunks).toString("utf8"),
      };
      recorded.push(entry);
      handler(entry, res);
    });
  });
  await new Promise<void>((resolve) => server!.listen(socketPath, resolve));
}

function service() {
  return createANetInboxService({
    resolveSocket: () => ({ supported: true, socketPath }),
    createClient: (path) => createANetInboxClient({ socketPath: path, timeoutMs: 2_000 }),
    logger: quietLogger,
  });
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-pairing-"));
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

const PAIR_TEXT = "anet-inbox:1;aid=desk.agentnetwork.org.cn;code=K7Q2;name=Desk;exp=1765000600";

describe("openPairing", () => {
  it("calls POST /v1/pair with {minutes} and maps {text, code, expires, aid}", async () => {
    await serve((_req, res) =>
      sendJson(res, 200, {
        text: PAIR_TEXT,
        code: "K7Q2",
        expires: 1_765_000_600,
        aid: "desk.agentnetwork.org.cn",
      }),
    );
    const reply = await service().openPairing(10);
    expect(recorded).toEqual([{ method: "POST", url: "/v1/pair", body: '{"minutes":10}' }]);
    expect(reply).toEqual({
      state: "connected",
      result: {
        outcome: "open",
        pairing: {
          text: PAIR_TEXT,
          code: "K7Q2",
          expires: 1_765_000_600,
          aid: "desk.agentnetwork.org.cn",
        },
      },
    });
  });

  it("turns a refusal of the Inbox into a result", async () => {
    await serve((_req, res) =>
      sendJson(res, 409, { error: "not_writer", message: "another program owns this node" }),
    );
    const reply = await service().openPairing(3);
    expect(reply).toEqual({
      state: "connected",
      result: {
        outcome: "refused",
        reason: "not_writer",
        detail: "another program owns this node",
      },
    });
  });

  it("refuses minutes outside 1–10 before calling the Inbox", async () => {
    await serve((_req, res) => sendJson(res, 200, {}));
    await expect(service().openPairing(0)).rejects.toThrow(/minutes/);
    await expect(service().openPairing(11)).rejects.toThrow(/minutes/);
    await expect(service().openPairing(2.5)).rejects.toThrow(/minutes/);
    expect(recorded).toEqual([]);
  });

  it("reports not-installed without a socket, and unavailable for a bad reply", async () => {
    expect(await service().openPairing(10)).toEqual({ state: "not-installed" });
    await serve((_req, res) => sendJson(res, 200, { text: "" }));
    const reply = await service().openPairing(10);
    expect(reply).toMatchObject({ state: "unavailable", reason: "bad-response" });
  });

  it("reports unsupported where the Inbox cannot run", async () => {
    const unsupported = createANetInboxService({
      resolveSocket: () => ({ supported: false }),
      logger: quietLogger,
    });
    expect(await unsupported.openPairing(10)).toEqual({ state: "unsupported" });
  });
});

describe("removeDevice", () => {
  it("calls POST /v1/devices/remove with the AID", async () => {
    await serve((_req, res) => sendJson(res, 200, { ok: true }));
    const reply = await service().removeDevice(" phone-1.agentnetwork.org.cn ");
    expect(recorded).toEqual([
      {
        method: "POST",
        url: "/v1/devices/remove",
        body: '{"aid":"phone-1.agentnetwork.org.cn"}',
      },
    ]);
    expect(reply).toEqual({ state: "connected", result: { outcome: "removed" } });
  });

  it("maps unknown_device to a refusal", async () => {
    await serve((_req, res) =>
      sendJson(res, 422, { error: "unknown_device", message: "no device x" }),
    );
    expect(await service().removeDevice("x")).toEqual({
      state: "connected",
      result: { outcome: "refused", reason: "unknown_device", detail: "no device x" },
    });
  });

  it("maps a stopped Inbox to unavailable", async () => {
    await serve((_req, res) => {
      res.destroy();
    });
    const reply = await service().removeDevice("phone-1");
    expect(reply.state).toBe("unavailable");
  });
});

/** `GET /v1/status` of an Inbox of contract 1.3 (ANet Inbox 0.4), or of an older one. */
function status(contract: string) {
  return {
    aid: "this.agentnetwork.org.cn",
    name: "MacBook Pro",
    version: contract === "1.3" ? "0.4.0" : "0.3.2",
    devices: [],
    node_up: true,
    contract,
    features: contract === "1.3" ? ["live", "presence", "start", "delegate"] : [],
  };
}

/* The switch "Accept subtasks from {name}" uses the contract 1.3 pair listOwnerComputers and
   setAcceptWork (oneContract.ts), the one accept-switch API of the service. */
describe("the accept switch", () => {
  const COMPUTERS = {
    computers: [
      {
        aid: "mini.agentnetwork.org.cn",
        name: "Mac mini",
        via: "upstream",
        accept: false,
        takes: true,
      },
      {
        aid: "server.agentnetwork.org.cn",
        name: "Linux server",
        via: "device",
        accept: true,
        takes: false,
        last_seen: 1_765_000_100,
      },
    ],
  };

  it("lists the computers of GET /v1/computers", async () => {
    await serve((req, res) =>
      req.url === "/v1/status" ? sendJson(res, 200, status("1.3")) : sendJson(res, 200, COMPUTERS),
    );
    const reply = await service().listOwnerComputers();
    expect(recorded.map((entry) => `${entry.method} ${entry.url}`)).toEqual([
      "GET /v1/status",
      "GET /v1/computers",
    ]);
    expect(reply).toEqual({
      state: "connected",
      supported: true,
      computers: [
        {
          aid: "mini.agentnetwork.org.cn",
          name: "Mac mini",
          via: "upstream",
          acceptsWork: false,
          takesWork: true,
          lastSeen: null,
        },
        {
          aid: "server.agentnetwork.org.cn",
          name: "Linux server",
          via: "device",
          acceptsWork: true,
          takesWork: false,
          lastSeen: 1_765_000_100,
        },
      ],
    });
  });

  it("is not supported by an Inbox older than 0.4", async () => {
    await serve((req, res) =>
      req.url === "/v1/status"
        ? sendJson(res, 200, status("1.2"))
        : sendJson(res, 404, { error: "not_found" }),
    );
    expect(await service().listOwnerComputers()).toEqual({
      state: "connected",
      supported: false,
      computers: [],
    });
    expect(recorded.map((entry) => entry.url)).toEqual(["/v1/status"]);
  });

  it("calls POST /v1/computers/accept and maps the computer", async () => {
    await serve((_req, res) =>
      sendJson(res, 200, {
        aid: "mini.agentnetwork.org.cn",
        name: "Mac mini",
        via: "upstream",
        accept: true,
        takes: true,
      }),
    );
    const reply = await service().setAcceptWork({ computer: "Mac mini", accept: true });
    expect(recorded).toEqual([
      {
        method: "POST",
        url: "/v1/computers/accept",
        body: '{"computer":"Mac mini","accept":true}',
      },
    ]);
    expect(reply).toEqual({
      state: "connected",
      result: {
        outcome: "done",
        computer: {
          aid: "mini.agentnetwork.org.cn",
          name: "Mac mini",
          via: "upstream",
          acceptsWork: true,
          takesWork: true,
          lastSeen: null,
        },
      },
    });
  });

  it("maps unknown_computer and an old Inbox to refusals", async () => {
    await serve((req, res) =>
      req.body.includes("Nowhere")
        ? sendJson(res, 422, { error: "unknown_computer", message: "" })
        : sendJson(res, 404, { error: "not_found" }),
    );
    expect(await service().setAcceptWork({ computer: "Nowhere", accept: true })).toEqual({
      state: "connected",
      result: { outcome: "refused", reason: "unknown_computer", detail: null },
    });
    expect(await service().setAcceptWork({ computer: "Mac mini", accept: false })).toEqual({
      state: "connected",
      result: { outcome: "refused", reason: "not_supported", detail: null },
    });
  });

  it("checks its input", async () => {
    await expect(service().setAcceptWork({ computer: "", accept: true })).rejects.toThrow(
      /computer/,
    );
    await expect(
      service().setAcceptWork({ computer: "Mac mini", accept: "yes" as unknown as boolean }),
    ).rejects.toThrow(/accept/);
  });
});

describe("the phone's instance", () => {
  it("refuses pairing, removal and the switch without reaching the Inbox, and reads the list", async () => {
    await serve((req, res) =>
      req.url === "/v1/status"
        ? sendJson(res, 200, status("1.3"))
        : sendJson(res, 200, { computers: [] }),
    );
    const phone = scopeANetInboxServiceForRemoteControl(service());
    const refused = {
      state: "connected",
      result: { outcome: "refused", reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL, detail: null },
    };
    expect(await phone.openPairing(10)).toEqual(refused);
    expect(await phone.removeDevice("phone-1")).toEqual(refused);
    expect(await phone.setAcceptWork({ computer: "Mac mini", accept: true })).toEqual(refused);
    expect(recorded).toEqual([]);
    expect(await phone.listOwnerComputers()).toEqual({
      state: "connected",
      supported: true,
      computers: [],
    });
    expect(recorded.map((entry) => entry.url)).toEqual(["/v1/status", "/v1/computers"]);
  });
});
