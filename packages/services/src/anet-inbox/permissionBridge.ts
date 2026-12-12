import { stat } from "node:fs/promises";
import { Emitter, type Event } from "@anet-one/rpc";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import type { ANetInboxPermissionAnswer } from "./contract.js";
import {
  ANetInboxApiError,
  ANetInboxTransportError,
  createANetInboxClient,
  type ANetInboxClient,
} from "./inboxClient.js";
import { resolveANetInboxSocket, type ANetInboxSocketLocation } from "./inboxPaths.js";
import { permissionAskOf, type ANetOneRuntimeRiskLevel } from "./permissionAsk.js";

/**
 * 权限桥（specs/anet-inbox-link.md「Permission bridge」）：ANet One 自己的 Agent 运行时请求
 * 权限时，本机弹窗照常出现，同时经 ANet Inbox 把请求发给本人的设备，先到的回答生效。
 *
 * - 设备先回答：以本地弹窗的「允许一次」或「拒绝」回答本机请求，弹窗关闭，发出 onDidAnswer。
 * - 本地先回答（或运行时不再等待）：撤回 Inbox 中的请求。
 * - Inbox 不存在、缓慢或失败：只记一条 debug 日志，本机请求不受任何影响。
 * - 请求到期跟随 Inbox：到期的请求不改变本地弹窗。
 *
 * 本模块不保存任何数据：进行中的请求只在内存里，Host 退出时尽力撤回。
 */

/** 运行时的权限请求（interaction/requestPermission 的参数中本桥使用的部分）。 */
export interface ANetInboxPermissionRequest {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly remoteSessionId?: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly toolName: string;
  readonly input: unknown;
  readonly riskLevel: ANetOneRuntimeRiskLevel;
  /** 本地弹窗提供的选项（optionId 与 kind）。 */
  readonly options: readonly { readonly optionId: string; readonly kind: string }[];
}

/** 本机请求的身份：工作区、会话与业务 requestId（≡ v4 interactionId）。 */
export interface ANetInboxPermissionTarget {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly remoteSessionId?: string;
  readonly sessionId: string;
  readonly requestId: string;
}

export interface ANetInboxPermissionBridgeOptions {
  /** 设置「经 ANet Inbox 把权限请求发给我的设备」；每个新请求读取一次。 */
  isEnabled(): Promise<boolean>;
  /**
   * 以本地弹窗的某个选项回答本机请求（v4 resolveInteraction）。返回 true 表示运行时接受了命令。
   */
  answerLocally(target: ANetInboxPermissionTarget, optionId: string): Promise<boolean>;
  /**
   * 任务路由：本机会话在 Inbox 中的任务（合同 1.1）。请求带上 task_id，设备据此把它归入任务；
   * 返回 null（路由关闭、Inbox 不提供任务）时请求照旧不带任务。
   */
  taskIdFor?(target: ANetInboxPermissionTarget): Promise<string | null>;
  resolveSocket?: () => ANetInboxSocketLocation;
  createClient?: (socketPath: string) => ANetInboxClient;
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
  /** 每次长轮询等待的秒数（GET /v1/ask?wait=）。 */
  pollWaitSeconds?: number;
  /** 运行时超过该时长未重发请求即视为不再等待（运行时等待期间每 1–10 秒重发一次）。 */
  staleAfterMs?: number;
  /** 长轮询失败后的重试间隔，逐次取用，用尽后重复最后一个。 */
  retryDelaysMs?: readonly number[];
  now?: () => number;
}

export interface ANetInboxPermissionBridge {
  /** 运行时发来权限请求（首次与每次重发）。立即返回，不抛错。 */
  requested(request: ANetInboxPermissionRequest): void;
  /** 本机请求已不再等待：本地已回答，或运行时已退出。立即返回，不抛错。 */
  settled(target: ANetInboxPermissionTarget): void;
  /** 设备的回答已交给本机请求。 */
  readonly onDidAnswer: Event<ANetInboxPermissionAnswer>;
  /** 停止全部长轮询并尽力撤回仍在等待的请求。 */
  dispose(): void;
}

