import { describe, expect, it } from "vitest";
import type {
  ANetLocalCardSettingsValues,
  ANetLocalDevice,
  ANetLocalDevices,
  ANetLocalDiagnostics,
  ANetLocalEngines,
  ANetLocalPermission,
} from "@anet-one/services";
import {
  ANET_LOCAL_DEVICES_PAIRING_POLL_MS,
  ANET_LOCAL_DEVICES_POLL_MS,
  ANET_LOCAL_INFERENCE_BUSY_POLL_MS,
  ANET_LOCAL_READ_KINDS,
  ANET_LOCAL_SERVICES_POLL_MS,
  ANET_LOCAL_CHANGES_SLOWDOWN,
  changesActionOf,
  pollingPlanOf,
} from "@/anet-services/domain/polling.js";
import {
  INITIAL_ANET_LOCAL_VIEW_STATE,
  pairingActiveOf,
  reduceANetLocalView,
} from "@/anet-services/domain/state.js";
import {
  ANET_LOCAL_CARD_NAME_MAX,
  CARD_AUTO_LOCK_CHOICES,
  CARD_SCREEN_OFF_CHOICES,
  cardSettingsChangeOf,
  countdownText,
  deviceRowsOf,
  durationChoiceOf,
  nameError,
  offerStateOf,
  qrImageSourceOf,
  secondsLeft,
} from "@/anet-services/domain/devices.js";
import {
  ANET_LOCAL_KEY_MAX,
  baseUrlError,
  detectedChoicesOf,
  keyInputError,
  keySubmissionOf,
} from "@/anet-services/domain/providers.js";
import {
  ANET_LOCAL_MEMORY_TEXT_MAX,
  attentionMessagesOf,
  bytesText,
  memoryTextError,
  permissionRowOf,
  runStateOf,
  uptimeOf,
} from "@/anet-services/domain/diagnostics.js";
import { confirmationTextOf, refusalMessageOf } from "@/anet-services/domain/services.js";
import { anetServicesMessagesEnUS } from "@/anet-services/messages/en-US.js";

/* ANet 页本机核心的设备、模型（服务商密钥）、数据与诊断分区的界面逻辑
   （specs/anet-local-core-link.md）：设备行、配对倒计时、二维码的安全显示、密钥只写、权限与待处理
   事项的显示、读取节奏与变化通知。 */

const NOW = 1_766_000_000;

function device(overrides: Partial<ANetLocalDevice> = {}): ANetLocalDevice {
  return {
    id: "card-1",
    kind: "card",
    name: "Desk card",
    displayName: "",
    enrolledAt: NOW - 86_400,
    lastSeen: NOW - 60,
    online: true,
    address: "192.168.1.20",
    calls24h: 3,
    aid: "",
    contacts: 0,
    pendingSync: false,
    ...overrides,
  };
}

function devices(overrides: Partial<ANetLocalDevices> = {}): ANetLocalDevices {
  return {
    devices: [],
    pairing: { open: false, until: null, sessions: [] },
    offers: [],
    localNetwork: "granted",
    gateway: { url: "http://192.168.1.10:47300", addresses: ["192.168.1.10"], port: 47300 },
    wakeCards: false,
    phones: true,
    ...overrides,
  } as ANetLocalDevices;
}

const QR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29"><rect width="29" height="29" fill="#fff"/><path d="M0 0h7v7H0z"/></svg>`;

function diagnostics(overrides: Partial<ANetLocalDiagnostics> = {}): ANetLocalDiagnostics {
  return {
    uptime: 3_700,
    gateway: {
      listening: true,
      port: 47300,
      url: "http://192.168.1.10:47300",
      addresses: ["192.168.1.10"],
      error: null,
    },
    capabilityInterface: { ok: true, error: null },
    sync: { at: NOW - 30, error: null },
    policy: { mode: "allowlist", allow: [], trust: [], publicCapabilities: [], managedPeers: [] },
    files: {
      dataDir: "/Users/u/Library/Application Support/ANetLocal",
      log: "/Users/u/Library/Logs/ANet One/local-core.log",
      apiSocket: "/Users/u/.anet-local/run/api.sock",
      capabilitySocket: "/Users/u/.anet-local/run/anet-local.sock",
      nodeBinary: "/Users/u/.local/bin/anet",
      nodeDataDir: "/Users/u/.anet",
    },
    secretsBackend: "keychain",
    permissions: [],
    ...overrides,
  } as ANetLocalDiagnostics;
}

