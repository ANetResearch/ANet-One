import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

/*
 * 假的 ANet Local 本机接口：在 Unix 套接字上按 ANet Local 0.2.0 的路由与形状应答（ANetLocalCore 的
 * API.swift、Services.swift、Limits.swift、Setup.swift；接口文档「本机核心接口 1.0」）。
 * legacy 为真时模拟 0.1.x：没有 1.0 路由（404 not_found），服务对象没有 limits、limitDefaults 与 grants，
 * 服务设置忽略这两个字段。只实现测试用到的行为；状态在内存中，每个测试新建一份。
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

const LIMIT_FIELDS = ["perCallerPerMinute", "perCallerPerDay", "totalPerMinute", "concurrent"];
type Limits = Record<string, number>;
const LIMIT_DEFAULTS: Record<"card" | "peer", Limits> = {
  card: { perCallerPerMinute: 0, perCallerPerDay: 0, totalPerMinute: 0, concurrent: 0 },
  peer: { perCallerPerMinute: 6, perCallerPerDay: 200, totalPerMinute: 30, concurrent: 2 },
};
const MAX_GRANTS = 500;

type Json = Record<string, unknown>;

interface ServiceState {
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

export interface FakeCoreOptions {
  readonly legacy?: boolean;
  /** 无界面运行（anet-local-tool serve）：没有窗口动作与登录项。 */
  readonly headless?: boolean;
}

export interface FakeCore {
  readonly requests: RecordedRequest[];
  readonly settings: Json;
  readonly services: ServiceState[];
  /** 节点是否已加入 hub（初始化的 hub 一步据此判断）。 */
  readonly node: { registered: boolean; hub: string; name: string };
  llm: Json;
  listen(socketPath: string): Promise<void>;
  close(): Promise<void>;
  /** 让下一次匹配的请求以给定状态与正文应答一次。 */
  failNext(method: string, path: string, status: number, body: unknown): void;
}

class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail = "",
  ) {
    super(code);
  }
}

function sendJson(
  res: ServerResponse,
  status: number,
  value: unknown,
  headers: Record<string, string> = {},
): void {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(value));
}

