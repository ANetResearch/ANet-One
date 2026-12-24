import { createHash } from "node:crypto";
import {
  SessionControlError,
  type AppSessionRef,
  type AppTrustedContext,
  type CreateSessionResult,
} from "@anet-one/session-control/contracts";
import type { AppControlServiceDependencies } from "#src/app-control/contract.js";
import type { AppControlAgentHostPort } from "#src/app-control/agentHostPort.js";
import {
  OTHER_COMPUTER_UNAVAILABLE,
  creationStillWanted,
  hostRef,
  withBrief,
} from "#src/app-control/agentHostRules.js";

/*
 * CreateSession 的目标电脑（spec-base 5.4、6.6）。这台电脑照旧创建会话；本人的另一台电脑经协调器
 * 交给 Inbox（delegateTask）：没有本机会话，结果为 delegated（或超过任务上限时 queued），进展与结果
 * 以通知送达创建者。没有协调器、没有 Inbox 或 Inbox 早于 0.4 时说明「不可用」。
 */

/** contract.MaxBriefBytes：交给另一台电脑的正文（交接说明与提示词）至多 12 KiB。 */
export const REMOTE_BRIEF_MAX_BYTES = 12 * 1024;
const TITLE_MAX_CHARS = 120;

export const REMOTE_CREATION_FEEDBACK = {
  clientCaller:
    "Only an agent session can start work on another computer. Leave `computer` out to start the session on this computer.",
  tooLarge: `The prompt and brief together exceed ${REMOTE_BRIEF_MAX_BYTES / 1024} KiB, the limit for work on another computer. Shorten the brief.`,
} as const;

export type CreationComputer =
  | { readonly kind: "local" }
  | { readonly kind: "remote"; readonly aid: string; readonly name: string };

/**
 * 目标电脑的唯一入口；不可用时抛出 unavailable 并说明原因。同一请求的重试先找已知的子任务：Inbox 暂时
 * 不在时也回到同一个子任务，不建议在本机重做。
 */
export async function resolveCreationComputer(
  agentHost: AppControlAgentHostPort | undefined,
  computer: string | undefined,
  retry?: { readonly commandId: string; readonly context: AppTrustedContext },
): Promise<CreationComputer> {
  const known =
    computer && retry && retry.context.caller !== "client"
      ? agentHost?.knownDelegation?.(
          delegationIdOf(retry.commandId),
          hostRef(retry.context.rootSession),
        )
      : undefined;
  if (known && agentHost?.delegateCreation) return { kind: "remote", ...known };
  const resolved = agentHost
    ? await agentHost.resolveComputer(computer)
    : computer
      ? { kind: "unavailable" as const, reason: OTHER_COMPUTER_UNAVAILABLE }
      : { kind: "local" as const };
  if (resolved.kind === "unavailable")
    throw new SessionControlError("unavailable", resolved.reason);
  if (resolved.kind === "remote" && !agentHost?.delegateCreation)
    throw new SessionControlError("unavailable", OTHER_COMPUTER_UNAVAILABLE);
  return resolved;
}

/** 子任务的 id：由创建命令派生（1–23 个字符），同一请求的重试得到同一个 id，Inbox 只发送一次。 */
export function delegationIdOf(commandId: string): string {
  return `d${createHash("sha256").update(commandId).digest("hex").slice(0, 22)}`;
}

/** 子任务的标题：提示词的第一行，至多 120 个字符。 */
export function delegationTitleOf(prompt: string): string {
  const line =
    prompt
      .split(/\r?\n/u)
      .map((candidate) => candidate.trim())
      .find(Boolean) ?? "Subtask";
  const points = Array.from(line);
  return points.length <= TITLE_MAX_CHARS
    ? line
    : `${points.slice(0, TITLE_MAX_CHARS - 1).join("")}…`;
}

/**
 * 交给另一台电脑。项目与角色不发送：它们是那台电脑自己的键，这台电脑看不到；那台电脑在它的
 * 「ANet Tasks」文件夹中运行（决定 D8），不带这台电脑的项目与文件。模型看到的 computer 说明与回答都
 * 这样说；排队的子任务发出前只复验创建者，不复验本机项目。
 */
export async function createOnComputer(call: {
  readonly agentHost: AppControlAgentHostPort | undefined;
  readonly deps: Pick<AppControlServiceDependencies, "projects" | "sourceServerId">;
  readonly context: AppTrustedContext;
  readonly input: {
    readonly requestId: string;
    readonly prompt: string;
    readonly brief?: string;
    readonly notify?: boolean;
  };
  readonly computer: { readonly aid: string; readonly name: string };
  readonly commandId: string;
}): Promise<CreateSessionResult<AppSessionRef>> {
  const { agentHost, deps, context, computer } = call;
  if (!agentHost?.delegateCreation)
    throw new SessionControlError("unavailable", OTHER_COMPUTER_UNAVAILABLE);
  if (context.caller === "client")
    throw new SessionControlError("unavailable", REMOTE_CREATION_FEEDBACK.clientCaller);
  const creator = context.rootSession;
  const input = {
    requestId: call.input.requestId,
    prompt: call.input.prompt,
    brief: call.input.brief,
    notify: call.input.notify !== false,
    commandId: call.commandId,
  };
  const brief = withBrief(input.prompt, input.brief);
  const rejected = (reason: string, feedback: string): CreateSessionResult<AppSessionRef> => ({
    requestId: input.requestId,
    creation: "rejected",
    firstInput: "rejected",
    delivery: "none",
    reason,
    feedback,
  });
  if (Buffer.byteLength(brief, "utf8") > REMOTE_BRIEF_MAX_BYTES)
    return rejected("too_large", REMOTE_CREATION_FEEDBACK.tooLarge);
  const outcome = await agentHost.delegateCreation({
    creator: hostRef(creator),
    computer,
    id: delegationIdOf(input.commandId),
    title: delegationTitleOf(input.prompt),
    brief,
    notify: input.notify,
    // 排队的子任务发出前复验创建者（未归档、未删除）；本机项目与它无关。
    stillWanted: () => creationStillWanted(deps.projects, deps.sourceServerId, creator, undefined),
  });
  switch (outcome.kind) {
    case "unavailable":
      throw new SessionControlError("unavailable", outcome.reason);
    case "refused":
      return rejected(outcome.reason, outcome.feedback);
    case "queued":
      return {
        requestId: input.requestId,
        creation: "queued",
        firstInput: "unknown",
        delivery: "unknown",
        feedback: outcome.feedback,
      };
    case "delegated":
      return {
        requestId: input.requestId,
        creation: "delegated",
        firstInput: "unknown",
        delivery: "unknown",
        delegation: { id: outcome.id, computer: outcome.computer },
        feedback: outcome.feedback,
      };
  }
}
