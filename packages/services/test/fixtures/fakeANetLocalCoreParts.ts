import { unlink } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

/*
 * 假本机核心（fakeANetLocalCore.ts）的固定部分：常量、校验与初始数据。每次调用工厂函数都得到新的对象，
 * 测试之间不共享状态。
 */

export interface RecordedRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: IncomingMessage["headers"];
  readonly body: string;
}

export const AID_A = "bafyreicfxsg5yv2kqhnx6zjv3a5yq4ozsm7atbbr7d6e2xyo7hxwq3pjxm";
export const AID_B = "bafyreigx2lmzv7d5hq3cwyrk4nfbtj6aiwxo5ue3pqzlsv7mcyrhkd2f4u";
export const NODE_AID = "bafyreihq3w6lqzsbjx7bwqjt4ckdx5ydhvoqp6hg2hmoc5zxksbz4qjd3a";
export const SUGGESTED_HUB = "https://hub.example.org";
/** 按 AID 准入的 hub：加入后为 needs_action hub_admission_pending。 */
export const ADMISSION_HUB = "https://admit.example.org";

export const QR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11" shape-rendering="crispEdges"><rect width="11" height="11" fill="#fff"/><path fill="#000" d="M4 4h1v1h-1zM6 4h1v1h-1zM5 5h1v1h-1z"/></svg>';
export const OFFER_SECRET = "q3Jv8Y0mXcR2b7tN5kLwZ1sA9dF4gH6jP0eU3iO8yTc";
export const PHONE_ID = "P1A2B3C4";
export const CARD_ID = "CARD01";

export const LIMIT_FIELDS = [
  "perCallerPerMinute",
  "perCallerPerDay",
  "totalPerMinute",
  "concurrent",
];
export type Limits = Record<string, number>;
export const LIMIT_DEFAULTS: Record<"card" | "peer", Limits> = {
  card: { perCallerPerMinute: 0, perCallerPerDay: 0, totalPerMinute: 0, concurrent: 0 },
  peer: { perCallerPerMinute: 6, perCallerPerDay: 200, totalPerMinute: 30, concurrent: 2 },
};
export const MAX_GRANTS = 500;

export type Json = Record<string, unknown>;

export interface ServiceState {
  key: string;
  title: string;
  engines: string[];
  publicAllowed: boolean;
  enabled: boolean;
  scope: string;
  engine: string;
  /** 保存的部分限频（Services.update 合并后的值）。 */
  limits: Partial<Record<"card" | "peer", Limits>>;
  grants: Json[];
}

export class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail = "",
  ) {
    super(code);
  }
}

export function sendJson(
  res: ServerResponse,
  status: number,
  value: unknown,
  headers: Record<string, string> = {},
): void {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(value));
}

/** Limits.swift LimitSet.validate：只允许四个字段，每项为 0 到 1000000 的整数。 */
export function validateLimits(value: unknown, what: string): Limits {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Refusal(400, "bad_limits", `${what} must be an object`);
  }
  const out: Limits = {};
  for (const [key, item] of Object.entries(value)) {
    if (!LIMIT_FIELDS.includes(key)) throw new Refusal(400, "bad_limits", `unknown field ${key}`);
    if (typeof item !== "number" || !Number.isInteger(item) || item < 0 || item > 1_000_000) {
      throw new Refusal(400, "bad_limits", `${what}.${key} must be a whole number`);
    }
    out[key] = item;
  }
  return out;
}

export const isAid = (value: string) => /^bafy[A-Za-z0-9]{37,124}$/.test(value);

/** Limits.swift Grant.parse：给出的字段取代现有值，null 清除 expiresAt 与 limits。 */
export function parseGrant(obj: Json, existing: Json | undefined, now: number): Json {
  const raw = typeof obj.aid === "string" ? obj.aid : (existing?.aid as string | undefined);
  if (raw === undefined) throw new Refusal(400, "aid_required");
  const aid = raw.trim();
  if (!isAid(aid)) throw new Refusal(400, "bad_aid", "an AID starts with bafy");
  const grant: Json = existing
    ? { ...existing }
    : { aid, label: "", addedAt: Math.floor(now), expiresAt: null, enabled: true, limits: null };
  grant.aid = aid;
  if ("label" in obj) {
    if (typeof obj.label !== "string") throw new Refusal(400, "bad_label");
    const clean = obj.label.trim();
    if ([...clean].length > 60) throw new Refusal(400, "bad_label", "at most 60 characters");
    grant.label = clean;
  }
  if ("expiresAt" in obj) {
    if (obj.expiresAt === null) grant.expiresAt = null;
    else if (typeof obj.expiresAt === "number" && obj.expiresAt > 0)
      grant.expiresAt = obj.expiresAt;
    else throw new Refusal(400, "bad_expires_at", "unix seconds or null");
  }
  if ("enabled" in obj) {
    if (typeof obj.enabled !== "boolean") throw new Refusal(400, "bad_enabled");
    grant.enabled = obj.enabled;
  }
  if ("limits" in obj) {
    if (obj.limits === null) grant.limits = null;
    else {
      const partial = validateLimits(obj.limits, "limits");
      grant.limits = Object.keys(partial).length > 0 ? partial : null;
    }
  }
  return grant;
}

