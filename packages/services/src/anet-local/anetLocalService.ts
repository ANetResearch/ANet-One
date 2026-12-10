import { stat } from "node:fs/promises";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import type {
  ANetLocalInferenceChange,
  ANetLocalServiceChange,
  IANetLocalService,
} from "./contract.js";
import {
  mapCore,
  mapInference,
  mapNode,
  mapProviders,
  mapService,
  mapServiceUsage,
  mapSetupNode,
  mapSetupSteps,
  mapTryOutput,
  tryModelOf,
  wireGrantBody,
  wireLimitsBody,
  wireModelBody,
  wireOpenSettingsBody,
  wireServiceSettingsBody,
  wireSetupBody,
  wireSourceBody,
  wireStartAtLoginBody,
  wireTryBody,
} from "./coreWire.js";
import {
  ANetLocalApiError,
  ANetLocalTransportError,
  createANetLocalClient,
  type ANetLocalClient,
} from "./localClient.js";
import { resolveANetLocalSocket, type ANetLocalSocketLocation } from "./localPaths.js";
import {
  checkCorePage,
  checkInferenceChange,
  checkServiceChange,
  checkServiceKey,
  checkSetupRequest,
  checkTryRequest,
  checkUsageHours,
} from "./localRequests.js";
import type {
  ANetLocalFailure,
  ANetLocalOffline,
  ANetLocalOutcome,
  ANetLocalRefusal,
  ANetLocalReply,
  ANetLocalServiceEntry,
  ANetLocalTryResult,
} from "./types.js";

export interface ANetLocalServiceOptions {
  /** 测试注入；缺省按 $ANET_LOCAL_DIR 与 ~/.anet-local 解析。 */
  resolveSocket?: () => ANetLocalSocketLocation;
  createClient?: (socketPath: string) => ANetLocalClient;
  /** 套接字是否存在；缺省用 fs.stat，ENOENT/ENOTDIR 为不存在。 */
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
}

async function defaultSocketExists(socketPath: string): Promise<boolean> {
  try {
    await stat(socketPath);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    // 目录不可读等其他错误交给连接去报告具体原因，不当作未安装。
    return !(code === "ENOENT" || code === "ENOTDIR");
  }
}

const APPLIED: ANetLocalOutcome = { outcome: "applied" };
const UNSUPPORTED: ANetLocalOutcome = { outcome: "unsupported" };

function refusalOf(error: ANetLocalApiError): ANetLocalRefusal {
  return { code: error.code, detail: error.detail, retryAfter: error.retryAfter };
}

/** 修改的拒绝（核心的任何错误应答）是结果，不是离线；传输失败照常抛出。 */
async function asOutcome(run: () => Promise<unknown>): Promise<ANetLocalOutcome> {
  try {
    await run();
    return APPLIED;
  } catch (error) {
    if (error instanceof ANetLocalApiError)
      return { outcome: "refused", refusal: refusalOf(error) };
    throw error;
  }
}

/**
 * Host 侧 ANet Local 服务（specs/anet-local-core-link.md）。
 *
 * 每次调用先检查套接字：不存在时报告 not-installed（macOS）或 unsupported（其他平台），
 * 不连接、不记日志，也不自行重试。连接失败、超时、应答异常、核心对读取的错误应答报告
 * unavailable，原因变化时记一条 warn。修改在发送后读取核心的当前值并一并返回；
 * 本服务不保存核心的任何数据。
 */