/** Limits.swift LimitSet.validate：只允许四个字段，每项为 0 到 1000000 的整数。 */
function validateLimits(value: unknown, what: string): Limits {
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

const isAid = (value: string) => /^bafy[A-Za-z0-9]{37,124}$/.test(value);

/** Limits.swift Grant.parse：给出的字段取代现有值，null 清除 expiresAt 与 limits。 */
function parseGrant(obj: Json, existing: Json | undefined, now: number): Json {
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

function grantState(grant: Json, now: number): string {
  if (grant.enabled === false) return "disabled";
  if (typeof grant.expiresAt === "number" && grant.expiresAt <= now) return "expired";
  return "active";
}

export function createFakeCore(options: FakeCoreOptions = {}): FakeCore {
  const legacy = options.legacy === true;
  const requests: RecordedRequest[] = [];
  const overrides: Array<{ method: string; path: string; status: number; body: unknown }> = [];
  const nowSeconds = () => Date.now() / 1000;
  const settings: Json = {
    "llm.autostart": false,
    "llm.mirror": "https://hf-mirror.com",
    "llm.pypi": "https://mirrors.aliyun.com/pypi/simple/",
    "llm.source": "modelscope",
    "app.apiSocket": true,
    apiSocketPath: "/Users/owner/.anet-local/run/api.sock",
    "inbox.wakeCards": true,
    "ui.reduceMotion": false,
    dataDir: "/Users/owner/Library/Application Support/ANetLocal",
    log: "/Users/owner/Library/Logs/ANetLocal.log",
    version: legacy ? "0.1.4" : "0.2.0",
    secretsBackend: "keychain",
    ...(options.headless ? {} : { launchAtLogin: false }),
  };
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
  const services: ServiceState[] = [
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
  const catalog = [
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
  const core: FakeCore = {
    requests,
    settings,
    services,
    node: { registered: false, hub: "", name: "" },
    llm: {
      state: "installed",
      detail: "",
      progress: 1,
      port: 47320,
      model: catalog[0],
      installedModels: ["qwen3-4b"],
      catalog,
      runtimeInstalled: true,
      startedAt: 0,
      mirror: "https://hf-mirror.com",
      source: "modelscope",
      pid: 0,
    },
    listen: async () => {},
    close: async () => {},
    failNext: (method, path, status, body) => overrides.push({ method, path, status, body }),
  };

  const effectiveLimits = (item: ServiceState) => ({
    card: { ...LIMIT_DEFAULTS.card, ...item.limits.card },
    peer: { ...LIMIT_DEFAULTS.peer, ...item.limits.peer },
  });
  /** API.swift serviceView。 */
  const serviceView = (item: ServiceState) => {
    const now = nowSeconds();
    return {
      key: item.key,
      title: item.title,
      summary: `${item.key} summary`,
      capabilities: item.key === "chat" ? ["llm.chat/1"] : ["memory.write/1", "memory.recall/1"],
      engines: item.engines.map((id) => ({
        id,
        title: id,
        ready: id !== "openai",
        note: id === "openai" ? "not configured" : "",
      })),
      enabled: item.enabled,
      scope: item.scope,
      engine: item.engine,
      peers: item.grants.map((grant) => grant.aid),
      publicAllowed: item.publicAllowed,
      ready: true,
      note: "",
      calls24h: 12,
      ...(legacy
        ? {}
        : {
            limits: effectiveLimits(item),
            limitDefaults: LIMIT_DEFAULTS,
            grants: item.grants.map((grant) => ({ ...grant, state: grantState(grant, now) })),
          }),
      future: { ignored: true },
    };
  };
  const serviceList = () => services.map(serviceView);
  const findService = (key: string | undefined) => {
    const target = services.find((item) => item.key === key);
    if (!target) throw new Refusal(404, "no_such_service");
    return target;
  };
  const nodeInfo = () => ({
    status: {
      running: true,
      aid: NODE_AID,
      name: core.node.name || "Desk",
      hub: core.node.hub,
      hubState: core.node.registered ? "registered" : "",
      version: "0.3.9",
      message: "",
    },
    binary: "/opt/homebrew/bin/anet",
    dataDir: "/Users/owner/.anet",
    policy: "closed",
    allow: [],
    trust: [],
    publicCapabilities: [{ id: "llm.chat/1", allow_only: true }, { id: 7 }],
    managedPeers: [],
    socket: "/Users/owner/.anet-local/run/anet-local.sock",
    sync: { at: 0, error: "" },
  });

  /** Services.update：给出的字段被修改；limits 逐字段合并，null 恢复缺省值。 */
  function updateService(target: ServiceState, args: Json): void {
    if (typeof args.enabled === "boolean") target.enabled = args.enabled;
    if (typeof args.scope === "string") {
      if (!["mine", "people", "public"].includes(args.scope)) throw new Refusal(400, "bad_scope");
      if (args.scope === "public" && !target.publicAllowed) {
        throw new Refusal(400, "personal_data_not_public", "personal data");
      }
      target.scope = args.scope;
    }
    if (typeof args.engine === "string") {
      if (!target.engines.includes(args.engine)) throw new Refusal(400, "bad_engine");
      target.engine = args.engine;
    }
    if (legacy) return;
    if ("limits" in args) {
      if (args.limits === null) target.limits = {};
      else {
        if (!args.limits || typeof args.limits !== "object") throw new Refusal(400, "bad_limits");
        const next = structuredClone(target.limits);
        for (const [kind, value] of Object.entries(args.limits as Json)) {
          if (kind !== "card" && kind !== "peer") throw new Refusal(400, "bad_limits", kind);
          if (value === null) delete next[kind];
          else next[kind] = { ...next[kind], ...validateLimits(value, kind) };
        }
        target.limits = next;
      }
    }
  }

  /** Setup.swift NodeSetup.run，anet 已安装、身份已存在且尚未设置恢复口令。 */
  function setup(args: Json): Json {
    const steps: Json[] = [
      {
        id: "installed",
        outcome: "ok",
        detail: "anet 0.3.9",
        reason: "",
        path: "/opt/homebrew/bin/anet",
      },
      {
        id: "identity",
        outcome: "ok",
        detail: NODE_AID,
        reason: "",
        advice: {
          detail: "This identity has no recovery passphrase yet.",
          command: "anet identity protect",
        },
      },
    ];
    const hub = typeof args.hub === "string" ? args.hub.trim() : "";
    const name = typeof args.name === "string" ? args.name.trim() : "";
    const join = "anet hub-register <hub> --name <name> --passphrase-later";
    if (core.node.registered) {
      steps.push({
        id: "hub",
        outcome: "ok",
        detail: core.node.hub,
        reason: "",
        hub: core.node.hub,
      });
    } else if (!hub || !name) {
      steps.push({
        id: "hub",
        outcome: "needs_action",
        detail: "give the hub's address and a name for this node (hub, name)",
        reason: hub ? "name_required" : "hub_required",
        command: join,
        suggestedHub: SUGGESTED_HUB,
      });
    } else if (!hub.startsWith("https://")) {
      steps.push({
        id: "hub",
        outcome: "needs_action",
        detail: "the hub address must be an https URL",
        reason: "bad_hub",
      });
    } else if (hub === ADMISSION_HUB) {
      steps.push({
        id: "hub",
        outcome: "needs_action",
        detail: "the hub admits by AID: send this line to its operator",
        reason: "hub_admission_pending",
        command: `anet-hub admit ${NODE_AID} --name ${name}`,
        hub,
      });
    } else {
      core.node.registered = true;
      core.node.hub = hub;
      core.node.name = name;
      steps.push({ id: "hub", outcome: "done", detail: hub, reason: "", hub });
    }
    steps.push({ id: "running", outcome: "ok", detail: "", reason: "" });
    steps.push({ id: "capabilities", outcome: "done", detail: "", reason: "" });
    steps.push({ outcome: "ok" });
    const ok = steps.every((step) => step.outcome === "ok" || step.outcome === "done");
    return { ok, steps, node: nodeInfo() };
  }

  function route(req: RecordedRequest, res: ServerResponse): void {
    const url = new URL(req.url, "http://anet-local");
    const parts = url.pathname.split("/").filter(Boolean).slice(1);
    const args = req.body ? (JSON.parse(req.body) as Json) : {};
    const post = req.method === "POST";
    const at = parts.join("/");
    const v1 = (send: () => void) => (legacy ? notFound() : send());
    const notFound = () => sendJson(res, 404, { error: "not_found", detail: "" });
    if (at === "core" && !post) {
      return v1(() =>
        sendJson(res, 200, {
          api: "1.0",
          app: { name: "ANet Local", version: "0.2.0", build: "202612110341" },
          platform: "macos",
          os: "Version 27.2",
          features: [
            "status",
            "services",
            "services.limits",
            "services.grants",
            "services.usage",
            "usage",
            "node",
            "node.setup",
            "try",
            "settings",
            42,
          ],
        }),
      );
    }
    if (at === "settings") {
      if (post) {
        for (const key of ["llm.autostart", "llm.source"])
          if (key in args) settings[key] = args[key];
        if ("launchAtLogin" in args && "launchAtLogin" in settings)
          settings.launchAtLogin = args.launchAtLogin;
      }
      return sendJson(res, 200, settings);
    }
    if (at === "services" && !post) return sendJson(res, 200, { services: serviceList() });
    if (parts[0] === "services" && parts.length === 2) {
      const target = findService(parts[1]);
      if (!post) return v1(() => sendJson(res, 200, { service: serviceView(target) }));
      updateService(target, args);
      return sendJson(res, 200, { services: serviceList(), service: serviceView(target) });
    }
    if (parts[0] === "services" && parts[2] === "grants" && parts.length === 3 && post) {
      return v1(() => {
        const target = findService(parts[1]);
        const aid = typeof args.aid === "string" ? args.aid.trim() : "";
        const index = target.grants.findIndex((grant) => grant.aid === aid);
        const grant = parseGrant(args, index >= 0 ? target.grants[index] : undefined, nowSeconds());
        if (index >= 0) target.grants[index] = grant;
        else {
          if (target.grants.length >= MAX_GRANTS) throw new Refusal(400, "too_many_grants");
          target.grants.push(grant);
        }
        sendJson(res, 200, {
          grant: { ...grant, state: grantState(grant, nowSeconds()) },
          service: serviceView(target),
        });
      });
    }
    if (parts[0] === "services" && parts[2] === "grants" && parts[4] === "revoke" && post) {
      return v1(() => {
        const target = findService(parts[1]);
        const index = target.grants.findIndex((grant) => grant.aid === parts[3]);
        if (index < 0) throw new Refusal(404, "no_such_grant");
        target.grants.splice(index, 1);
        sendJson(res, 200, { service: serviceView(target) });
      });
    }
    if (parts[0] === "services" && parts[2] === "usage" && !post) {
      return v1(() => {
        findService(parts[1]);
        const hours = Number(url.searchParams.get("hours") ?? 24);
        sendJson(res, 200, {
          key: parts[1],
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
        });
      });
    }
    if (at === "engines" && !post)
      return sendJson(res, 200, { mlx: core.llm, intent: { installed: true }, servers: [] });
    if (parts[0] === "engines" && parts[1] === "mlx" && post) {
      const action = parts[2];
      if (action === "start") core.llm = { ...core.llm, state: "starting", detail: "loading" };
      else if (action === "stop") core.llm = { ...core.llm, state: "installed", detail: "stopped" };
      else if (action === "select") {
        const model = catalog.find((item) => item.id === args.model);
        if (!model) throw new Refusal(400, "bad_model");
        core.llm = { ...core.llm, model };
      } else if (action === "install") {
        const model = catalog.find((item) => item.id === args.model) ?? catalog[0];
        core.llm = { ...core.llm, state: "installing", progress: 0.3, model };
      } else throw new Refusal(404, "no_such_action");
      return sendJson(res, 200, { mlx: core.llm, servers: [] });
    }
    if (at === "providers" && !post) {
      return sendJson(res, 200, {
        minimax: { configured: true, chatModel: "M", voice: "female-tianmei" },
        openai: {
          configured: false,
          hasKey: true,
          baseURL: "http://127.0.0.1:11434/v1",
          model: "local-model",
        },
        apple: { voice: "", voices: [] },
      });
    }
    if (at === "node" && !post) return sendJson(res, 200, nodeInfo());
    if (at === "node/setup" && post) return v1(() => sendJson(res, 200, setup(args)));
    if (at === "try" && post) {
      if (args.capability === "llm.chat/1") {
        return sendJson(res, 200, {
          result: { text: "Two.", model: "qwen3-4b", usage: { input_tokens: 9 } },
          ms: 812,
        });
      }
      if (args.capability === "text.summarize/1") {
        return sendJson(res, 200, {
          result: { title: "Review", summary: "Short.", todos: ["Send notes", 3] },
          ms: 40,
        });
      }
      if (args.capability === "intent.classify") {
        return sendJson(
          res,
          429,
          {
            error: "rate_limited",
            detail: "intent: perCallerPerMinute",
            retry_after: 42,
            limit: "perCallerPerMinute",
          },
          { "retry-after": "42" },
        );
      }
      throw new Refusal(503, "provider_not_configured", "MiniMax");
    }
    if (at === "app/open-settings" && post) {
      if (options.headless) throw new Refusal(404, "no_such_action");
      return sendJson(res, 200, { ok: true });
    }
    return notFound();
  }

  let server: Server | null = null;
  core.listen = async (socketPath: string) => {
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
  };
  return core;
}