export function grantState(grant: Json, now: number): string {
  if (grant.enabled === false) return "disabled";
  if (typeof grant.expiresAt === "number" && grant.expiresAt <= now) return "expired";
  return "active";
}

/** 初始的服务：chat（有两条授权与一项限频）与 memory（个人数据，不能对所有人开放）。 */
export function fakeServices(): ServiceState[] {
  const service = (
    key: string,
    engines: string[],
    publicAllowed: boolean,
    extra: Partial<ServiceState> = {},
  ): ServiceState => ({
    key,
    title: key,
    engines,
    publicAllowed,
    enabled: true,
    scope: "mine",
    engine: engines[0]!,
    limits: {},
    grants: [],
    ...extra,
  });
  return [
    service("chat", ["minimax", "mlx", "openai", "network"], true, {
      scope: "people",
      limits: { peer: { perCallerPerMinute: 10 } },
      grants: [
        {
          aid: AID_A,
          label: "Lab",
          addedAt: 1_765_000_000,
          expiresAt: null,
          enabled: true,
          limits: { perCallerPerDay: 50 },
        },
        {
          aid: AID_B,
          label: "",
          addedAt: 0,
          expiresAt: 1_700_000_000,
          enabled: true,
          limits: null,
        },
      ],
    }),
    service("memory", ["local"], false),
  ];
}

/** 本机大模型的目录。 */
export function fakeModelCatalog() {
  return [
    {
      id: "qwen3-4b",
      title: "Qwen3 4B Instruct",
      repo: "mlx-community/Qwen3-4B-Instruct-2507-4bit",
      size: "2.3 GB",
      memoryGB: 3.2,
    },
    {
      id: "qwen3-1.7b",
      title: "Qwen3 1.7B",
      repo: "mlx-community/Qwen3-1.7B-4bit",
      size: "1.0 GB",
      memoryGB: 1.6,
    },
  ];
}

/** 已配对的设备：一张卡片、一台手机与一条格式不对的条目；deviceIds 只保留给出的设备。 */
export function fakeDevices(deviceIds?: readonly string[]): Json[] {
  return [
    {
      id: CARD_ID,
      kind: "card",
      name: "Desk card",
      displayName: "Lin",
      enrolled: 1_796_000_000,
      lastSeen: 1_796_931_000,
      online: true,
      address: "192.168.1.31",
      calls24h: 7,
      hasSecret: true,
      aid: AID_B,
      stateRev: 3,
      contacts: 2,
      pending: false,
    },
    { id: PHONE_ID, kind: "phone", name: "Phone", enrolled: 1_796_500_000, lastSeen: 0 },
    { name: "broken entry" },
  ].filter(
    (device) =>
      deviceIds === undefined || (typeof device.id === "string" && deviceIds.includes(device.id)),
  );
}

/** 开放中的配对窗口与一个等待核对的配对请求。 */
export function fakePairing(): { open: boolean; until: number; sessions: Json[] } {
  return {
    open: true,
    until: Date.now() / 1000 + 120,
    sessions: [
      {
        id: "s1",
        card: "CARD02",
        code: "482913",
        confirmed: false,
        done: false,
        rejected: false,
        created: 1_796_931_100,
        aid: "",
      },
    ],
  };
}

export function fakeMemory(): Json[] {
  return [{ id: 3, at: 1_796_900_000, text: "Prefers tea", kind: "note", source: "card" }];
}

export function fakeRecordings(): Json[] {
  return [
    {
      cid: "bafkreiabc123def456",
      at: 1_796_900_100,
      name: "memo.wav",
      mime: "audio/wav",
      size: 32000,
      source: "card",
      kind: "recording",
    },
  ];
}

