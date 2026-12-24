import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ANetInboxApiError, createANetInboxClient } from "../src/anet-inbox/inboxClient.js";

/* The contract 1.3 local interface for ANet One (Inbox 0.4.0, docs/reference/local-api.rst
   "ANet One (1.3)" and "Computers and delegations (1.3)"), against a fake HTTP server on a Unix
   socket: methods, paths, bodies and the validation of the answers. */

interface Recorded {
  readonly method: string;
  readonly url: string;
  readonly body: unknown;
}

let dir: string;
let socketPath: string;
let server: Server | null;
let recorded: Recorded[];

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

async function serve(handler: (req: Recorded, res: ServerResponse) => void): Promise<void> {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      const entry = {
        method: req.method ?? "",
        url: req.url ?? "",
        body: text ? (JSON.parse(text) as unknown) : undefined,
      };
      recorded.push(entry);
      handler(entry, res);
    });
  });
  await new Promise<void>((resolve) => server!.listen(socketPath, resolve));
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-one-client-"));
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

const STATUS = {
  inbox: {
    aid: "inbox-1.agentnetwork.org.cn",
    name: "Studio",
    version: "0.4.0",
    contract: "1.3",
    features: ["live", "presence", "start", "delegate"],
  },
  registered: true,
  transcripts: true,
  tool_output: false,
};