/** 不经设备的工具：它们的确认窗带有设备看不到的可调设置。 */
const EXCLUDED_TOOLS = new Set([
  "AskUserQuestion",
  "ExitPlanMode",
  "CreateWorkflow",
  "AmendWorkflow",
]);

const DEFAULT_POLL_WAIT_SECONDS = 25;
const DEFAULT_STALE_AFTER_MS = 30_000;
const DEFAULT_RETRY_DELAYS_MS = [1_000, 2_000, 5_000, 10_000];
const EXPIRY_GRACE_SECONDS = 60;

type Phase =
  | "creating"
  | "waiting"
  /** 设备已决定，正在回答本机请求。 */
  | "deciding"
  /**
   * 已结束或不经设备（设置关闭、没有 Inbox、选项不符、创建失败、已回答、到期、已撤回）。
   * 条目保留到运行时停止重发，重发因此不会再创建 Inbox 请求。
   */
  | "done";

interface Entry {
  readonly key: string;
  readonly target: ANetInboxPermissionTarget;
  readonly toolName: string;
  readonly allowOptionId: string;
  readonly denyOptionId: string;
  phase: Phase;
  askId: string | null;
  expires: number;
  lastSeen: number;
  localSettled: boolean;
  readonly abort: AbortController;
}

function keyOf(
  target: Pick<
    ANetInboxPermissionTarget,
    "workspacePath" | "workspaceIdentity" | "sessionId" | "requestId"
  >,
): string {
  const workspaceKey = target.workspaceIdentity?.trim() || target.workspacePath;
  return `${workspaceKey}\u0000${target.sessionId}\u0000${target.requestId}`;
}

async function defaultSocketExists(socketPath: string): Promise<boolean> {
  try {
    await stat(socketPath);
    return true;
  } catch {
    return false;
  }
}

