import { describe, expect, it } from "vitest";
import type {
  ANetLocalGrant,
  ANetLocalInference,
  ANetLocalModel,
  ANetLocalNode,
  ANetLocalServiceEntry,
  ANetLocalSetupStep,
} from "@anet-one/services";
import {
  ANET_LOCAL_INFERENCE_BUSY_POLL_MS,
  ANET_LOCAL_OFFLINE_RECHECK_MS,
  ANET_LOCAL_SERVICES_POLL_MS,
  firstPollDelay,
  pollingClassOf,
  pollingPlanOf,
} from "@/anet-services/domain/polling.js";
import {
  INITIAL_ANET_LOCAL_VIEW_STATE,
  inferenceBusyOf,
  reduceANetLocalView,
} from "@/anet-services/domain/state.js";
import {
  callerKindTextId,
  chatEngineFor,
  chatUsesLocalModel,
  confirmationTextOf,
  engineTextId,
  expiresAtOf,
  grantInputError,
  grantNameOf,
  grantStatusOf,
  limitsAreDefault,
  limitsDraftOf,
  outcomeMessageOf,
  parseLimitsDraft,
  refusalMessageOf,
  sameLimits,
  scopeNeedsConfirmation,
  scopeOptionsOf,
  serviceTextIds,
  tryCapabilityOf,
} from "@/anet-services/domain/services.js";
import {
  inferenceViewOf,
  modelRowsOf,
  nodeViewOf,
  selectNeedsConfirmation,
  hubInputOf,
  isValidHubAddress,
  isValidNodeName,
  setupMarkOf,
  setupReasonTextId,
  setupStepTextId,
  startsAtLogin,
} from "@/anet-services/domain/inference.js";
import { anetServicesMessagesEnUS } from "@/anet-services/messages/en-US.js";
import { anetServicesMessagesEsES } from "@/anet-services/messages/es-ES.js";
import { anetServicesMessagesHiIN } from "@/anet-services/messages/hi-IN.js";
import { anetServicesMessagesIdID } from "@/anet-services/messages/id-ID.js";
import { anetServicesMessagesJaJP } from "@/anet-services/messages/ja-JP.js";
import { anetServicesMessagesKoKR } from "@/anet-services/messages/ko-KR.js";
import { anetServicesMessagesPtBR } from "@/anet-services/messages/pt-BR.js";
import { anetServicesMessagesRuRU } from "@/anet-services/messages/ru-RU.js";
import { anetServicesMessagesTrTR } from "@/anet-services/messages/tr-TR.js";
import { anetServicesMessagesZhCN } from "@/anet-services/messages/zh-CN.js";

/* ANet 页「服务」与「模型」分区的界面逻辑（specs/anet-local-core-link.md）：读取节奏、应答归约、
   范围与确认、对话服务的引擎、授权与限频的输入、推理与节点的显示，以及十种语言的文案表。 */

const NOW = 1_766_000_000;
const AID = `bafy${"a".repeat(55)}`;
const LIMITS = { perCallerPerMinute: 20, perCallerPerDay: 500, totalPerMinute: 60, concurrent: 2 };

function service(overrides: Partial<ANetLocalServiceEntry> = {}): ANetLocalServiceEntry {
  return {
    key: "chat",
    title: "Chat",
    summary: "",
    capabilities: ["llm.chat/1"],
    engines: [
      { id: "minimax", title: "MiniMax", ready: false, note: "" },
      { id: "mlx", title: "Local", ready: true, note: "" },
      { id: "openai", title: "Compatible", ready: true, note: "" },
    ],
    engine: "mlx",
    enabled: true,
    scope: "mine",
    publicAllowed: true,
    ready: true,
    note: "",
    calls24h: 0,
    grants: [],
    limits: { card: LIMITS, peer: LIMITS },
    limitDefaults: { card: LIMITS, peer: LIMITS },
    ...overrides,
  };
}

function grant(overrides: Partial<ANetLocalGrant> = {}): ANetLocalGrant {
  return {
    aid: AID,
    label: "",
    addedAt: NOW - 100,
    expiresAt: null,
    enabled: true,
    limits: null,
    state: "active",
    ...overrides,
  };
}

function model(overrides: Partial<ANetLocalModel> = {}): ANetLocalModel {
  return {
    id: "small",
    title: "Small",
    repo: "org/small",
    size: "2 GB",
    memoryGB: 4,
    installed: true,
    ...overrides,
  };
}

