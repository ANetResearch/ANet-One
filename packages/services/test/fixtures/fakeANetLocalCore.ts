import type { ServerResponse } from "node:http";
import {
  ADMISSION_HUB,
  AID_A,
  AID_B,
  CARD_ID,
  LIMIT_DEFAULTS,
  MAX_GRANTS,
  NODE_AID,
  OFFER_SECRET,
  PHONE_ID,
  QR_SVG,
  Refusal,
  SUGGESTED_HUB,
  fakeCardStates,
  fakeDevices,
  fakeEngineExtras,
  fakeMemory,
  fakeModelCatalog,
  fakePairing,
  fakeProviderSettings,
  fakeRecordings,
  fakeServiceUsage,
  fakeServices,
  fakeUsageReport,
  serveFakeCore,
  type RecordedRequest,
  grantState,
  parseGrant,
  sendJson,
  validateLimits,
  type Json,
  type ServiceState,
} from "./fakeANetLocalCoreParts.js";

export type { RecordedRequest } from "./fakeANetLocalCoreParts.js";
export {
  ADMISSION_HUB,
  AID_A,
  AID_B,
  CARD_ID,
  NODE_AID,
  OFFER_SECRET,
  PHONE_ID,
  QR_SVG,
  SUGGESTED_HUB,
} from "./fakeANetLocalCoreParts.js";

/*
 * 假的 ANet Local 本机接口：在 Unix 套接字上按 ANet Local 0.2.0 的路由与形状应答（ANetLocalCore 的
 * API.swift、Services.swift、Limits.swift、Setup.swift；接口文档「本机核心接口 1.0」）。
 * legacy 为真时模拟 0.1.x：没有 1.0 路由（404 not_found），服务对象没有 limits、limitDefaults 与 grants，
 * 服务设置忽略这两个字段。只实现测试用到的行为；状态在内存中，每个测试新建一份。
 */

export interface FakeCoreOptions {
  readonly legacy?: boolean;
  /** 无界面运行（anet-local-tool serve）：没有窗口动作与登录项。 */
  readonly headless?: boolean;
  /** 核心版本（缺省 0.2.0，legacy 为 0.1.4）。 */
  readonly version?: string;
  /** 0.3.0 的运行方式；缺省不报告（较早的核心）。 */
  readonly mode?: "background" | "menubar";
  /** 0.3.0 的 GET /api/app/login-item；undefined 时该 GET 回答 404（较早的核心）。 */
  readonly loginItemRoute?: boolean;
  /** 0.3.0 的 GET /api/permissions（以权限为键的对象，与 app 并列）；undefined 时回答 404。 */
  readonly permissions?: Record<string, unknown>;
  /** 登录项的初始状态（菜单栏应用）。 */
  readonly loginItem?: boolean;
  /** 核心经 POST /api/app/quit 退出之后调用（释放套接字之后）。 */
  readonly onQuit?: () => void;
  /** 二维码的 SVG（缺省为核心生成的纯图形 SVG）。 */
  readonly qr?: string;
  /** 0.3.0 的 GET /api/core app 中的身份：path、executable、pid、signature。 */
  readonly identity?: {
    readonly path: string;
    readonly executable: string;
    readonly pid: number;
    readonly signature: "team" | "adhoc" | "unsigned";
  };
  /** 已配对设备的编号（缺省 CARD01 与 P1A2B3C4）；迁移对照的测试用来制造不一致。 */
  readonly deviceIds?: readonly string[];
}

/** 核心生成的二维码（QRCode.swift 的形状，缩小到 3×3 模块）。 */

