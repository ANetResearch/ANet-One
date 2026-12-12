// ============================================================
// 主会话 prompt 快照（docs/design/v2/loop/prompt-snapshot.md）
// ============================================================
// 记录主会话发出的 system，之后的请求按记录发送，冷恢复和升级后 system 字节不变。
// 工具不记录：MCP 工具在会话中途会变，每次请求按当前注册表发送。
// 存在 session_entry（每个会话一行，覆盖写）；runtime.promptSnapshot 是内存副本，
// undefined 表示还没有快照，null 表示 compaction 已清掉。

import { SESSION_ENTRY_PROMPT_SNAPSHOT, type ModelInputMessage } from "@anet-one/contracts";
import { promptOverrideTexts, promptOverridesDigest } from "@anet-one/shared/prompt-registry";
import {
  countContextPrefixMessages,
  type RuntimeMessageEntry,
} from "../../agent/message-history.js";
import { traceContextToLogContext, type Model, type TraceContext } from "../deps.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { querySourceForTask } from "../methods/turn-model-step-usage.js";

type ModelIdentity = Pick<Model, "providerId" | "modelId">;

export interface PromptSnapshot {
  model: { providerId: string; modelId: string };
  system: ModelInputMessage[];
  /**
   * Developer > Prompts（docs/anet/developer-mode.rst）：记录快照时生效的提示词覆盖摘要；没有覆盖时缺省。
   * 快照的键是「模型 + 覆盖摘要」：覆盖集合变化后快照不再适用，下一次请求按当前覆盖重建 system 并重新记录。
   * 旧版本记录的快照没有该字段，等同于没有覆盖，未编辑过提示词的用户不受影响。
   */
  promptOverrides?: string;
}

/**
 * 已从 system 中删除的条款，每条取原文中能唯一识别它的一句。旧版本记录的快照若含其中任一条，
 * 恢复时按没有快照处理：下一次请求按当前代码组装 system 并重新记录，此后的恢复使用新快照。
 */
const RETIRED_SYSTEM_CLAUSES: readonly string[] = [
  "IMPORTANT: Assist with authorized security testing, defensive security, CTF challenges, and educational contexts.",
  "When you use a pronoun for someone \u2014 the user or anyone else you mention \u2014 and their pronouns haven't been stated, use they/them.",
];

/** 只有带 session store 的主会话使用快照；子 agent 与工作流 actor 不用。 */
export function usesPromptSnapshot(runtime: AgentRuntimeInternal): boolean {
  return (
    Boolean(runtime.sessionStore) && querySourceForTask(runtime.config.taskType) === "main_turn"
  );
}

/** 请求模型与快照模型相同（只比较 provider 与 model id）时返回快照。 */
export function promptSnapshotFor(
  runtime: AgentRuntimeInternal,
  model: ModelIdentity | undefined,
): PromptSnapshot | undefined {
  const snapshot = runtime.promptSnapshot;
  if (!snapshot || !model || !usesPromptSnapshot(runtime)) return undefined;
  if ((snapshot.promptOverrides ?? "") !== promptOverridesDigest()) return undefined;
  return snapshot.model.providerId === model.providerId && snapshot.model.modelId === model.modelId
    ? snapshot
    : undefined;
}