function inference(overrides: Partial<ANetLocalInference> = {}): ANetLocalInference {
  return {
    state: "installed",
    detail: "",
    progress: 0,
    selected: model(),
    catalog: [model(), model({ id: "large", title: "Large", installed: false })],
    runtimeInstalled: true,
    startedAt: null,
    source: "modelscope",
    autostart: false,
    launchAtLogin: false,
    ...overrides,
  };
}

function node(overrides: Partial<ANetLocalNode> = {}): ANetLocalNode {
  return {
    running: true,
    aid: AID,
    name: "",
    hub: "hub.example",
    hubState: "registered",
    registered: true,
    version: "1.0",
    message: "",
    offered: [],
    ...overrides,
  };
}

describe("reading plan", () => {
  it("reads only while visible and only what the section shows", () => {
    expect(pollingClassOf({ visible: false, connection: "connected" })).toBe("none");
    expect(pollingClassOf({ visible: true, connection: "unsupported" })).toBe("none");
    expect(pollingClassOf({ visible: true, connection: "checking" })).toBe("online");
    expect(pollingClassOf({ visible: true, connection: "unavailable" })).toBe("offline");

    const services = pollingPlanOf({
      pollingClass: "online",
      section: "services",
      inferenceBusy: false,
    });
    expect(services.services).toBe(ANET_LOCAL_SERVICES_POLL_MS);
    expect(services.node).not.toBeNull();
    expect(services.providers).toBeNull();

    const models = pollingPlanOf({
      pollingClass: "online",
      section: "models",
      inferenceBusy: true,
    });
    expect(models.services).toBeNull();
    expect(models.node).toBeNull();
    expect(models.providers).not.toBeNull();
    expect(models.inference).toBe(ANET_LOCAL_INFERENCE_BUSY_POLL_MS);
  });

  it("only rechecks the core while offline and reads nothing when hidden", () => {
    expect(
      pollingPlanOf({ pollingClass: "offline", section: "services", inferenceBusy: false }),
    ).toEqual({
      core: ANET_LOCAL_OFFLINE_RECHECK_MS,
      services: null,
      inference: null,
      node: null,
      providers: null,
    });
    const none = pollingPlanOf({ pollingClass: "none", section: "models", inferenceBusy: true });
    expect(Object.values(none).every((value) => value === null)).toBe(true);
  });

  it("reads at once when the interval has passed and waits out the rest otherwise", () => {
    expect(firstPollDelay({ intervalMs: 10_000, lastSettledAt: null, now: 50_000 })).toBe(0);
    expect(firstPollDelay({ intervalMs: 10_000, lastSettledAt: 30_000, now: 50_000 })).toBe(0);
    expect(firstPollDelay({ intervalMs: 10_000, lastSettledAt: 46_000, now: 50_000 })).toBe(6_000);
  });
});

describe("view state", () => {
  it("stores connected replies and keeps the same object when nothing changed", () => {
    const first = reduceANetLocalView(INITIAL_ANET_LOCAL_VIEW_STATE, {
      type: "services",
      reply: { state: "connected", services: [service()] },
    });
    expect(first.connection).toBe("connected");
    expect(first.services).toHaveLength(1);
    const again = reduceANetLocalView(first, {
      type: "services",
      reply: { state: "connected", services: [service()] },
    });
    expect(again).toBe(first);
  });

  it("clears all data when the core goes away", () => {
    const online = reduceANetLocalView(INITIAL_ANET_LOCAL_VIEW_STATE, {
      type: "inference",
      reply: { state: "connected", inference: inference({ state: "installing", progress: 0.4 }) },
    });
    expect(inferenceBusyOf(online)).toBe(true);
    const offline = reduceANetLocalView(online, {
      type: "node",
      reply: { state: "unavailable", reason: "timeout", detail: "5000 ms" },
    });
    expect(offline.connection).toBe("unavailable");
    expect(offline.inference).toBeNull();
    expect(offline.offline).toEqual({ state: "unavailable", reason: "timeout", detail: "5000 ms" });
    expect(inferenceBusyOf(offline)).toBe(false);
  });

  it("keeps usage per service, with null for a core without per-caller usage", () => {
    const state = reduceANetLocalView(INITIAL_ANET_LOCAL_VIEW_STATE, {
      type: "usage",
      key: "chat",
      reply: { state: "connected", usage: null },
    });
    expect(state.usage).toEqual({ chat: null });
  });
});

