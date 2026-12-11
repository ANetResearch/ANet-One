import { stat } from "node:fs/promises";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import type {
  ANetLocalDeviceChange,
  ANetLocalInferenceChange,
  ANetLocalServiceChange,
  IANetLocalService,
} from "./contract.js";
import {
  CORE_ROUTES,
  localNetworkPermission,
  mapCardState,
  mapCore,
  mapCreatedOffer,
  mapDevices,
  mapDiagnostics,
  mapEngines,
  mapInference,
  mapMemoryMatches,
  mapNode,
  mapPermissions,
  mapProviderSettings,
  mapService,
  mapServiceUsage,
  mapSetupNode,
  mapSetupSteps,
  mapStorage,
  mapTryOutput,
  mapUsageReport,
  tryModelOf,
  wireAutostartBody,
  wireCardStateBody,
  wireGrantBody,
  wireLimitsBody,
  wireModelBody,
  wireProviderBody,
  wireServiceSettingsBody,
  wireSetupBody,
  wireSourceBody,
  wireTryBody,
  mapAttention,
} from "./coreWire.js";
import {
  ANetLocalApiError,
  ANetLocalTransportError,
  createANetLocalClient,
  type ANetLocalClient,
} from "./localClient.js";
import { resolveANetLocalSocket, type ANetLocalSocketLocation } from "./localPaths.js";
import {
  checkCardSettingsChange,
  checkDeviceChange,
  checkDeviceId,
  checkEngineChange,
  checkInferenceChange,
  checkNodeAction,
  checkProviderChange,
  checkProviderId,
  checkSearchQuery,
  checkServiceChange,
  checkServiceKey,
  checkSetupRequest,
  checkStorageChange,
  checkTryRequest,
  checkUsageHours,
  checkChangesSince,
} from "./localRequests.js";
import type {
  ANetLocalFailure,
  ANetLocalOffline,
  ANetLocalOutcome,
  ANetLocalPairOffer,
  ANetLocalPermission,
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
/** 变化通知每次至多等待的秒数（核心的上限为 30）。 */
const ANET_LOCAL_CHANGES_WAIT_SECONDS = 20;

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
 * Host 侧本机核心服务（specs/anet-local-core-link.md）。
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
      logger.info(undefined, "Local core answers again");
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
      logger.warn(undefined, `Local core unavailable (${offline.reason}): ${offline.detail}`);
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
      case "autostart":
        return asOutcome(() => client.updateSettings(wireAutostartBody(change.enabled)));
      case "source":
        return asOutcome(() => client.updateSettings(wireSourceBody(change.source)));
    }
  }

  const readInference = async (client: ANetLocalClient) => {
    const [engines, settings] = await Promise.all([client.engines(), client.settings()]);
    return mapInference(engines, settings);
  };

  const readDevices = async (client: ANetLocalClient) => {
    const [core, devices, settings] = await Promise.all([
      client.core(),
      client.devices(),
      client.settings(),
    ]);
    return mapDevices(devices, settings, mapCore(core, settings).features);
  };

  const readProviders = async (client: ANetLocalClient) =>
    mapProviderSettings(await client.providers());

  /**
   * 系统权限：0.3.0 的核心在 GET /api/core 或 GET /api/permissions 中报告；较早的核心只有本地网络
   * （配对窗口中的判断，取自 GET /api/status 的 pairing.localNetwork）。
   */
  async function readPermissions(
    client: ANetLocalClient,
    localNetworkState: string | null | undefined,
  ): Promise<ANetLocalPermission[]> {
    const core = await client.core();
    const fromCore = core ? mapPermissions(core.permissions) : null;
    if (fromCore) return fromCore;
    const reply = await client.permissions();
    const fromRoute = reply ? mapPermissions(reply) : null;
    return fromRoute ?? localNetworkPermission(localNetworkState);
  }

  /** 设备与配对的修改。创建配对码时返回新配对码；二维码不安全时撤销该配对码并报告拒绝。 */
  async function changeDevicesWith(
    client: ANetLocalClient,
    change: ANetLocalDeviceChange,
  ): Promise<{ result: ANetLocalOutcome; offer: ANetLocalPairOffer | null }> {
    const features = mapCore(await client.core(), null).features;
    switch (change.kind) {
      case "pairing-open":
        return {
          result: await asOutcome(() =>
            client.devicePost(CORE_ROUTES.pairingOpen, { seconds: change.seconds }),
          ),
          offer: null,
        };
      case "pairing-close":
        return {
          result: await asOutcome(() => client.devicePost(CORE_ROUTES.pairingClose, {})),
          offer: null,
        };
      case "pairing-answer":
        return {
          result: await asOutcome(() =>
            client.devicePost(CORE_ROUTES.pairingAnswer(change.session), {
              accept: change.accept,
            }),
          ),
          offer: null,
        };
      case "offer-create": {
        if (!features.pairOffers) return { result: UNSUPPORTED, offer: null };
        try {
          const created = await client.createPairOffer({
            kind: "phone",
            ...(change.name ? { name: change.name } : {}),
            ...(change.seconds === undefined ? {} : { seconds: change.seconds }),
          });
          const offer = mapCreatedOffer(created);
          if (offer) return { result: APPLIED, offer };
          // 二维码不是纯图形的 SVG：不显示，撤销这个配对码，免得留下无法使用的有效配对码。
          logger.warn(undefined, "Local core returned a pairing QR code that is not a plain SVG");
          await client
            .devicePost(CORE_ROUTES.pairOfferWithdraw(created.offer.id), {})
            .catch(() => undefined);
          return {
            result: {
              outcome: "refused",
              refusal: { code: "unsafe_qr", detail: null, retryAfter: null },
            },
            offer: null,
          };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          return { result: { outcome: "refused", refusal: refusalOf(error) }, offer: null };
        }
      }
      case "offer-withdraw":
        if (!features.pairOffers) return { result: UNSUPPORTED, offer: null };
        return {
          result: await asOutcome(() =>
            client.devicePost(CORE_ROUTES.pairOfferWithdraw(change.id), {}),
          ),
          offer: null,
        };
      case "rename":
        return {
          result: await asOutcome(() =>
            client.devicePost(CORE_ROUTES.deviceAction(change.id, "rename", features.devices), {
              name: change.name,
            }),
          ),
          offer: null,
        };
      case "revoke":
        return {
          result: await asOutcome(() =>
            client.devicePost(CORE_ROUTES.deviceAction(change.id, "revoke", features.devices), {}),
          ),
          offer: null,
        };
      case "wake-cards":
        return {
          result: await asOutcome(() =>
            client.updateSettings({ "inbox.wakeCards": change.enabled }),
          ),
          offer: null,
        };
    }
  }

  /** 读取一张卡片的设置；设备不存在（404）时为 null。 */
  async function readCard(client: ANetLocalClient, id: string) {
    try {
      return mapCardState(await client.cardState(id), id);
    } catch (error) {
      if (error instanceof ANetLocalApiError && error.httpStatus === 404) return null;
      throw error;
    }
  }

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
    getProviders: () => withCore(async (client) => ({ providers: await readProviders(client) })),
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
    getEngines: () =>
      withCore(async (client) => ({ engines: mapEngines(await client.engineExtras()) })),
    getDevices: () => withCore(async (client) => ({ devices: await readDevices(client) })),
    getCardSettings: async (request) => {
      const id = checkDeviceId(request?.id);
      return withCore(async (client) => ({ card: await readCard(client, id) }));
    },
    getStorage: () => withCore(async (client) => ({ storage: mapStorage(await client.storage()) })),
    getDiagnostics: () =>
      withCore(async (client) => {
        const [status, node, settings] = await Promise.all([
          client.status(),
          client.nodeDetails(),
          client.settings(),
        ]);
        const permissions = await readPermissions(client, status.pairing?.localNetwork?.state);
        return { diagnostics: mapDiagnostics(status, node, settings, permissions) };
      }),
    getUsage: async (request) => {
      const hours = checkUsageHours(request?.hours);
      return withCore(async (client) => ({
        usage: mapUsageReport(await client.usage(hours), hours),
      }));
    },
    waitForChanges: async (request) => {
      const since = checkChangesSince(request?.since);
      return withCore(async (client) => {
        const reply = await client.changes(since, ANET_LOCAL_CHANGES_WAIT_SECONDS);
        return {
          changes: reply
            ? {
                seq: reply.seq,
                changed: reply.changed === true,
                attention: mapAttention(reply.attention),
              }
            : null,
        };
      });
    },
    changeDevices: async (change) => {
      const checked = checkDeviceChange(change);
      return withCore(async (client) => {
        const { result, offer } = await changeDevicesWith(client, checked);
        return { result, offer, devices: await readDevices(client) };
      });
    },
    changeCardSettings: async (change) => {
      const checked = checkCardSettingsChange(change);
      return withCore(async (client) => {
        try {
          const card = mapCardState(
            await client.updateCardState(checked.id, wireCardStateBody(checked)),
            checked.id,
          );
          return { result: APPLIED, card };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          return {
            result: { outcome: "refused", refusal: refusalOf(error) },
            card: await readCard(client, checked.id),
          };
        }
      });
    },
    changeProvider: async (change) => {
      // 密钥只在这里经过：校验后发往核心，不记录、不保存；应答与错误中都没有它。
      const checked = checkProviderChange(change);
      const { provider, ...fields } = checked;
      return withCore(async (client) => {
        try {
          const providers = mapProviderSettings(
            await client.updateProvider(provider, wireProviderBody(fields)),
          );
          return { result: APPLIED, providers };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          return {
            result: { outcome: "refused", refusal: refusalOf(error) },
            providers: await readProviders(client),
          };
        }
      });
    },
    testProvider: async (request) => {
      const provider = checkProviderId(request);
      return withCore(async (client) => {
        try {
          const reply = await client.testProvider(provider);
          return {
            result: {
              outcome: "done" as const,
              reply: reply.reply ?? "",
              ms: Math.max(0, Math.trunc(reply.ms ?? 0)),
            },
          };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          return { result: { outcome: "refused" as const, refusal: refusalOf(error) } };
        }
      });
    },
    changeEngine: async (change) => {
      const checked = checkEngineChange(change);
      return withCore(async (client) => {
        const result = await asOutcome(() => client.engineAction(checked.engine, checked.action));
        return { result, engines: mapEngines(await client.engineExtras()) };
      });
    },
    changeStorage: async (change) => {
      const checked = checkStorageChange(change);
      return withCore(async (client) => {
        const path =
          checked.kind === "memory-add"
            ? CORE_ROUTES.memoryAdd
            : checked.kind === "memory-delete"
              ? CORE_ROUTES.memoryDelete(checked.id)
              : CORE_ROUTES.blobDelete(checked.cid);
        const body = checked.kind === "memory-add" ? { text: checked.text } : {};
        const result = await asOutcome(() => client.storagePost(path, body));
        return { result, storage: mapStorage(await client.storage()) };
      });
    },
    searchMemory: async (request) => {
      const query = checkSearchQuery(request);
      return withCore(async (client) => {
        try {
          return {
            result: {
              outcome: "done" as const,
              items: mapMemoryMatches(await client.recall(query)),
            },
          };
        } catch (error) {
          if (!(error instanceof ANetLocalApiError)) throw error;
          return { result: { outcome: "refused" as const, refusal: refusalOf(error) } };
        }
      });
    },
    changeNode: async (request) => {
      const action = checkNodeAction(request);
      return withCore(async (client) => {
        const result = await asOutcome(() => client.nodeAction(action));
        return { result, node: mapNode(await client.node()) };
      });
    },
  };
}