describe("ANet Inbox client, contract 1.3", () => {
  it("registers, reads the status and unregisters", async () => {
    await serve((req, res) => {
      if (req.url === "/v1/one/bye") sendJson(res, 200, { ok: true, tasks: 2 });
      else sendJson(res, 200, STATUS);
    });
    const client = createANetInboxClient({ socketPath });
    const hello = await client.oneHello({ version: "4.10.0" });
    expect(hello).toMatchObject({
      registered: true,
      transcripts: true,
      tool_output: false,
    });
    expect(hello.inbox.contract).toBe("1.3");
    expect((await client.oneStatus()).inbox.features).toContain("delegate");
    expect(await client.oneBye()).toEqual({ tasks: 2 });
    expect(recorded.map((entry) => `${entry.method} ${entry.url}`)).toEqual([
      "POST /v1/one/hello",
      "GET /v1/one/status",
      "POST /v1/one/bye",
    ]);
    expect(recorded[0]!.body).toEqual({ version: "4.10.0" });
  });

  it("takes work with a waiting read and links its session", async () => {
    await serve((req, res) => {
      if (req.url.startsWith("/v1/one/work?")) {
        sendJson(res, 200, {
          work: {
            id: "t-1",
            kind: "new",
            title: "Draft the report",
            text: "Draft the quarterly report.",
            project: "p-web",
            from: "iPhone",
            notify: true,
            thread: "anet-one",
            created: 1_796_800_000,
          },
        });
      } else if (req.url === "/v1/one/work") {
        sendJson(res, 200, { work: null });
      } else {
        sendJson(res, 200, {
          session: "s-abc",
          ref: "inbox-1/s-abc",
          epoch: "e1",
          rev: 3,
          transcripts: true,
          tool_output: true,
          full: true,
        });
      }
    });
    const client = createANetInboxClient({ socketPath });
    const work = await client.oneWork({ waitSeconds: 90 });
    expect(work).toMatchObject({
      id: "t-1",
      kind: "new",
      project: "p-web",
      from: "iPhone",
    });
    expect(work!.role).toBe("");
    expect(await client.oneWork({ waitSeconds: 0 })).toBeNull();
    const reply = await client.oneLinkWork("t-1", {
      workspace: "w1",
      session: "s1",
    });
    expect(reply).toMatchObject({ session: "s-abc", full: true, stored: 0 });
    expect(recorded[0]!.url).toBe("/v1/one/work?wait=60");
    expect(recorded[2]).toMatchObject({
      method: "POST",
      url: "/v1/one/work/t-1/session",
      body: { workspace: "w1", session: "s1" },
    });
  });

  it("publishes sessions, entries, deletions and presence", async () => {
    await serve((req, res) => {
      if (req.url === "/v1/one/presence") sendJson(res, 200, { ok: true, time: 1 });
      else if (req.url.endsWith("/delete")) sendJson(res, 200, { ok: true });
      else
        sendJson(res, 200, {
          session: "s-abc",
          ref: "r",
          epoch: "e",
          rev: 9,
          transcripts: true,
          tool_output: false,
          full: false,
          stored: 1,
        });
    });
    const client = createANetInboxClient({ socketPath });
    await client.onePublishSession({
      workspace: "w1",
      session: "s1",
      state: "working",
    });
    const stored = await client.onePublishEntries("s-abc", {
      epoch: "e1",
      full: true,
      entries: [{ seq: 1, at: 1, role: "user", text: "Hello", rev: 1 }],
    });
    expect(stored.stored).toBe(1);
    await client.oneDeleteSession("s-abc");
    await client.onePresence({ visible: true, focus: "s-abc" });
    expect(recorded.map((entry) => `${entry.method} ${entry.url}`)).toEqual([
      "POST /v1/one/sessions",
      "POST /v1/one/sessions/s-abc/entries",
      "POST /v1/one/sessions/s-abc/delete",
      "POST /v1/one/presence",
    ]);
  });

  it("reports the owner's presence and its end (ANet One 5.0.1)", async () => {
    let present = false;
    await serve((req, res) => {
      present = (req.body as { present: boolean }).present;
      sendJson(res, 200, { present });
    });
    const client = createANetInboxClient({ socketPath });
    expect(await client.ownerPresence({ present: true, ttl_s: 45 })).toEqual({ present: true });
    expect(await client.ownerPresence({ present: false })).toEqual({ present: false });
    expect(recorded).toEqual([
      { method: "POST", url: "/v1/presence", body: { present: true, ttl_s: 45 } },
      { method: "POST", url: "/v1/presence", body: { present: false } },
    ]);
  });

  it("refuses an answer of the presence route without its member", async () => {
    await serve((_req, res) => sendJson(res, 200, { ok: true }));
    const client = createANetInboxClient({ socketPath });
    await expect(client.ownerPresence({ present: true, ttl_s: 45 })).rejects.toBeTruthy();
  });

  it("lists computers, switches acceptance and follows delegations", async () => {
    const delegation = {
      id: "d-1",
      target: "inbox-2",
      title: "Check the figures",
      brief_hash: "ab",
      notify: true,
      state: "sent",
      created: 1,
      updated: 1,
      rev: 4,
    };
    await serve((req, res) => {
      if (req.url === "/v1/computers") {
        sendJson(res, 200, {
          computers: [
            {
              aid: "inbox-2",
              name: "Server",
              via: "upstream",
              accept: false,
              takes: true,
            },
            { name: "no aid" },
          ],
        });
      } else if (req.url === "/v1/computers/accept") {
        sendJson(res, 200, {
          aid: "inbox-2",
          name: "Server",
          via: "upstream",
          accept: true,
        });
      } else if (req.url.startsWith("/v1/delegations?")) {
        sendJson(res, 200, { delegations: [delegation], rev: 4, more: false });
      } else if (req.url === "/v1/delegations/d-9") {
        sendJson(res, 422, {
          error: "unknown_request",
          message: "no delegation d-9",
        });
      } else {
        sendJson(res, 200, delegation);
      }
    });
    const client = createANetInboxClient({ socketPath });
    const computers = await client.computers();
    expect(computers).toHaveLength(1);
    expect(computers[0]).toMatchObject({
      aid: "inbox-2",
      takes: true,
      accept: false,
    });
    expect((await client.acceptWork({ computer: "Server", accept: true })).accept).toBe(true);
    await client.delegate({
      computer: "Server",
      brief: "Compare the figures.",
      session: { workspace: "w1", session: "s1" },
    });
    const page = await client.delegations({
      since: 3,
      limit: 50,
      waitSeconds: 5,
    });
    expect(page.delegations[0]!.state).toBe("sent");
    expect(page.rev).toBe(4);
    await expect(client.delegation("d-9")).rejects.toBeInstanceOf(ANetInboxApiError);
    expect(recorded[3]!.url).toBe("/v1/delegations?since=3&limit=50&wait=5");
  });
});