describe("services", () => {
  it("never offers Everyone for personal-data services and confirms only widening to Everyone", () => {
    const options = scopeOptionsOf(service({ key: "memory", publicAllowed: false }));
    expect(options.map((option) => [option.scope, option.disabled])).toEqual([
      ["mine", false],
      ["people", false],
      ["public", true],
    ]);
    expect(scopeNeedsConfirmation("mine", "public")).toBe(true);
    expect(scopeNeedsConfirmation("people", "public")).toBe(true);
    expect(scopeNeedsConfirmation("public", "mine")).toBe(false);
    expect(scopeNeedsConfirmation("mine", "people")).toBe(false);
  });

  it("states the consequence in each confirmation", () => {
    const revoke = confirmationTextOf({ kind: "revoke", service: "Chat", grant: "Alice" });
    expect(revoke.consequence).toEqual({
      id: "anetServices.confirm.revoke.consequence",
      values: { name: "Alice", service: "Chat" },
    });
    expect(confirmationTextOf({ kind: "scope-public", service: "Chat" }).consequence.id).toBe(
      "anetServices.confirm.public.consequence",
    );
  });

  it("switches the chat engine to and from the local model", () => {
    expect(chatUsesLocalModel([service()])).toBe(true);
    expect(chatEngineFor([service()], true)).toBeNull();
    expect(chatEngineFor([service()], false)).toBe("openai");
    const noneReady = service({
      engines: [
        { id: "minimax", title: "", ready: false, note: "" },
        { id: "mlx", title: "", ready: true, note: "" },
      ],
    });
    expect(chatEngineFor([noneReady], false)).toBe("minimax");
    expect(chatEngineFor([service({ engine: "openai" })], true)).toBe("mlx");
    expect(chatEngineFor([service({ engines: [] })], true)).toBeNull();
    expect(chatEngineFor(null, true)).toBeNull();
  });

  it("offers a local try-out only for text capabilities of non-personal services", () => {
    expect(tryCapabilityOf(service())).toBe("llm.chat/1");
    expect(tryCapabilityOf(service({ capabilities: ["asr.transcribe/1"] }))).toBeNull();
    expect(tryCapabilityOf(service({ publicAllowed: false }))).toBeNull();
  });

  it("translates known services and engines and leaves others to the core's text", () => {
    expect(serviceTextIds("memory")?.title).toBe("anetServices.service.memory.title");
    expect(serviceTextIds("custom")).toBeNull();
    expect(engineTextId("mlx")).toBe("anetServices.engine.mlx");
    expect(engineTextId("custom")).toBeNull();
  });
});

describe("grants", () => {
  it("checks the AID, duplicates and the label length", () => {
    expect(grantInputError("", "", [])).toBeNull();
    expect(grantInputError("bafyshort", "", [])).toBe("anetServices.grants.invalidAid");
    expect(grantInputError(AID.toUpperCase(), "", [])).toBe("anetServices.grants.invalidAid");
    // 与核心一致：bafy 之后可以有大写字母，至多 128 个字符。
    expect(grantInputError(`bafy${"A1".repeat(20)}`, "", [])).toBeNull();
    expect(grantInputError(`bafy${"a".repeat(125)}`, "", [])).toBe(
      "anetServices.grants.invalidAid",
    );
    expect(grantInputError(` ${AID} `, "", [grant()])).toBe("anetServices.grants.duplicate");
    expect(grantInputError(AID, "x".repeat(61), [])).toBe("anetServices.grants.labelTooLong");
    expect(grantInputError(AID, "x".repeat(60), [])).toBeNull();
  });

  it("takes the status from the core's grant state", () => {
    expect(grantStatusOf(grant())).toEqual({ kind: "active", expiresAt: null });
    expect(
      grantStatusOf(grant({ enabled: false, expiresAt: NOW - 10, state: "disabled" })),
    ).toEqual({ kind: "disabled", expiresAt: NOW - 10 });
    expect(grantStatusOf(grant({ expiresAt: NOW, state: "expired" }))).toEqual({
      kind: "expired",
      expiresAt: NOW,
    });
    expect(expiresAtOf(null, NOW)).toBeNull();
    expect(expiresAtOf(7, NOW + 0.6)).toBe(NOW + 7 * 86_400);
  });

  it("names a grant by its label, else by a shortened AID", () => {
    expect(grantNameOf(grant({ label: "Alice" }))).toBe("Alice");
    expect(grantNameOf(grant())).toBe(`${AID.slice(0, 10)}…${AID.slice(-6)}`);
  });
});

