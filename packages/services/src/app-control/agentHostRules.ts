import type { ConversationSnapshot } from "@anet-one/shared/anet-one-protocol-v4";
import type { AppControlServiceDependencies } from "#src/app-control/contract.js";
import {
  APP_CONTROL_CEILING_RANK,
  APP_CONTROL_DELIVERY_FEEDBACK,
  type AppControlCeiling,
} from "#src/app-control/agentHostPort.js";

/*
 * 会话控制与本机协调器之间的纯规则（spec-base 4.2 第 6 条、5.3、5.4）：权限上限、实际投递车道、
 * 发件人的一句话、交接说明与其他电脑。执行端口（execution.ts）只调用它们。
 */

/** 发件时发件人的权限上限（会话模式），之后不放宽（spec-base 4.2 第 6 条）。 */
export function ceilingOf(mode: string | undefined): AppControlCeiling {
  if (
    mode === "plan" ||
    mode === "build" ||
    mode === "edit" ||
    mode === "guarded" ||
    mode === "yolo"
  )
    return mode;
  if (mode === "bypass" || mode === "bypassPermissions") return "yolo";
  return "unknown";
}

/**
 * 一条会话之间的消息不能让收件人以比发件人更宽的权限工作：收件人更宽或任一方读不到时拒绝。
 * 接受后 CLI 在接纳时固定收件人当时的模式，之后不放宽。
 */
export function ceilingRefusal(
  sender: AppControlCeiling,
  recipient: AppControlCeiling,
): string | undefined {
  if (sender === "unknown" || recipient === "unknown")
    return APP_CONTROL_DELIVERY_FEEDBACK.ceilingUnknown;
  return APP_CONTROL_CEILING_RANK[recipient] > APP_CONTROL_CEILING_RANK[sender]
    ? APP_CONTROL_DELIVERY_FEEDBACK.ceilingNarrower(sender, recipient)
    : undefined;
}

/** 按实际的投递结果给发件人一句话。 */
export function deliveryFeedback(value: "start_now" | "queued" | "joined"): string {
  return value === "start_now"
    ? APP_CONTROL_DELIVERY_FEEDBACK.started
    : value === "joined"
      ? APP_CONTROL_DELIVERY_FEEDBACK.joined
      : APP_CONTROL_DELIVERY_FEEDBACK.after;
}

/**
 * 请求并入（guide）而 CLI 回报 queue 时，读收件人的快照判断实际车道：仍在队列里的看 admitted；
 * 已被当前回合读到的是 guided 行；其余（含快照读不到、退回普通队列）按排队报告，不夸大。
 */
export function joinedDeliveryOf(
  snapshot: ConversationSnapshot | undefined,
  commandId: string,
): "joined" | "queued" {
  if (!snapshot) return "queued";
  const item = snapshot.queue.items.find((candidate) => candidate.sourceCommandId === commandId);
  if (item) return item.delivery.admitted === "guide" ? "joined" : "queued";
  return snapshot.rows.window.some(
    (row) => row.kind === "userInput" && row.guided && row.sourceCommandId === commandId,
  )
    ? "joined"
    : "queued";
}

/** 交接说明放在首条提示词之前。 */
export function withBrief(prompt: string, brief: string | undefined): string {
  const handover = brief?.trim();
  return handover ? `<handover>\n${handover}\n</handover>\n\n${prompt}` : prompt;
}

/** 没有协调器的 Host（远端 Host、Web Server）上其他电脑不可用。 */
export const OTHER_COMPUTER_UNAVAILABLE =
  "Starting work on another computer is not available here: it needs ANet One's own Host with ANet Inbox 0.4 or later. Leave `computer` out to start the session on this computer.";

/** 协调器的会话引用（去掉 App 引用的其他字段）。 */
export function hostRef(session: {
  workspacePath: string;
  workspaceIdentity?: string;
  sessionId: string;
}) {
  return {
    workspacePath: session.workspacePath,
    ...(session.workspaceIdentity ? { workspaceIdentity: session.workspaceIdentity } : {}),
    sessionId: session.sessionId,
  };
}

/**
 * 排队的创建开始前复验：创建者仍是未归档、未删除的任务，项目仍在。创建授权是在调用时给出的；
 * 它所在的连接到这时已经结束，所以复验的是授权依据的事实，不是连接。
 */
export async function creationStillWanted(
  projects: Pick<AppControlServiceDependencies["projects"], "readTree" | "readProjects">,
  sourceServerId: string,
  creator: { sessionId: string } | undefined,
  /** 缺省时不复验项目（交给另一台电脑的子任务不在这台电脑的项目中运行）。 */
  projectId: string | undefined,
): Promise<boolean> {
  try {
    const [tree, list] = await Promise.all([projects.readTree(), projects.readProjects()]);
    if (
      projectId !== undefined &&
      !list.some((project) => project.id === projectId && !project.deleted)
    )
      return false;
    if (!creator) return true;
    const task = tree.tasks.find(
      (candidate) => candidate.taskId === creator.sessionId && candidate.hostId === sourceServerId,
    );
    return Boolean(task && !task.archived);
  } catch {
    return false;
  }
}