/** 恢复会话时读取快照；读取失败或数据无效都按没有快照处理，不阻断恢复。 */
export async function loadPromptSnapshot(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<void> {
  runtime.promptSnapshot = undefined;
  if (!usesPromptSnapshot(runtime)) return;
  try {
    const entries = await runtime.sessionStore?.sessionEntries?.({
      sessionID: runtime.sessionId,
      type: SESSION_ENTRY_PROMPT_SNAPSHOT,
    });
    const snapshot = parsePromptSnapshot(entries?.at(-1)?.data);
    if (snapshot && containsRetiredClause(snapshot)) {
      runtime.logger?.info("Prompt snapshot contains a retired clause; rebuilding the system", {
        ...traceContextToLogContext(traceContext),
        event: "prompt_snapshot.retired_clause",
      });
      return;
    }
    runtime.promptSnapshot = snapshot;
  } catch (error) {
    runtime.logger?.warn("Prompt snapshot read failed", {
      ...traceContextToLogContext(traceContext),
      error: error instanceof Error ? error.message : String(error),
      event: "prompt_snapshot.read_failed",
    });
  }
}

/**
 * 主循环请求准备之后调用：没有可用快照、且请求用的是会话模型（不是固定执行模型）时，
 * 按本次请求的前缀记录 system。
 */
export async function recordPromptSnapshot(
  runtime: AgentRuntimeInternal,
  input: {
    model: ModelIdentity;
    modelSelectionScope?: "execution";
    entries: readonly RuntimeMessageEntry[];
    traceContext: TraceContext;
  },
): Promise<void> {
  if (!usesPromptSnapshot(runtime) || promptSnapshotFor(runtime, input.model)) return;
  if (input.modelSelectionScope === "execution" || !isSessionModel(runtime, input.model)) return;
  const overrides = promptOverridesDigest();
  const snapshot: PromptSnapshot = {
    model: { providerId: input.model.providerId, modelId: input.model.modelId },
    system: leadingSystemMessages(input.entries),
    ...(overrides ? { promptOverrides: overrides } : {}),
  };
  runtime.promptSnapshot = snapshot;
  await savePromptSnapshotEntry(runtime, snapshot, input.traceContext);
}

/** compaction 成功后清掉快照；返回之前是否有快照（有则调用方要重建前缀）。 */
export async function clearPromptSnapshot(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<boolean> {
  if (!usesPromptSnapshot(runtime)) return false;
  const hadSnapshot = Boolean(runtime.promptSnapshot);
  runtime.promptSnapshot = null;
  // 修复原因：原来内存里没有快照就不写清除标记。冷恢复读快照失败时内存为空，库里却还是
  // 压缩前那一行；压缩后没再记录就退出，下次冷恢复会把压缩前的 system 用到压缩后的窗口。
  // 库里的行是否清掉不能由内存副本决定，主会话每次压缩成功都写。
  await savePromptSnapshotEntry(runtime, { cleared: true }, traceContext);
  return hadSnapshot;
}

/** fork 时复制到 child 会话的 entry；没有快照时不复制。 */
export function buildForkedPromptSnapshotEntry(
  runtime: AgentRuntimeInternal,
  childSessionId: AgentRuntimeInternal["sessionId"],
) {
  const snapshot = runtime.promptSnapshot;
  if (!snapshot || !usesPromptSnapshot(runtime)) return undefined;
  return promptSnapshotEntry(childSessionId, structuredClone(snapshot));
}

/**
 * legacy fork 建 child 后复制父会话当前的快照；没有快照时不写。
 * 写入失败只记 warning、不中断 fork，与主会话的快照写入相同：child 少一份快照无害，第一个请求会
 * 自己记录；中断则会留下一个没有消息的 child。
 */
export async function copyPromptSnapshotToFork(
  runtime: AgentRuntimeInternal,
  childSessionId: AgentRuntimeInternal["sessionId"],
  traceContext: TraceContext,
): Promise<void> {
  const entry = buildForkedPromptSnapshotEntry(runtime, childSessionId);
  if (entry) await saveEntry(runtime, entry, traceContext);
}

function containsRetiredClause(snapshot: PromptSnapshot): boolean {
  // 用户在提示词覆盖里自己写回的条款不算退役条款：否则每次冷恢复都丢弃快照、按同样的文字重建。
  const overrideTexts = promptOverrideTexts();
  const retired = RETIRED_SYSTEM_CLAUSES.filter(
    (clause) => !overrideTexts.some((text) => text.includes(clause)),
  );
  if (retired.length === 0) return false;
  return snapshot.system.some((message) => {
    const text =
      typeof message.content === "string"
        ? message.content
        : message.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    return retired.some((clause) => text.includes(clause));
  });
}

function isSessionModel(runtime: AgentRuntimeInternal, model: ModelIdentity): boolean {
  const selection = runtime.getSessionModelSelection();
  return selection?.providerId === model.providerId && selection.modelId === model.modelId;
}

function leadingSystemMessages(entries: readonly RuntimeMessageEntry[]): ModelInputMessage[] {
  return entries.slice(0, countContextPrefixMessages(entries)).flatMap((entry) =>
    entry.kind !== "attachment" && entry.message.role === "system"
      ? [
          {
            role: "system" as const,
            content: structuredClone(entry.message.content),
            ...(entry.message.cacheControl
              ? { cacheControl: { ...entry.message.cacheControl } }
              : {}),
          },
        ]
      : [],
  );
}

async function savePromptSnapshotEntry(
  runtime: AgentRuntimeInternal,
  data: PromptSnapshot | { cleared: true },
  traceContext: TraceContext,
): Promise<void> {
  await saveEntry(runtime, promptSnapshotEntry(runtime.sessionId, data), traceContext);
}

/** 快照行写入失败只记 warning，不中断调用方。 */
async function saveEntry(
  runtime: AgentRuntimeInternal,
  entry: ReturnType<typeof promptSnapshotEntry>,
  traceContext: TraceContext,
): Promise<void> {
  try {
    await runtime.sessionStore?.saveSessionEntry?.(entry);
  } catch (error) {
    runtime.logger?.warn("Prompt snapshot write failed", {
      ...traceContextToLogContext(traceContext),
      error: error instanceof Error ? error.message : String(error),
      event: "prompt_snapshot.write_failed",
    });
  }
}

function promptSnapshotEntry(
  sessionId: AgentRuntimeInternal["sessionId"],
  data: PromptSnapshot | { cleared: true },
) {
  const timestamp = Date.now();
  return {
    id: `${sessionId}:runtime-prompt-snapshot`,
    sessionID: sessionId,
    type: SESSION_ENTRY_PROMPT_SNAPSHOT,
    touchSession: false,
    time: { created: timestamp, updated: timestamp },
    data,
  };
}

export function parsePromptSnapshot(data: unknown): PromptSnapshot | null | undefined {
  if (!isRecord(data)) return undefined;
  if (data.cleared === true) return null;
  const { model, system } = data;
  if (
    !isRecord(model) ||
    typeof model.providerId !== "string" ||
    typeof model.modelId !== "string" ||
    !Array.isArray(system)
  )
    return undefined;
  const systemValid = system.every(
    (message) =>
      isRecord(message) &&
      message.role === "system" &&
      (typeof message.content === "string" || Array.isArray(message.content)) &&
      (message.cacheControl === undefined || isRecord(message.cacheControl)),
  );
  if (!systemValid) return undefined;
  const { promptOverrides } = data;
  return {
    model: { providerId: model.providerId, modelId: model.modelId },
    system: system as ModelInputMessage[],
    ...(typeof promptOverrides === "string" && promptOverrides ? { promptOverrides } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