describe("limits and usage", () => {
  it("accepts whole numbers from 0 to 1,000,000 only", () => {
    const draft = limitsDraftOf(LIMITS);
    expect(parseLimitsDraft(draft)).toEqual({ limits: LIMITS });
    expect(parseLimitsDraft({ ...draft, concurrent: " 0 " })).toEqual({
      limits: { ...LIMITS, concurrent: 0 },
    });
    expect(parseLimitsDraft({ ...draft, perCallerPerDay: "1.5" })).toEqual({
      invalid: "perCallerPerDay",
    });
    expect(parseLimitsDraft({ ...draft, totalPerMinute: "1000001" })).toEqual({
      invalid: "totalPerMinute",
    });
    expect(parseLimitsDraft({ ...draft, perCallerPerMinute: "-1" })).toEqual({
      invalid: "perCallerPerMinute",
    });
    expect(sameLimits(LIMITS, { ...LIMITS })).toBe(true);
    expect(sameLimits(LIMITS, null)).toBe(false);
    expect(sameLimits(null, null)).toBe(true);
    expect(limitsAreDefault(LIMITS, { ...LIMITS })).toBe(true);
    expect(limitsAreDefault(LIMITS, { ...LIMITS, concurrent: 9 })).toBe(false);
    expect(limitsAreDefault(LIMITS, null)).toBe(true);
  });

  it("names caller classes", () => {
    expect(callerKindTextId("peer")).toBe("anetServices.usage.kind.peer");
    expect(callerKindTextId("robot")).toBeNull();
  });
});

describe("outcomes", () => {
  it("explains refusals and older cores and stays silent on success", () => {
    expect(outcomeMessageOf({ outcome: "applied" })).toBeNull();
    expect(outcomeMessageOf({ outcome: "unsupported" })).toEqual({
      id: "anetServices.older.action",
    });
    expect(
      refusalMessageOf({ code: "personal_data_not_public", detail: null, retryAfter: null }),
    ).toEqual({
      id: "anetServices.refusal.personal_data_not_public",
    });
    // ANet Local 0.2.0 的校验与调用错误码各有自己的说明。
    for (const code of [
      "bad_limits",
      "bad_grants",
      "duplicate_grant",
      "too_many_grants",
      "aid_required",
      "bad_aid",
      "bad_label",
      "bad_expires_at",
      "bad_enabled",
      "not_allowed",
      "grant_expired",
    ]) {
      expect(refusalMessageOf({ code, detail: null, retryAfter: null })).toEqual({
        id: `anetServices.refusal.${code}`,
      });
    }
    expect(refusalMessageOf({ code: "rate_limited", detail: null, retryAfter: 42 })).toEqual({
      id: "anetServices.refusal.rate_limited",
      values: { seconds: 42 },
    });
    expect(refusalMessageOf({ code: "rate_limited", detail: null, retryAfter: null })).toEqual({
      id: "anetServices.refusal.rate_limited.later",
    });
    expect(refusalMessageOf({ code: "brand_new_code", detail: "x", retryAfter: null })).toEqual({
      id: "anetServices.refusal.other",
      values: { code: "brand_new_code" },
    });
  });
});