function permission(overrides: Partial<ANetLocalPermission>): ANetLocalPermission {
  return { id: "local-network", state: "granted", detail: null, needed: true, ...overrides };
}

describe("devices", () => {
  it("lists cards before phones and shows connection by shape and words", () => {
    const rows = deviceRowsOf(
      devices({
        devices: [
          device({ id: "phone-1", kind: "phone", name: "Work phone", online: false }),
          device({ id: "card-2", name: "B card", online: false, lastSeen: null }),
          device({ id: "card-1", name: "A card", displayName: "A card" }),
          device({ id: "card-3", name: "C card", displayName: "Kitchen" }),
        ],
      }),
    );
    expect(rows.map((row) => [row.id, row.shape, row.stateId, row.hasSettings])).toEqual([
      ["card-1", "solid", "anetServices.devices.state.online", true],
      ["card-2", "hollow", "anetServices.devices.state.never", true],
      ["card-3", "solid", "anetServices.devices.state.online", true],
      ["phone-1", "secondary", "anetServices.devices.state.offline", false],
    ]);
    // 卡片自己显示的名称只在与这台 Mac 上的名称不同时给出。
    expect(rows.map((row) => row.displayName)).toEqual([null, null, "Kitchen", null]);
  });

  it("counts down the pairing window and marks expired pairing codes", () => {
    expect(secondsLeft(NOW + 125, NOW)).toBe(125);
    expect(secondsLeft(NOW - 5, NOW)).toBe(0);
    expect(secondsLeft(null, NOW)).toBeNull();
    expect(countdownText(125)).toBe("2:05");
    expect(countdownText(0)).toBe("0:00");
    expect(offerStateOf({ state: "open", expiresAt: NOW + 1 }, NOW)).toBe("open");
    expect(offerStateOf({ state: "open", expiresAt: NOW }, NOW)).toBe("expired");
    expect(offerStateOf({ state: "used", expiresAt: NOW - 100 }, NOW)).toBe("used");
    expect(offerStateOf({ state: "withdrawn", expiresAt: NOW + 100 }, NOW)).toBe("withdrawn");
  });

  it("shows a pairing QR code only as an image of plain SVG", () => {
    const source = qrImageSourceOf(QR);
    expect(source).not.toBeNull();
    expect(source!.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    // 数据 URI 中没有未编码的标记：它只能作为图片来源使用。
    expect(source!.slice("data:image/svg+xml;charset=utf-8,".length)).not.toMatch(/[<>"]/);
    const unsafe = [
      `<svg><script>alert(1)</script></svg>`,
      `<svg onload="x()"><rect/></svg>`,
      `<svg><a href="https://example.com"><rect/></a></svg>`,
      `<svg><image href="https://example.com/x.png"/></svg>`,
      `<svg><foreignObject><div/></foreignObject></svg>`,
      `<svg><rect style="fill:url(#a)"/></svg>`,
      `<svg><rect fill="url(https://example.com/a)"/></svg>`,
      `<!DOCTYPE svg><svg><rect/></svg>`,
      `<?xml version="1.0"?><svg><rect/></svg>`,
      `<svg><rect/>&ext;</svg>`,
      `<svg><use/></svg>`,
      `<div><svg><rect/></svg></div>`,
      `<svg><rect/></svg><script/>`,
      `<svg><rect/>`,
      "",
      `<svg>${"<rect/>".repeat(40_000)}</svg>`,
    ];
    for (const svg of unsafe)
      expect([svg.slice(0, 40), qrImageSourceOf(svg)]).toEqual([svg.slice(0, 40), null]);
  });

  it("checks names as the core does", () => {
    expect(nameError("  ", 40)).toBe("empty");
    expect(nameError("a".repeat(41), 40)).toBe("tooLong");
    expect(nameError("Desk\u0007card", 40)).toBe("control");
    expect(nameError("桌面卡片", ANET_LOCAL_CARD_NAME_MAX)).toBeNull();
    expect(nameError("一".repeat(ANET_LOCAL_CARD_NAME_MAX + 1), ANET_LOCAL_CARD_NAME_MAX)).toBe(
      "tooLong",
    );
  });

  it("sends only the card settings that changed and names durations", () => {
    const before: ANetLocalCardSettingsValues = {
      readout: "always",
      screenOffBattery: 30,
      screenOffPower: 120,
      autoLock: 300,
      volume: 6,
      network: "ask",
    };
    expect(cardSettingsChangeOf(before, { ...before })).toEqual({});
    expect(cardSettingsChangeOf(before, { ...before, volume: 8, network: "deny" })).toEqual({
      volume: 8,
      network: "deny",
    });
    expect(durationChoiceOf(0)).toEqual({ id: "anetServices.cardSettings.never" });
    expect(durationChoiceOf(30)).toEqual({
      id: "anetServices.cardSettings.seconds",
      values: { count: 30 },
    });
    expect(durationChoiceOf(300)).toEqual({
      id: "anetServices.cardSettings.minutes",
      values: { count: 5 },
    });
    expect(durationChoiceOf(3600)).toEqual({
      id: "anetServices.cardSettings.hours",
      values: { count: 1 },
    });
  });
});

describe("provider keys", () => {
  it("turns a typed key into one change and an emptied input, never keeping the key", () => {
    const submission = keySubmissionOf("minimax", "  sk-test-0123456789  ");
    expect(submission).toEqual({
      change: { provider: "minimax", key: "sk-test-0123456789" },
      nextDraft: "",
    });
    expect(keySubmissionOf("openai", "")).toBeNull();
    expect(keySubmissionOf("openai", "two words")).toBeNull();
  });

  it("checks the key and the interface address before sending", () => {
    expect(keyInputError("")).toBe("empty");
    expect(keyInputError("a".repeat(ANET_LOCAL_KEY_MAX + 1))).toBe("tooLong");
    expect(keyInputError("abc\u0000def")).toBe("invalid");
    expect(keyInputError("abc def")).toBe("invalid");
    expect(keyInputError("sk-abc")).toBeNull();
    expect(baseUrlError("")).toBeNull();
    expect(baseUrlError("http://127.0.0.1:11434/v1")).toBeNull();
    expect(baseUrlError("https://api.example.com/v1")).toBeNull();
    expect(baseUrlError("file:///etc/passwd")).toBe("invalid");
    expect(baseUrlError("not a url")).toBe("invalid");
  });

  it("lists each model of the detected local services as one choice", () => {
    const engines = {
      servers: [
        { name: "Local server", baseURL: "http://127.0.0.1:11434/v1", models: ["m1", "m2"] },
        { name: "Other", baseURL: "http://127.0.0.1:1234/v1", models: [] },
      ],
      intent: null,
      embedding: null,
      asr: null,
      tts: null,
    } as unknown as ANetLocalEngines;
    expect(detectedChoicesOf(engines)).toEqual([
      { name: "Local server", baseURL: "http://127.0.0.1:11434/v1", model: "m1" },
      { name: "Local server", baseURL: "http://127.0.0.1:11434/v1", model: "m2" },
    ]);
    expect(detectedChoicesOf(null)).toEqual([]);
  });
});

describe("data and diagnostics", () => {
  it("never asks for a permission the core does not need", () => {
    const speech = permissionRowOf(
      permission({ id: "speech-recognition", state: "denied", needed: false }),
    );
    expect(speech).toMatchObject({
      stateId: "anetServices.permission.state.notNeeded",
      actionId: null,
    });
    const network = permissionRowOf(permission({ state: "denied" }));
    expect(network).toMatchObject({
      shape: "hollow",
      stateId: "anetServices.permission.state.denied",
      actionId: "anetServices.permission.local-network.action",
    });
    expect(permissionRowOf(permission({ state: "granted" }))).toMatchObject({
      shape: "solid",
      actionId: null,
    });
    expect(permissionRowOf(permission({ id: "keychain", state: "restricted" })).actionId).toBe(
      "anetServices.permission.keychain.action",
    );
    expect(permissionRowOf(permission({ id: "camera", state: "denied" }))).toMatchObject({
      labelId: null,
      actionId: null,
    });
  });

  it("shows known attention items in the interface language and drops unknown ones", () => {
    expect(
      attentionMessagesOf([
        { code: "pairing_request", severity: "decision", service: null, session: "s1" },
        { code: "service_not_ready", severity: "problem", service: "chat", session: null },
        { code: "service_not_ready", severity: "problem", service: null, session: null },
        { code: "brand_new", severity: "problem", service: null, session: null },
      ]),
    ).toEqual([
      { code: "pairing_request", id: "anetServices.attention.pairing_request", values: undefined },
      {
        code: "service_not_ready",
        id: "anetServices.attention.service_not_ready",
        values: { service: "chat" },
      },
      {
        code: "service_not_ready",
        id: "anetServices.attention.service_not_ready.any",
        values: undefined,
      },
    ]);
  });

  it("describes the run state by shape and words", () => {
    expect(runStateOf(diagnostics()).map((item) => [item.id, item.shape])).toEqual([
      ["gateway", "solid"],
      ["capabilityInterface", "solid"],
      ["sync", "solid"],
    ]);
    const failing = runStateOf(
      diagnostics({
        gateway: { listening: false, port: null, url: "", addresses: [], error: "EADDRINUSE" },
        capabilityInterface: { ok: false, error: "bind failed" },
        sync: { at: null, error: null },
      }),
    );
    expect(failing.map((item) => [item.shape, item.stateId, item.error])).toEqual([
      ["hollow", "anetServices.diagnostics.gateway.notListening", "EADDRINUSE"],
      ["hollow", "anetServices.diagnostics.capability.failed", "bind failed"],
      ["secondary", "anetServices.diagnostics.sync.never", null],
    ]);
  });

  it("formats uptime, sizes and memory input", () => {
    expect(uptimeOf(90_061)).toEqual({
      id: "anetServices.diagnostics.uptime.days",
      values: { days: 1, hours: 1 },
    });
    expect(uptimeOf(3_700)).toEqual({
      id: "anetServices.diagnostics.uptime.hours",
      values: { hours: 1, minutes: 1 },
    });
    expect(uptimeOf(59).id).toBe("anetServices.diagnostics.uptime.minutes");
    expect(bytesText(512, "en-US")).toBe("512 B");
    expect(bytesText(1536, "en-US")).toBe("1.5 KB");
    expect(bytesText(5 * 1024 ** 3, "en-US")).toBe("5 GB");
    expect(memoryTextError(" ")).toBe("empty");
    expect(memoryTextError("x".repeat(ANET_LOCAL_MEMORY_TEXT_MAX + 1))).toBe("tooLong");
    expect(memoryTextError("Buy milk")).toBeNull();
  });
});

describe("reading plan and change notifications", () => {
  const active = (plan: Record<string, number | null>) =>
    Object.entries(plan)
      .filter(([, value]) => value !== null)
      .map(([kind]) => kind)
      .sort();

  it("reads only what each section shows", () => {
    const plan = (section: "devices" | "data" | "diagnostics") =>
      active(pollingPlanOf({ pollingClass: "online", section, inferenceBusy: false }));
    expect(plan("devices")).toEqual(["core", "devices"]);
    expect(plan("data")).toEqual(["core", "storage"]);
    expect(plan("diagnostics")).toEqual(["core", "diagnostics", "node", "usageReport"]);
    const offline = pollingPlanOf({
      pollingClass: "offline",
      section: "devices",
      inferenceBusy: false,
    });
    expect(active(offline)).toEqual(["core"]);
    expect(Object.keys(offline).sort()).toEqual([...ANET_LOCAL_READ_KINDS].sort());
  });

  it("reads devices often while pairing and slows fixed reads when the core sends changes", () => {
    expect(
      pollingPlanOf({ pollingClass: "online", section: "devices", inferenceBusy: false }).devices,
    ).toBe(ANET_LOCAL_DEVICES_POLL_MS);
    expect(
      pollingPlanOf({
        pollingClass: "online",
        section: "devices",
        inferenceBusy: false,
        pairingActive: true,
        changes: true,
      }).devices,
    ).toBe(ANET_LOCAL_DEVICES_PAIRING_POLL_MS);
    const slowed = pollingPlanOf({
      pollingClass: "online",
      section: "services",
      inferenceBusy: true,
      changes: true,
    });
    expect(slowed.services).toBe(ANET_LOCAL_SERVICES_POLL_MS * ANET_LOCAL_CHANGES_SLOWDOWN);
    expect(slowed.inference).toBe(ANET_LOCAL_INFERENCE_BUSY_POLL_MS);
  });

  it("reloads on a change or a restarted core and waits otherwise", () => {
    expect(changesActionOf({ previousSeq: null, seq: 4, changed: true })).toBe("wait");
    expect(changesActionOf({ previousSeq: 4, seq: 5, changed: true })).toBe("reload");
    expect(changesActionOf({ previousSeq: 5, seq: 5, changed: false })).toBe("wait");
    expect(changesActionOf({ previousSeq: 9, seq: 2, changed: false })).toBe("reload");
  });

  it("keeps attention items beside the data and notices active pairing", () => {
    const withDevices = reduceANetLocalView(INITIAL_ANET_LOCAL_VIEW_STATE, {
      type: "devices",
      reply: { state: "connected", devices: devices() },
    });
    expect(pairingActiveOf(withDevices)).toBe(false);
    const attention = [
      { code: "pairing_request", severity: "decision" as const, service: null, session: "s1" },
    ];
    const noticed = reduceANetLocalView(withDevices, { type: "attention", attention });
    expect(noticed.devices).toBe(withDevices.devices);
    expect(noticed.attention).toEqual(attention);
    expect(reduceANetLocalView(noticed, { type: "attention", attention: [...attention] })).toBe(
      noticed,
    );
    const pairing = reduceANetLocalView(noticed, {
      type: "devices",
      reply: {
        state: "connected",
        devices: devices({ pairing: { open: true, until: NOW + 60, sessions: [] } }),
      },
    });
    expect(pairingActiveOf(pairing)).toBe(true);
    const offer = reduceANetLocalView(noticed, {
      type: "devices",
      reply: {
        state: "connected",
        devices: devices({
          offers: [
            {
              id: "o1",
              name: "",
              createdAt: NOW,
              expiresAt: NOW + 300,
              state: "open",
              usedAt: null,
            },
          ],
        }),
      },
    });
    expect(pairingActiveOf(offer)).toBe(true);
  });
});

describe("messages of the new sections", () => {
  it("has an English message for every id these functions produce", () => {
    const ids = [
      ...deviceRowsOf(
        devices({
          devices: [
            device(),
            device({ id: "p", kind: "phone", online: false }),
            device({ id: "n", online: false, lastSeen: null }),
          ],
        }),
      ).map((row) => row.stateId),
      ...[...CARD_SCREEN_OFF_CHOICES, ...CARD_AUTO_LOCK_CHOICES, 30].map(
        (seconds) => durationChoiceOf(seconds).id,
      ),
      ...(["local-network", "speech-recognition", "keychain"] as const).flatMap((id) =>
        (["granted", "denied", "not-determined", "restricted", "unknown"] as const).flatMap(
          (state) => {
            const row = permissionRowOf(permission({ id, state }));
            return [row.labelId, row.stateId, row.actionId];
          },
        ),
      ),
      permissionRowOf(permission({ id: "speech-recognition", needed: false })).stateId,
      ...attentionMessagesOf(
        [
          "pairing_request",
          "local_network_denied",
          "node_not_running",
          "sync_failed",
          "gateway_not_listening",
          "capability_socket_failed",
          "service_not_ready",
        ].map((code) => ({ code, severity: "problem" as const, service: null, session: null })),
      ).map((item) => item.id),
      ...runStateOf(diagnostics()).map((item) => item.stateId),
      ...runStateOf(
        diagnostics({
          gateway: { listening: false, port: null, url: "", addresses: [], error: null },
          capabilityInterface: { ok: false, error: null },
          sync: { at: null, error: "x" },
        }),
      ).map((item) => item.stateId),
      ...[59, 3_700, 90_061].map((seconds) => uptimeOf(seconds).id),
      ...(
        [
          { kind: "revoke-device", id: "c", name: "n" },
          { kind: "clear-key", provider: "minimax", name: "n" },
          { kind: "delete-memory", id: 1 },
          { kind: "delete-recording", cid: "c", name: "n" },
          { kind: "stop-node" },
        ] as const
      ).flatMap((confirmation) =>
        Object.values(confirmationTextOf(confirmation as never)).map((message) => message.id),
      ),
      ...[
        "no_such_card",
        "no_such_session",
        "no_such_offer",
        "no_such_provider",
        "bad_name",
        "bad_settings",
        "bad_key",
        "unsafe_qr",
        "text_required",
        "bad_cid",
      ].map((code) => refusalMessageOf({ code, detail: null, retryAfter: null }).id),
    ].filter((id): id is string => typeof id === "string");
    expect(ids.filter((id) => !(id in anetServicesMessagesEnUS))).toEqual([]);
    // 新的文案不把本机核心说成一个单独的应用。
    for (const text of Object.values(anetServicesMessagesEnUS)) {
      expect(text).not.toContain("ANet Local");
    }
  });
});