export function createANetLocalService(options: ANetLocalServiceOptions = {}): IANetLocalService {
  const resolveSocket = options.resolveSocket ?? (() => resolveANetLocalSocket());
  const createClient =
    options.createClient ?? ((socketPath: string) => createANetLocalClient({ socketPath }));
  const socketExists = options.socketExists ?? defaultSocketExists;
  const logger = options.logger ?? createServiceLogger("anet-local");
  let lastReported: "connected" | ANetLocalFailure | null = null;

  const noteConnected = () => {
    if (lastReported !== null && lastReported !== "connected") {
      logger.info(undefined, "ANet Local answers again");
    }
    lastReported = "connected";
  };
  const noteOffline = (offline: ANetLocalOffline) => {
    if (offline.state !== "unavailable") {
      // 未安装、不支持是正常状态，不记日志。
      lastReported = null;
      return;
    }
    if (lastReported !== offline.reason) {
      logger.warn(undefined, `ANet Local unavailable (${offline.reason}): ${offline.detail}`);
    }
    lastReported = offline.reason;
  };

  function offlineOf(
    error: unknown,
    whenMissing: "not-installed" | "unsupported",
  ): ANetLocalOffline {
    if (error instanceof ANetLocalTransportError) {
      if (error.reason === "socket-missing") return { state: whenMissing };
      return { state: "unavailable", reason: error.reason, detail: error.message };
    }
    if (error instanceof ANetLocalApiError) {
      return { state: "unavailable", reason: "core-error", detail: error.message };
    }
    const detail = error instanceof Error ? error.message : String(error);
    return { state: "unavailable", reason: "connection-failed", detail };
  }

  async function withCore<T extends object>(
    run: (client: ANetLocalClient) => Promise<T>,
  ): Promise<ANetLocalReply<T>> {
    const location = resolveSocket();
    if (!location.supported) return { state: "unsupported" };
    if (!(await socketExists(location.socketPath))) {
      const offline: ANetLocalOffline = { state: location.whenMissing };
      noteOffline(offline);
      return offline;
    }
    try {
      const value = await run(createClient(location.socketPath));
      noteConnected();
      return { state: "connected", ...value };
    } catch (error) {
      const offline = offlineOf(error, location.whenMissing);
      noteOffline(offline);
      return offline;
    }
  }

  const readFeatures = async (client: ANetLocalClient) =>
    mapCore(await client.core(), null).features;

  const readServices = async (client: ANetLocalClient) => (await client.services()).map(mapService);

  /** 发送一项服务设置并读回服务列表；被拒绝时重新读取，界面总是显示核心的当前值。 */
  async function writeService(
    client: ANetLocalClient,
    key: string,
    body: Record<string, unknown>,
  ): Promise<{ result: ANetLocalOutcome; services: readonly ANetLocalServiceEntry[] }> {
    try {
      const services = (await client.updateService(key, body)).map(mapService);
      return { result: APPLIED, services };
    } catch (error) {
      if (!(error instanceof ANetLocalApiError)) throw error;
      return {
        result: { outcome: "refused", refusal: refusalOf(error) },
        services: await readServices(client),
      };
    }
  }

  async function changeServiceWith(
    client: ANetLocalClient,
    change: ANetLocalServiceChange,
  ): Promise<{ result: ANetLocalOutcome; services: readonly ANetLocalServiceEntry[] }> {
    if (change.kind === "settings") {
      return writeService(client, change.key, wireServiceSettingsBody(change));
    }
    // 限频与授权是 1.0 的功能：较早的核心会忽略未知字段、对未知路由回答 404，因此先确认核心声明了它们。
    const features = await readFeatures(client);
    if (!(change.kind === "limits" ? features.limits : features.grants)) {
      return { result: UNSUPPORTED, services: await readServices(client) };
    }
    if (change.kind === "limits") {
      return writeService(client, change.key, wireLimitsBody(change.callerClass, change.limits));
    }
    const result = await asOutcome(() => writeGrant(client, change));
    return { result, services: await readServices(client) };
  }

  /**
   * 授权路由：添加与修改共用 POST …/grants（核心按 AID 添加或修改），撤销为 POST …/revoke。
   * 核心的添加路由也会修改已有授权、修改也会建立缺失的授权，因此先读取该服务：添加已有的对象与修改
   * 已不存在的对象都是拒绝（另一处界面可能刚改过同一份设置）。
   */
  async function writeGrant(
    client: ANetLocalClient,
    change: Extract<ANetLocalServiceChange, { kind: `grant-${string}` }>,
  ): Promise<void> {
    if (change.kind === "grant-revoke") {
      await client.revokeGrant(change.key, change.aid);
      return;
    }
    const exists = (mapService(await client.service(change.key)).grants ?? []).some(
      (grant) => grant.aid === change.aid,
    );
    if (change.kind === "grant-add") {
      if (exists) throw new ANetLocalApiError("duplicate_grant", null, 400);
      await client.putGrant(
        change.key,
        wireGrantBody({ aid: change.aid, label: change.label, expiresAt: change.expiresAt }),
      );
      return;
    }
    if (!exists) throw new ANetLocalApiError("no_such_grant", null, 404);
    await client.putGrant(change.key, wireGrantBody(change));
  }

  async function changeInferenceWith(
    client: ANetLocalClient,
    change: ANetLocalInferenceChange,
  ): Promise<ANetLocalOutcome> {
    switch (change.kind) {
      case "start":
      case "stop":
        return asOutcome(() => client.localModel(change.kind, wireModelBody(null)));
      case "install":
      case "select":
        return asOutcome(() => client.localModel(change.kind, wireModelBody(change.model)));
      case "start-at-login": {
        const settings = await client.settings();
        const body = wireStartAtLoginBody(change.enabled, settings.launchAtLogin ?? null);
        return asOutcome(() => client.updateSettings(body));
      }
      case "source":
        return asOutcome(() => client.updateSettings(wireSourceBody(change.source)));
    }
  }

  const readInference = async (client: ANetLocalClient) => {
    const [engines, settings] = await Promise.all([client.engines(), client.settings()]);
    return mapInference(engines, settings);
  };

  return {
    getCore: () =>
      withCore(async (client) => {
        const core = await client.core();
        const settings = core?.app?.version ? null : await client.settings();
        return { core: mapCore(core, settings) };
      }),
    getServices: () => withCore(async (client) => ({ services: await readServices(client) })),
    getServiceUsage: async (request) => {
      const key = checkServiceKey(request?.key);
      const hours = checkUsageHours(request?.hours);
      return withCore(async (client) => {
        try {
          return { usage: mapServiceUsage(key, hours, await client.serviceUsage(key, hours)) };
        } catch (error) {
          // 较早的核心没有该路由（404 not_found）：没有按服务的用量，不是故障。
          if (error instanceof ANetLocalApiError && error.httpStatus === 404)
            return { usage: null };
          throw error;
        }
      });
    },
    getInference: () => withCore(async (client) => ({ inference: await readInference(client) })),
    getNode: () => withCore(async (client) => ({ node: mapNode(await client.node()) })),
    getProviders: () =>
      withCore(async (client) => ({ providers: mapProviders(await client.providers()) })),
    changeService: async (change) => {
      const checked = checkServiceChange(change);
      return withCore((client) => changeServiceWith(client, checked));
    },
    changeInference: async (change) => {
      const checked = checkInferenceChange(change);
      return withCore(async (client) => {
        const result = await changeInferenceWith(client, checked);
        return { result, inference: await readInference(client) };
      });
    },
    setupNode: async (request) => {
      const input = checkSetupRequest(request);
      return withCore(async (client) => {
        const features = await readFeatures(client);
        if (!features.nodeSetup) {
          return { result: UNSUPPORTED, ok: false, steps: [], node: mapNode(await client.node()) };
        }
        try {
          const setup = await client.nodeSetup(wireSetupBody(input));
          const node = mapSetupNode(setup) ?? mapNode(await client.node());
          return { result: APPLIED, ok: setup.ok === true, steps: mapSetupSteps(setup), node };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          return {
            result: { outcome: "refused", refusal: refusalOf(error) },
            ok: false,
            steps: [],
            node: mapNode(await client.node()),
          };
        }
      });
    },
    tryService: async (request) => {
      const { capability, text } = checkTryRequest(request);
      return withCore(async (client) => {
        let result: ANetLocalTryResult;
        try {
          const reply = await client.tryCapability(wireTryBody(capability, text));
          const output = mapTryOutput(capability, reply.result);
          result = output
            ? { outcome: "done", output, ms: reply.ms ?? 0, model: tryModelOf(reply.result) }
            : {
                outcome: "refused",
                refusal: { code: "unexpected_result", detail: null, retryAfter: null },
              };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          result = { outcome: "refused", refusal: refusalOf(error) };
        }
        return { result };
      });
    },
    openCorePage: async (request) => {
      const page = checkCorePage(request);
      return withCore(async (client) => ({
        result: await asOutcome(() => client.openSettings(wireOpenSettingsBody(page))),
      }));
    },
  };
}