describe("inference and node", () => {
  it("maps model states to shape, label and allowed actions", () => {
    expect(inferenceViewOf(inference({ state: "running" }))).toMatchObject({
      shape: "solid",
      canStop: true,
      canStart: false,
    });
    expect(inferenceViewOf(inference())).toMatchObject({
      shape: "secondary",
      canStart: true,
      canInstall: false,
    });
    expect(inferenceViewOf(inference({ selected: model({ installed: false }) }))).toMatchObject({
      canStart: false,
      canInstall: true,
    });
    expect(inferenceViewOf(inference({ state: "absent", selected: null }))).toMatchObject({
      shape: "hollow",
      canInstall: true,
    });
    expect(inferenceViewOf(inference({ state: "failed", detail: "out of memory" }))).toMatchObject({
      shape: "hollow",
      failure: "out of memory",
      canStart: true,
    });
  });

  it("reads the install phase from the core's progress", () => {
    const phase = (progress: number) =>
      inferenceViewOf(inference({ state: "installing", progress }));
    expect(phase(0.05)).toMatchObject({
      phaseId: "anetServices.inference.phase.environment",
      percent: 5,
    });
    expect(phase(0.15).phaseId).toBe("anetServices.inference.phase.runtime");
    expect(phase(0.62)).toMatchObject({
      phaseId: "anetServices.inference.phase.download",
      percent: 62,
    });
    expect(inferenceViewOf(inference({ state: "starting" })).phaseId).toBe(
      "anetServices.inference.phase.loading",
    );
  });

  it("treats start at login as both model autostart and opening ANet Local at login", () => {
    expect(startsAtLogin(inference({ autostart: true, launchAtLogin: true }))).toBe(true);
    expect(startsAtLogin(inference({ autostart: true, launchAtLogin: false }))).toBe(false);
    // 无界面运行的核心没有登录项：只看模型随核心载入。
    expect(startsAtLogin(inference({ autostart: true, launchAtLogin: null }))).toBe(true);
    expect(startsAtLogin(inference({ autostart: false, launchAtLogin: true }))).toBe(false);
  });

  it("locks the catalogue while a model installs and confirms switching a running model", () => {
    const idle = modelRowsOf(inference());
    expect(idle.map((row) => [row.model.id, row.selected, row.canDownload, row.canSelect])).toEqual(
      [
        ["small", true, false, false],
        ["large", false, true, false],
      ],
    );
    const installing = modelRowsOf(inference({ state: "installing", progress: 0.4 }));
    expect(installing[0]!.downloading).toBe(true);
    expect(installing.every((row) => !row.canDownload && !row.canSelect)).toBe(true);
    expect(selectNeedsConfirmation(inference({ state: "running" }))).toBe(true);
    expect(selectNeedsConfirmation(inference())).toBe(false);
  });

  it("describes the node by running, registration and hub state", () => {
    expect(nodeViewOf(node())).toEqual({
      shape: "solid",
      labelId: "anetServices.node.state.online",
      hubId: "anetServices.node.hub.registered",
    });
    expect(nodeViewOf(node({ registered: false, hubState: "connecting" })).shape).toBe("spinner");
    expect(nodeViewOf(node({ registered: false, hubState: "" })).hubId).toBe(
      "anetServices.node.hub.none",
    );
    expect(nodeViewOf(node({ running: false, registered: false })).labelId).toBe(
      "anetServices.node.state.stopped",
    );
  });
});

function step(overrides: Partial<ANetLocalSetupStep> = {}): ANetLocalSetupStep {
  return {
    id: "hub",
    outcome: "ok",
    reason: null,
    detail: null,
    command: null,
    advice: null,
    suggestedHub: null,
    hub: null,
    ...overrides,
  };
}

describe("node setup", () => {
  it("names the core's steps and shows action needed as neither done nor failed", () => {
    expect(setupStepTextId(step({ id: "capabilities" }))).toBe(
      "anetServices.node.step.capabilities",
    );
    expect(setupStepTextId(step({ id: "custom" }))).toBeNull();
    expect(
      (["ok", "done", "needs_action", "failed", "skipped"] as const).map((outcome) =>
        setupMarkOf(step({ outcome })),
      ),
    ).toEqual(["complete", "complete", "action", "failed", "skipped"]);
  });

  it("explains known reasons of steps that need action or failed", () => {
    expect(
      setupReasonTextId(step({ outcome: "needs_action", reason: "hub_admission_pending" })),
    ).toBe("anetServices.node.reason.hub_admission_pending");
    expect(setupReasonTextId(step({ outcome: "failed", reason: "sync_failed" }))).toBeNull();
    expect(setupReasonTextId(step({ outcome: "ok", reason: "hub_required" }))).toBeNull();
  });

  it("asks for a node name and hub only while the hub step lacks them", () => {
    const needs = (reason: string, suggestedHub: string | null = "https://hub.example.org") => [
      step({ id: "installed" }),
      step({ outcome: "needs_action", reason, suggestedHub }),
    ];
    expect(hubInputOf(needs("hub_required"))).toEqual({ suggestedHub: "https://hub.example.org" });
    expect(hubInputOf(needs("bad_name", null))).toEqual({ suggestedHub: "" });
    expect(hubInputOf(needs("hub_admission_pending"))).toBeNull();
    expect(hubInputOf([step({ outcome: "done" })])).toBeNull();
  });

  it("checks the hub address and node name as the core does", () => {
    expect(isValidHubAddress("https://hub.example.org")).toBe(true);
    expect(isValidHubAddress(" http://127.0.0.1:8080 ")).toBe(true);
    expect(isValidHubAddress("http://hub.example.org")).toBe(false);
    expect(isValidHubAddress("https://user:pw@hub.example.org")).toBe(false);
    expect(isValidHubAddress("https://hub.example.org/?a=1")).toBe(false);
    expect(isValidHubAddress("hub.example.org")).toBe(false);
    expect(isValidNodeName(" Desk ")).toBe(true);
    expect(isValidNodeName("   ")).toBe(false);
    expect(isValidNodeName("x".repeat(65))).toBe(false);
    expect(isValidNodeName("a\tb")).toBe(false);
  });
});

