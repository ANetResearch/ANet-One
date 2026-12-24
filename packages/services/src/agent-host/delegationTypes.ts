import type { AgentHostSessionRef } from "./contract.js";
import type { DelegationState } from "./store.js";

/* 委托（delegations.ts）的公共类型：Inbox 端口、请求与结果。协调器的类型（coordinatorTypes.ts）引用它们。 */

/** Inbox 的子任务（anet-inbox 的 ANetInboxDelegation 的结构子集）。 */
export interface AgentHostRemoteDelegation {
  readonly id: string;
  readonly title: string;
  readonly state: Exclude<DelegationState, "pending">;
  readonly reason: string | null;
  readonly remoteTask: string | null;
  readonly step: string | null;
  readonly result: string | null;
}

/** Inbox 的委托端口（结构化，不依赖 anet-inbox 模块）；Host 装配注入。 */
export interface AgentHostInboxDelegations {
  /** 发出子任务；Inbox 不在时抛出。同一个 id 重复发出时 Inbox 回答已有的子任务，不再发送。 */
  delegate(request: {
    readonly id: string;
    readonly computer: string;
    readonly title: string;
    readonly brief: string;
    readonly notify: boolean;
    readonly session: AgentHostSessionRef;
  }): Promise<
    | { readonly outcome: "sent"; readonly delegation: AgentHostRemoteDelegation }
    | { readonly outcome: "refused"; readonly reason: string; readonly detail: string | null }
  >;
  /**
   * 一个子任务的当前状态。unknown：Inbox 回答了但不知道这个子任务（重装、降级或重置后，或从未记下）；
   * null：读不到（Inbox 暂时不在）。
   */
  delegation(id: string): Promise<AgentHostRemoteDelegation | "unknown" | null>;
  /** 这台电脑发出的子任务变化；Inbox 服务尚未就绪时返回 undefined（稍后重试）。 */
  onDidChange(
    listener: (delegation: AgentHostRemoteDelegation) => void,
  ): { dispose(): void } | undefined;
  /** 会话的工作从哪里来；computer 表示它运行着另一台电脑委托来的工作。 */
  originOf(session: AgentHostSessionRef): Promise<"device" | "computer" | null>;
}

export type AgentHostDelegationOutcome =
  | { readonly kind: "delegated"; readonly id: string; readonly computer: string; feedback: string }
  | { readonly kind: "queued"; readonly feedback: string }
  | { readonly kind: "refused"; readonly reason: string; readonly feedback: string }
  | { readonly kind: "unavailable"; readonly reason: string };

export interface AgentHostDelegationRequest {
  readonly creator: AgentHostSessionRef;
  readonly computer: { readonly aid: string; readonly name: string };
  /** 子任务的 id（同一请求的重试相同；1–23 个 [A-Za-z0-9._:-]）。 */
  readonly id: string;
  readonly title: string;
  readonly brief: string;
  readonly notify: boolean;
  /** 排队的子任务发出前复验创建者仍需要它（未归档、未删除）。 */
  stillWanted?(): Promise<boolean>;
}