export interface FakeCore {
  readonly requests: RecordedRequest[];
  readonly settings: Json;
  readonly services: ServiceState[];
  /** 核心保存的服务商密钥（只在核心内；应答中从不出现）。 */
  readonly secrets: Record<string, string>;
  readonly devices: Json[];
  readonly pairing: { open: boolean; until: number; sessions: Json[] };
  readonly offers: Json[];
  readonly memory: Json[];
  readonly recordings: Json[];
  readonly cardStates: Record<string, Json>;
  /** 登录项（菜单栏应用）。 */
  loginItem: boolean;
  quitRequested: boolean;
  /** 节点是否已加入 hub（初始化的 hub 一步据此判断）。 */
  readonly node: { registered: boolean; hub: string; name: string };
  llm: Json;
  listen(socketPath: string): Promise<void>;
  close(): Promise<void>;
  /** 让下一次匹配的请求以给定状态与正文应答一次。 */
  failNext(method: string, path: string, status: number, body: unknown): void;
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
    version: options.version ?? (legacy ? "0.1.4" : "0.2.0"),
    secretsBackend: "keychain",
    ...(options.headless ? {} : { launchAtLogin: false }),
  };
  const services = fakeServices();
  const catalog = fakeModelCatalog();
  const core: FakeCore = {
    requests,
    settings,
    services,
    secrets: {},
    devices: fakeDevices(options.deviceIds),
    pairing: fakePairing(),
    offers: [],
    memory: fakeMemory(),
    recordings: fakeRecordings(),
    cardStates: fakeCardStates(),
    loginItem: options.loginItem ?? false,
    quitRequested: false,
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

  const providerSettings = fakeProviderSettings();
  /** API.swift providers()：密钥从不出现在应答中。 */
  const providersView = () => ({
    minimax: { configured: Boolean(core.secrets.minimax), ...providerSettings.minimax },
    openai: {
      configured: Boolean(providerSettings.openai?.baseURL && providerSettings.openai?.model),
      hasKey: Boolean(core.secrets.openai),
      ...providerSettings.openai,
    },
    apple: {
      ...providerSettings.apple,
      voices: [
        {
          id: "com.apple.voice.compact.zh-CN.Tingting",
          name: "Tingting",
          language: "zh-CN",
          quality: 1,
        },
      ],
    },
  });
  const engineExtras = fakeEngineExtras();
  const storageView = () => ({
    memory: {
      count: core.memory.length,
      chars: core.memory.reduce((n, item) => n + String(item.text).length, 0),
    },
    blobs: {
      count: core.recordings.length,
      bytes: core.recordings.reduce((n, item) => n + Number(item.size), 0),
    },
    database: 409600,
    models: 2_400_000_000,
    path: "/Users/owner/Library/Application Support/ANetLocal",
    items: core.memory,
    recordings: core.recordings,
  });
  /** API.swift cards()。 */
  const cardsInfo = () => ({
    cards: core.devices,
    ...(legacy ? {} : { devices: core.devices }),
    pairing: {
      ...core.pairing,
      window: 180,
      localNetwork: { ok: true, state: "allowed", checked: 0, error: "", lastQuery: {} },
      offers: core.offers,
    },
    ...(legacy ? {} : { offers: core.offers }),
    url: "http://192.168.1.20:47300",
    addresses: ["192.168.1.20"],
    port: 47300,
  });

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
          app: {
            name: "ANet Local",
            version: settings.version,
            build: "202612110341",
            ...options.identity,
          },
          platform: "macos",
          os: "Version 27.2",
          ...(options.mode ? { mode: options.mode } : {}),
          features: [
            "devices",
            "devices.pair-offer",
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
      const menubar = !options.headless && options.mode !== "background";
      if (post) {
        for (const key of ["llm.autostart", "llm.source", "inbox.wakeCards"])
          if (key in args) settings[key] = args[key];
        if ("launchAtLogin" in args && menubar) core.loginItem = args.launchAtLogin === true;
      }
      // 登录项只有菜单栏应用报告（API.swift settings()）。
      if (menubar) settings.launchAtLogin = core.loginItem;
      else delete settings.launchAtLogin;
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
        sendJson(res, 200, fakeServiceUsage(parts[1]!, hours));
      });
    }
    if (at === "engines" && !post) return sendJson(res, 200, { mlx: core.llm, ...engineExtras });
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
    if (at === "providers" && !post) return sendJson(res, 200, providersView());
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
    if (at === "app/quit" && post) {
      core.quitRequested = true;
      sendJson(res, 200, { ok: true });
      // 释放套接字之后退出（0.3.0 的退出：端口、套接字与锁先释放）。
      setImmediate(() => {
        void core.close().then(() => options.onQuit?.());
      });
      return;
    }
    if (at === "app/login-item") {
      if (options.headless || options.mode === "background")
        throw new Refusal(404, "no_such_action");
      if (post) {
        core.loginItem = args.enabled === true;
        return sendJson(res, 200, { enabled: core.loginItem });
      }
      if (options.loginItemRoute === undefined) return notFound();
      return sendJson(res, 200, { enabled: core.loginItem });
    }
    if (at === "changes" && !post) {
      if (!options.mode) return notFound();
      const since = url.searchParams.get("since");
      const seq = since === null ? 5 : Number(since) + 1;
      return sendJson(res, 200, {
        seq,
        changed: since !== null,
        attention: [
          {
            code: "pairing_request",
            severity: "decision",
            title: "卡片请求配对",
            detail: "",
            session: { id: "s1", card: "CARD02", code: "482913" },
            actions: [{ title: "确认", method: "POST", path: "/api/cards/pair/s1", body: {} }],
          },
          { code: "service_not_ready", severity: "problem", service: "chat", detail: "x" },
          { code: "Not A Code" },
        ],
      });
    }
    if (at === "permissions" && !post) {
      if (options.permissions === undefined) return notFound();
      return sendJson(res, 200, {
        app: { displayName: "ANet One Core", bundleIdentifier: "cn.org.agentnetwork.anetlocal" },
        ...options.permissions,
      });
    }
    if ((at === "cards" || at === "devices") && !post) return sendJson(res, 200, cardsInfo());
    if (at === "cards/pair" && post) {
      core.pairing.open = true;
      core.pairing.until = nowSeconds() + Number(args.seconds ?? 180);
      return sendJson(res, 200, cardsInfo());
    }
    if (at === "cards/pair/close" && post) {
      core.pairing.open = false;
      return sendJson(res, 200, cardsInfo());
    }
    if (parts[0] === "cards" && parts[1] === "pair" && parts.length === 3 && post) {
      const session = core.pairing.sessions.find((item) => item.id === parts[2]);
      if (!session) throw new Refusal(404, "no_such_session");
      if (args.accept === true) session.confirmed = true;
      else session.rejected = true;
      return sendJson(res, 200, cardsInfo());
    }
    if (at === "devices/pair-offer" && post) {
      return v1(() => {
        if (args.kind !== "phone") throw new Refusal(400, "bad_kind");
        const id = `o${core.offers.length + 1}`.padEnd(8, "0");
        const created = Math.floor(nowSeconds());
        const offer = {
          id,
          kind: "phone",
          name: typeof args.name === "string" ? args.name : "",
          state: "open",
          createdAt: created,
          expiresAt: created + Number(args.seconds ?? 300),
          usedAt: null,
          device: null,
        };
        core.offers.unshift(offer);
        sendJson(res, 200, {
          offer: {
            ...offer,
            secret: OFFER_SECRET,
            seconds: Number(args.seconds ?? 300),
            gateway: {
              id: "a1b2c3d4",
              service: "Mac",
              type: "_anet-gw._tcp",
              host: "",
              addresses: [],
              port: 47300,
            },
            node: { aid: NODE_AID },
            uri: `anet-local://pair?v=1&k=phone&o=${id}&s=${OFFER_SECRET}`,
            qr: options.qr ?? QR_SVG,
          },
        });
      });
    }
    if (parts[0] === "devices" && parts[1] === "pair-offer" && parts[3] === "withdraw" && post) {
      return v1(() => {
        const offer = core.offers.find((item) => item.id === parts[2]);
        if (!offer) throw new Refusal(404, "no_such_offer");
        offer.state = "withdrawn";
        sendJson(res, 200, cardsInfo());
      });
    }
    if ((parts[0] === "devices" || parts[0] === "cards") && parts.length === 3 && post) {
      const device = core.devices.find((item) => item.id === parts[1]);
      if (parts[0] === "devices" && legacy) return notFound();
      if (parts[2] === "rename" || parts[2] === "revoke") {
        if (!device) throw new Refusal(404, "no_such_card");
        if (parts[2] === "rename") device.name = String(args.name ?? "");
        else core.devices.splice(core.devices.indexOf(device), 1);
        return sendJson(res, 200, cardsInfo());
      }
      if (parts[2] === "state") {
        const state = core.cardStates[parts[1]!];
        if (!state) throw new Refusal(404, "no_such_card");
        if (typeof args.name === "string") {
          if ([...args.name].length > 16) throw new Refusal(400, "bad_name");
          state.name = args.name;
        }
        if (args.settings && typeof args.settings === "object") {
          const next = args.settings as Json;
          if ("volume" in next && (typeof next.volume !== "number" || next.volume > 10)) {
            throw new Refusal(400, "bad_settings");
          }
          state.settings = { ...(state.settings as Json), ...next };
        }
        state.pending = true;
        return sendJson(res, 200, state);
      }
    }
    if (parts[0] === "cards" && parts[2] === "state" && !post) {
      const state = core.cardStates[parts[1]!];
      if (!state) throw new Refusal(404, "no_such_card");
      return sendJson(res, 200, state);
    }
    if (at === "providers" && post) return notFound();
    if (parts[0] === "providers" && parts.length === 2 && post) {
      const id = parts[1]!;
      if (!["minimax", "openai", "apple"].includes(id)) throw new Refusal(404, "no_such_provider");
      if (typeof args.key === "string") {
        if (args.key.length > 512 || args.key.includes("\n")) throw new Refusal(400, "bad_key");
        if (args.key === "") delete core.secrets[id];
        else core.secrets[id] = args.key;
      }
      for (const field of ["chatModel", "voice", "baseURL", "model"]) {
        if (typeof args[field] === "string")
          providerSettings[id] = { ...providerSettings[id], [field]: args[field] };
      }
      return sendJson(res, 200, providersView());
    }
    if (parts[0] === "providers" && parts[2] === "test" && post) {
      if (!core.secrets[parts[1]!] && parts[1] !== "apple")
        throw new Refusal(400, "provider_not_configured");
      return sendJson(res, 200, { ok: true, reply: "Two.", ms: 640 });
    }
    if (parts[0] === "engines" && parts.length === 3 && parts[1] !== "mlx" && post) {
      if (parts[1] === "asr" && parts[2] === "install")
        throw new Refusal(503, "engine_unavailable", "macOS 26");
      if (parts[1] === "intent")
        engineExtras.intent = { ...engineExtras.intent, loaded: parts[2] === "start" };
      else if (parts[1] === "embedding")
        engineExtras.embedding = { ...engineExtras.embedding, loaded: parts[2] === "start" };
      else throw new Refusal(404, "no_such_action");
      return sendJson(res, 200, { mlx: core.llm, ...engineExtras });
    }
    if (at === "storage" && !post) return sendJson(res, 200, storageView());
    if (at === "storage/memory" && post) {
      if (typeof args.text !== "string" || args.text.trim() === "")
        throw new Refusal(400, "text_required");
      core.memory.unshift({
        id: 10 + core.memory.length,
        at: nowSeconds(),
        text: args.text,
        kind: "note",
        source: "app",
      });
      return sendJson(res, 200, storageView());
    }
    if (parts[0] === "storage" && parts[1] === "memory" && parts[3] === "delete" && post) {
      const index = core.memory.findIndex((item) => String(item.id) === parts[2]);
      if (index >= 0) core.memory.splice(index, 1);
      return sendJson(res, 200, storageView());
    }
    if (parts[0] === "storage" && parts[1] === "blobs" && parts[3] === "delete" && post) {
      const index = core.recordings.findIndex((item) => item.cid === parts[2]);
      if (index < 0) throw new Refusal(400, "bad_cid");
      core.recordings.splice(index, 1);
      return sendJson(res, 200, storageView());
    }
    if (at === "storage/recall" && post) {
      return sendJson(res, 200, {
        items: core.memory
          .filter((item) =>
            String(item.text)
              .toLowerCase()
              .includes(String(args.query).toLowerCase().split(" ")[0] ?? ""),
          )
          .map((item) => ({ ...item, score: 0.82, overlap: 1 })),
      });
    }
    if (at === "status" && !post) {
      return sendJson(res, 200, {
        version: settings.version,
        uptime: 3600,
        node: nodeInfo().status,
        gateway: {
          port: 47300,
          listening: true,
          error: "",
          addresses: ["192.168.1.20"],
          url: "http://192.168.1.20:47300",
        },
        capabilitySocket: { ok: true, error: "" },
        sync: { at: 1_796_931_000, error: "" },
        cards: core.devices,
        usage: { totals: { calls: 12, failures: 1, avgMs: 300 }, series: [] },
        services: serviceList(),
        llm: core.llm,
        pairing: {
          ...core.pairing,
          localNetwork: { ok: false, state: "denied", checked: 0, error: "", lastQuery: {} },
        },
      });
    }
    if (
      parts[0] === "node" &&
      parts.length === 2 &&
      ["start", "stop", "restart", "sync"].includes(parts[1]!) &&
      post
    ) {
      return sendJson(res, 200, nodeInfo());
    }
    if (at === "usage" && !post) {
      return sendJson(res, 200, fakeUsageReport(Number(url.searchParams.get("hours") ?? 24)));
    }
    return notFound();
  }

  serveFakeCore(core, { requests, overrides, route });
  return core;
}