describe("messages", () => {
  const catalogues: Record<string, Record<string, string>> = {
    "zh-CN": anetServicesMessagesZhCN,
    "ja-JP": anetServicesMessagesJaJP,
    "ko-KR": anetServicesMessagesKoKR,
    "es-ES": anetServicesMessagesEsES,
    "pt-BR": anetServicesMessagesPtBR,
    "ru-RU": anetServicesMessagesRuRU,
    "id-ID": anetServicesMessagesIdID,
    "hi-IN": anetServicesMessagesHiIN,
    "tr-TR": anetServicesMessagesTrTR,
  };
  const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  it.each(Object.entries(catalogues))(
    "%s has every English key with the same placeholders",
    (_, messages) => {
      expect(Object.keys(messages).sort()).toEqual(Object.keys(anetServicesMessagesEnUS).sort());
      for (const [key, text] of Object.entries(anetServicesMessagesEnUS)) {
        expect([key, placeholders(messages[key]!)]).toEqual([key, placeholders(text)]);
      }
    },
  );

  it("uses no exclamation marks in any language", () => {
    for (const messages of [anetServicesMessagesEnUS, ...Object.values(catalogues)]) {
      for (const text of Object.values(messages)) expect(text).not.toMatch(/[!！]/);
    }
  });

  it("has a message for every id the domain functions produce", () => {
    const ids = [
      ...scopeOptionsOf(service()).flatMap((option) => [option.labelId, option.descriptionId]),
      ...(["running", "starting", "installed", "absent", "failed"] as const).flatMap((state) => {
        const view = inferenceViewOf(inference({ state }));
        return [view.labelId, view.phaseId];
      }),
      ...[0.05, 0.2, 0.5].map(
        (progress) => inferenceViewOf(inference({ state: "installing", progress })).phaseId,
      ),
      nodeViewOf(node()).labelId,
      nodeViewOf(node({ registered: false, hubState: "connecting" })).hubId,
      nodeViewOf(node({ registered: false, hubState: "none" })).hubId,
      nodeViewOf(node({ registered: false, hubState: "failed" })).labelId,
      nodeViewOf(node({ registered: false, hubState: "failed" })).hubId,
      nodeViewOf(node({ running: false })).labelId,
      ...["installed", "identity", "hub", "running", "capabilities"].map((id) =>
        setupStepTextId(step({ id })),
      ),
      ...[
        "anet_not_installed",
        "hub_required",
        "name_required",
        "bad_hub",
        "bad_name",
        "hub_pending",
        "hub_admission_pending",
        "node_not_running",
      ].map((reason) => setupReasonTextId(step({ outcome: "needs_action", reason }))),
      ...[
        "voice",
        "chat",
        "summarize",
        "vision",
        "asr",
        "tts",
        "intent",
        "embed",
        "memory",
        "recordings",
      ].flatMap((key) => Object.values(serviceTextIds(key)!)),
      ...["minimax", "mlx", "openai", "apple", "local", "network", "pipeline"].map(engineTextId),
      ...["card", "peer", "local"].map(callerKindTextId),
      ...(["scope-public", "revoke", "select-model"] as const).flatMap((kind) =>
        Object.values(
          confirmationTextOf({ kind, service: "s", grant: "g", model: "m" } as never),
        ).map((message) => message.id),
      ),
      ...[
        "bad_limits",
        "bad_grants",
        "duplicate_grant",
        "too_many_grants",
        "aid_required",
        "bad_aid",
        "bad_label",
        "bad_expires_at",
        "bad_enabled",
        "not_allowed",
        "grant_expired",
        "no_such_grant",
      ].map((code) => refusalMessageOf({ code, detail: null, retryAfter: null }).id),
      refusalMessageOf({ code: "rate_limited", detail: null, retryAfter: 3 }).id,
      refusalMessageOf({ code: "rate_limited", detail: null, retryAfter: null }).id,
      refusalMessageOf({ code: "brand_new_code", detail: null, retryAfter: null }).id,
      outcomeMessageOf({ outcome: "unsupported" })?.id,
    ].filter((id): id is string => typeof id === "string");
    expect(ids.filter((id) => !(id in anetServicesMessagesEnUS))).toEqual([]);
  });
});