function failureOf(error: unknown): string {
  if (error instanceof ANetInboxApiError) return `refused (${error.code})`;
  if (error instanceof ANetInboxTransportError) return `${error.reason} (${error.message})`;
  return error instanceof Error ? error.message : String(error);
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function createANetInboxPermissionBridge(
  options: ANetInboxPermissionBridgeOptions,
): ANetInboxPermissionBridge {
  const resolveSocket = options.resolveSocket ?? (() => resolveANetInboxSocket());
  const createClient =
    options.createClient ?? ((socketPath: string) => createANetInboxClient({ socketPath }));
  const socketExists = options.socketExists ?? defaultSocketExists;
  const logger = options.logger ?? createServiceLogger("anet-inbox-permission-bridge");
  const pollWaitSeconds = options.pollWaitSeconds ?? DEFAULT_POLL_WAIT_SECONDS;
  const staleAfterMs = options.staleAfterMs ?? DEFAULT_STALE_AFTER_MS;
  const retryDelaysMs = options.retryDelaysMs?.length
    ? options.retryDelaysMs
    : DEFAULT_RETRY_DELAYS_MS;
  const now = options.now ?? Date.now;
  const answered = new Emitter<ANetInboxPermissionAnswer>();
  const entries = new Map<string, Entry>();
  let sweepTimer: ReturnType<typeof setInterval> | undefined;
  let disposed = false;
  // 失败只在原因变化时记一条 debug 日志；成功后复位。
  let lastFailure: string | null = null;

  const noteFailure = (what: string, error: unknown) => {
    const failure = `${what}: ${failureOf(error)}`;
    if (failure !== lastFailure) {
      logger.debug(undefined, `ANet Inbox permission bridge: ${failure}`);
    }
    lastFailure = failure;
  };
  const noteSuccess = () => {
    lastFailure = null;
  };

  const ensureSweep = () => {
    if (sweepTimer || disposed) return;
    // 运行时等待期间会重发请求；超过 staleAfterMs 没有重发说明它已不再等待（轮次取消、进程退出）。
    sweepTimer = setInterval(
      () => {
        const cutoff = now() - staleAfterMs;
        for (const entry of [...entries.values()]) {
          if (entry.lastSeen >= cutoff) continue;
          settle(entry);
          if (entry.phase === "done") entries.delete(entry.key);
        }
        if (entries.size === 0 && sweepTimer) {
          clearInterval(sweepTimer);
          sweepTimer = undefined;
        }
      },
      Math.max(1_000, Math.floor(staleAfterMs / 3)),
    );
    sweepTimer.unref?.();
  };

  const cancelAsk = (client: ANetInboxClient, askId: string) => {
    void client.cancelAsk({ id: askId }).catch((error: unknown) => {
      // 已决定或已到期的请求由 Inbox 拒绝撤回，这是正常结局。
      if (error instanceof ANetInboxApiError) return;
      noteFailure("cancel", error);
    });
  };

  /** 本机请求不再等待：停止长轮询；请求仍在 Inbox 中等待时撤回。条目留作去重记录。 */
  const settle = (entry: Entry) => {
    entry.localSettled = true;
    // 设备的回答正在交给本机请求：本桥自己的命令也会触发 settled，不能因此撤回。
    if (entry.phase === "deciding" || entry.phase === "done") return;
    const waitingAskId = entry.phase === "waiting" ? entry.askId : null;
    // creating：创建完成后发现 localSettled，由创建流程撤回。
    entry.phase = "done";
    entry.abort.abort();
    if (waitingAskId) {
      const location = resolveSocket();
      if (location.supported) cancelAsk(createClient(location.socketPath), waitingAskId);
    }
  };

  /** 结束跟踪；条目留到运行时停止重发后由定时清理删除。 */
  const finish = (entry: Entry) => {
    entry.phase = "done";
    entry.abort.abort();
  };

  async function decide(entry: Entry, decision: "allowed" | "denied", device: string | null) {
    entry.phase = "deciding";
    const optionId = decision === "allowed" ? entry.allowOptionId : entry.denyOptionId;
    try {
      const accepted = await options.answerLocally(entry.target, optionId);
      if (!accepted) {
        noteFailure("local answer", new Error("the runtime did not accept the answer"));
        return;
      }
      answered.fire({
        workspacePath: entry.target.workspacePath,
        workspaceIdentity: entry.target.workspaceIdentity ?? null,
        sessionId: entry.target.sessionId,
        requestId: entry.target.requestId,
        toolName: entry.toolName,
        decision,
        device,
      });
    } catch (error) {
      noteFailure("local answer", error);
    } finally {
      finish(entry);
    }
  }

  async function follow(entry: Entry, client: ANetInboxClient): Promise<void> {
    const askId = entry.askId!;
    let failures = 0;
    while (!entry.abort.signal.aborted) {
      try {
        const result = await client.readAsk(
          { id: askId, waitSeconds: pollWaitSeconds },
          { signal: entry.abort.signal },
        );
        failures = 0;
        noteSuccess();
        if (entry.abort.signal.aborted) return;
        entry.expires = result.expires || entry.expires;
        switch (result.state) {
          case "waiting":
            // Inbox 定期把到期请求记为 expired；长时间仍报告等待时不再跟踪。
            if (entry.expires > 0 && now() / 1000 > entry.expires + EXPIRY_GRACE_SECONDS) {
              finish(entry);
              return;
            }
            continue;
          case "allowed":
          case "denied":
            await decide(entry, result.state, result.by?.trim() || null);
            return;
          default:
            // expired、cancelled、chosen（审批不会出现）：本地弹窗保持原样。
            finish(entry);
            return;
        }
      } catch (error) {
        if (entry.abort.signal.aborted) return;
        if (error instanceof ANetInboxApiError) {
          // unknown_request 等：Inbox 已没有这个请求。
          noteFailure("read", error);
          finish(entry);
          return;
        }
        noteFailure("read", error);
        // Inbox 暂时不可达（重启、超时）：请求仍在它的数据库里，到期前继续跟踪。
        if (entry.expires > 0 && now() / 1000 >= entry.expires) {
          finish(entry);
          return;
        }
        const wait = retryDelaysMs[Math.min(failures, retryDelaysMs.length - 1)]!;
        failures += 1;
        await delay(wait, entry.abort.signal);
      }
    }
  }

  async function offer(entry: Entry, request: ANetInboxPermissionRequest): Promise<void> {
    let enabled = false;
    try {
      enabled = await options.isEnabled();
    } catch (error) {
      noteFailure("settings", error);
    }
    if (!enabled || entry.localSettled || disposed) {
      entry.phase = "done";
      return;
    }
    const location = resolveSocket();
    // 不支持的系统与未安装的 Inbox 是正常状态，不记日志。
    if (!location.supported || !(await socketExists(location.socketPath))) {
      entry.phase = "done";
      return;
    }
    const client = createClient(location.socketPath);
    let taskId: string | null = null;
    if (options.taskIdFor) {
      try {
        taskId = await options.taskIdFor(entry.target);
      } catch (error) {
        noteFailure("task", error);
      }
      if (entry.localSettled || disposed) {
        entry.phase = "done";
        return;
      }
    }
    try {
      const created = await client.createAsk({
        ...permissionAskOf({
          toolName: request.toolName,
          input: request.input,
          riskLevel: request.riskLevel,
          workspacePath: request.workspacePath,
        }),
        ...(taskId ? { task_id: taskId } : {}),
      });
      noteSuccess();
      entry.askId = created.id;
      entry.expires = created.expires;
    } catch (error) {
      // no_surface（没有能回答的设备）、校验失败、连接失败：本地弹窗照常，不重试。
      noteFailure("create", error);
      entry.phase = "done";
      return;
    }
    if (entry.localSettled || disposed) {
      cancelAsk(client, entry.askId!);
      finish(entry);
      return;
    }
    entry.phase = "waiting";
    await follow(entry, client);
  }

  return {
    requested(request) {
      try {
        if (disposed) return;
        const key = keyOf(request);
        const existing = entries.get(key);
        if (existing) {
          existing.lastSeen = now();
          return;
        }
        const allow = request.options.find((option) => option.kind === "allow_once");
        const deny = request.options.find((option) => option.kind === "deny");
        const eligible = Boolean(allow && deny) && !EXCLUDED_TOOLS.has(request.toolName);
        const entry: Entry = {
          key,
          target: {
            workspacePath: request.workspacePath,
            ...(request.workspaceIdentity ? { workspaceIdentity: request.workspaceIdentity } : {}),
            ...(request.remoteSessionId ? { remoteSessionId: request.remoteSessionId } : {}),
            sessionId: request.sessionId,
            requestId: request.requestId,
          },
          toolName: request.toolName,
          allowOptionId: allow?.optionId ?? "",
          denyOptionId: deny?.optionId ?? "",
          phase: eligible ? "creating" : "done",
          askId: null,
          expires: 0,
          lastSeen: now(),
          localSettled: false,
          abort: new AbortController(),
        };
        entries.set(key, entry);
        ensureSweep();
        if (!eligible) return;
        void offer(entry, request).catch((error: unknown) => {
          noteFailure("offer", error);
          finish(entry);
        });
      } catch (error) {
        noteFailure("request", error);
      }
    },
    settled(target) {
      try {
        const entry = entries.get(keyOf(target));
        if (entry) settle(entry);
      } catch (error) {
        noteFailure("settle", error);
      }
    },
    onDidAnswer: answered.event,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (sweepTimer) clearInterval(sweepTimer);
      sweepTimer = undefined;
      for (const entry of [...entries.values()]) {
        entry.localSettled = true;
        entries.delete(entry.key);
        entry.abort.abort();
        if (entry.phase === "waiting" && entry.askId) {
          const location = resolveSocket();
          if (location.supported) cancelAsk(createClient(location.socketPath), entry.askId);
        }
      }
      answered.dispose();
    },
  };
}
