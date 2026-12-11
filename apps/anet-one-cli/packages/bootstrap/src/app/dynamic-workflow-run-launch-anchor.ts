// ============================================================
// dwf run 的建 run 元数据
// ============================================================
// journal 事件 `run-launched`（只在建 run 那一世记一次）捎着几件同规的宿主元数据：脚本声明的
// 阶段表（`phaseNames`）、本 run 子代理的选型（`subagentModel`）与权限模式
// （`subagentPermissionMode`，docs/dynamic-workflow/launch.md「Permissions inside a run」）、
// 脚本点名的模型绑定表（`modelBindings`）、脚本来自哪个文件（`scriptPath`，
// docs/dynamic-workflow/launch.md「Script files」）。它们都只在建 run 那一世写一次、
// 引擎一概不读、都零 SQL——`dwf_run` 上没有对应的列。

import type { JournalStorePort, RunEvent } from "@anet-one/dynamic-workflow";
import {
  parseWorkflowSubagentPermissionMode,
  type WorkflowSubagentPermissionMode,
} from "./workflow-actor-permission.js";

/**
 * 交给引擎记进 `run-launched` 的全部内容：脚本声明的阶段表 + 本 run 子代理的选型（`subagentModel`，规范 picker 串
 * `providerId/modelId[$reasoningLevel]`）等。修订续跑用新脚本的阶段表，也绝不沿用前驱的模型
 * （「省略即沿用前驱」是工具面的三态，由 AmendWorkflow 的 resolveInput 归一）。
 */
export interface RunLaunch {
  phaseNames?: string[];
  subagentModel?: string;
  /**
   * 脚本点名的模型 → 规范串（docs/dynamic-workflow/launch.md「Models the script names」）。修订的
   * 绑定表由 AmendWorkflow 的 resolveInput 归一（同名沿用前驱），端口不继承。
   */
  modelBindings?: Record<string, string>;
  /**
   * 本 run 脚本文件的绝对路径。修订记的是**这一次修订**的脚本来自哪个文件，绝不沿用前驱的。
   */
  scriptPath?: string;
  /**
   * 本 run 子代理的权限模式（docs/dynamic-workflow/launch.md「Permissions inside a run」）：
   * 发起会话的权限模式（plan 不带入）。修订是新 run，取修订那一刻会话的模式，绝不沿用前驱的。
   */
  subagentPermissionMode?: WorkflowSubagentPermissionMode;
  /** 与 `phaseNames` 按位置对齐的「同时在跑」表（下标指向同一张表）；同样只在建 run 那一世落 journal。 */
  phaseAlongside?: number[][];
}

/**
 * 本 run 的首条 `run-launched`（只在建 run 那一世落 journal）。类型过滤与 `limit: 1` 都下推
 * 存储层（docs/execution-engine.md「Reading the journal」）：一条查询、一行，不必像原先那样读
 * journal 的头 8 条再在内存里找。
 */
function firstRunLaunched(
  journal: JournalStorePort,
  runId: string,
): Extract<RunEvent, { type: "run-launched" }> | undefined {
  const [stored] = journal.listEvents(runId, {
    types: ["run-launched"],
    reportItems: { limit: 0 },
    limit: 1,
  });
  return stored?.event.type === "run-launched" ? stored.event : undefined;
}

/**
 * 从 journal 读回本 run 子代理的选型：同一条 `run-launched` 上的 `subagentModel`。resume、两条读面与冷回放都据此还原同一个规范串——
 * 零 SQL，`dwf_run` 上没有这一列。缺席即子代理跑在会话模型上（绝大多数 run，升级前发起的
 * run 亦然）。修订续跑绝不继承前驱的模型——那是工具面的三态（省略 = 沿用前驱、
 * null = 回到会话模型、串 = 设定），归一发生在 `AmendWorkflow` 的 resolveInput 里。
 */
export function readRunSubagentModel(journal: JournalStorePort, runId: string): string | undefined {
  return firstRunLaunched(journal, runId)?.subagentModel;
}

/**
 * 从 journal 读回本 run 脚本点名的模型：同一条 `run-launched` 上的 `modelBindings`
 * （docs/dynamic-workflow/launch.md「Models the script names」）。建子代理会话（含 resume）、两条读面与
 * 冷回放都据此把 persona 里的模型名映射到规范串——名字在 launch 时解析过一次，此后不再对着目录重解，
 * 所以一个 resume 的 run 跑的仍是用户批准时的那几个模型。缺席即脚本没点名任何模型。
 */
export function readRunModelBindings(
  journal: JournalStorePort,
  runId: string,
): Record<string, string> | undefined {
  return firstRunLaunched(journal, runId)?.modelBindings;
}

/**
 * 从 journal 读回本 run 子代理的权限模式：同一条 `run-launched` 上的 `subagentPermissionMode`
 * （docs/dynamic-workflow/launch.md「Permissions inside a run」）。resume 据此让子代理继续跑在
 * 建 run 时的模式上，与会话此刻的模式无关。缺席或未知值即 YOLO（本特性之前发起的 run 亦然）。
 */
export function readRunSubagentPermissionMode(
  journal: JournalStorePort,
  runId: string,
): WorkflowSubagentPermissionMode | undefined {
  const launched = firstRunLaunched(journal, runId);
  return launched === undefined
    ? undefined
    : parseWorkflowSubagentPermissionMode(launched.subagentPermissionMode);
}

/**
 * 从 journal 读回本 run 的脚本文件：同一条 `run-launched` 上的 `scriptPath`
 * （docs/dynamic-workflow/launch.md「Script files」的 Provenance）。两条读面的冷路径据此
 * 还原同一个绝对路径——零 SQL，`dwf_run` 上没有这一列。缺席即这个 run 没有可编辑的脚本文件
 * （草稿写不下去的项目、本特性之前发起的 run）。修订续跑绝不沿用前驱的脚本路径：它指向的是
 * 旧脚本，沿用它就是让模型下次去编辑一个已经不在跑的文件。
 */
export function readRunScriptPath(journal: JournalStorePort, runId: string): string | undefined {
  // 补全可以给一个没有草稿的 run 铸一份（docs/dynamic-workflow/launch.md「The draft after a fill」），
  // 路径随那条 `hole-filled` 落 journal；最后一条在场的胜过建 run 那一世的记录。一次有类型过滤
  // 的窄读：绝大多数 run 一条 hole-filled 都没有。
  let minted: string | undefined;
  for (const { event } of journal.listEvents(runId, {
    types: ["hole-filled"],
    reportItems: { limit: 0 },
  })) {
    if (event.type === "hole-filled" && event.scriptPath !== undefined) minted = event.scriptPath;
  }
  return minted ?? firstRunLaunched(journal, runId)?.scriptPath;
}