export function fakeCardStates(): Record<string, Json> {
  return {
    [CARD_ID]: {
      card: CARD_ID,
      rev: 3,
      updated: 1_796_900_000,
      name: "Lin",
      home: ["messages"],
      phrases: [],
      settings: {
        readout: "never",
        screen_off_s: 30,
        screen_off_ac_s: 60,
        auto_lock_s: 300,
        volume: 8,
        network: "ask",
      },
      contacts: [],
      counts: {},
      synced: 1_796_931_000,
      pending: false,
    },
  };
}

export function fakeProviderSettings(): Record<string, Json> {
  return {
    minimax: { chatModel: "MiniMax-M3.1-Flash", voice: "female-tianmei" },
    openai: { baseURL: "http://127.0.0.1:11434/v1", model: "local-model" },
    apple: { voice: "" },
  };
}

export function fakeEngineExtras(): Json & { intent: Json; embedding: Json } {
  return {
    intent: { installed: true, loaded: false, labels: ["chat"], info: {} },
    embedding: { loaded: false, dimension: 512 },
    asr: { installed: false, locale: "zh-CN", supported: false },
    tts: { voices: 4 },
    servers: [{ name: "Ollama", baseURL: "http://127.0.0.1:11434/v1", models: ["qwen3:4b", 7] }],
  };
}

/** 一项服务按调用方的用量（GET /api/services/{key}/usage）。 */
export function fakeServiceUsage(key: string, hours: number): Json {
  return {
    key,
    hours,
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
      { caller: 5 },
    ],
    totals: { calls: 12, failures: 1, refused: 1, limited: 2, avgMs: 285, units: 930 },
  };
}

/** 全部用量（GET /api/usage）。 */
export function fakeUsageReport(hours: number): Json {
  return {
    hours,
    series: [{ t: 1_796_900_000, calls: 3, failures: 0 }],
    byCapability: [
      {
        capability: "speech.asr/1",
        calls: 2,
        failures: 0,
        avg_ms: 410,
        max_ms: 600,
        bytes_in: 1,
        bytes_out: 2,
        units: 3,
      },
      {
        capability: "llm.chat/1",
        calls: 9,
        failures: 1,
        avg_ms: 300,
        max_ms: 900,
        bytes_in: null,
        bytes_out: null,
        units: null,
      },
    ],
    byCaller: [
      { caller: CARD_ID, caller_kind: "card", calls: 9, failures: 1, last: 1_796_931_000 },
    ],
    recent: [
      {
        at: 1_796_931_000,
        capability: "llm.chat/1",
        caller: CARD_ID,
        caller_kind: "card",
        engine: "minimax",
        ms: 812,
        ok: 1,
        error: null,
      },
      {
        at: 1_796_930_000,
        capability: "llm.chat/1",
        caller: AID_A,
        caller_kind: "peer",
        engine: "minimax",
        ms: 0,
        ok: 0,
        error: "rate_limited",
      },
    ],
    totals: { calls: 11, failures: 1, avgMs: 320 },
  };
}

/** 在 Unix 套接字上应答：记录每个请求，先用一次性覆盖，否则交给 route；Refusal 变成错误应答。 */
export function serveFakeCore(
  core: { listen(socketPath: string): Promise<void>; close(): Promise<void> },
  parts: {
    readonly requests: RecordedRequest[];
    readonly overrides: Array<{ method: string; path: string; status: number; body: unknown }>;
    readonly route: (req: RecordedRequest, res: ServerResponse) => void;
  },
): void {
  const { requests, overrides, route } = parts;
  let server: Server | null = null;
  let listening: string | null = null;
  core.listen = async (socketPath: string) => {
    listening = socketPath;
    server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const entry: RecordedRequest = {
          method: req.method ?? "",
          url: req.url ?? "",
          headers: req.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        };
        requests.push(entry);
        const path = new URL(entry.url, "http://anet-local").pathname;
        const override = overrides.findIndex(
          (item) => item.method === entry.method && item.path === path,
        );
        if (override >= 0) {
          const item = overrides.splice(override, 1)[0]!;
          sendJson(res, item.status, item.body);
          return;
        }
        try {
          route(entry, res);
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
          sendJson(res, error.status, { error: error.code, detail: error.detail });
        }
      });
    });
    await new Promise<void>((resolve) => server!.listen(socketPath, resolve));
  };
  core.close = async () => {
    if (!server) return;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server!.close(() => resolve()));
    server = null;
    // 核心退出时移除自己的套接字。
    if (listening) await unlink(listening).catch(() => undefined);
    listening = null;
  };
}
