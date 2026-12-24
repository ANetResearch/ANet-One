import type { Emitter } from "@anet-one/rpc";
import {
  MAX_WORKING_AGENTS_PER_COMPUTER,
  MAX_WORKING_SUBTASKS_PER_TASK,
  agentHostSessionKey,
  type AgentHostChange,
  type AgentHostComputer,
  type AgentHostSessionRef,
  type IAgentHostService,
} from "./contract.js";
import type { AgentHostStore } from "./store.js";
import { rootOf } from "./tree.js";

/* 窗口经 RPC 读取的只读服务（IAgentHostService）：任务的协作状态、这台电脑的工作量与电脑列表。 */

export function createAgentHostReadService(deps: {
  readonly store: AgentHostStore;
  readonly changed: Emitter<AgentHostChange>;
  working(session: AgentHostSessionRef): boolean;
  workingAgents(): number;
  /** 排队的创建（各自所在任务的根）。 */
  queuedCreations(): readonly { readonly rootKey: string | undefined }[];
  listComputers(): Promise<AgentHostComputer[]>;
}): IAgentHostService {
  const { store } = deps;
  return {
    async getTaskActivity(session) {
      // 子任务包括交给其他电脑的（引用带 computer；未结束时算作工作中）。
      const children = store
        .subscriptionsOfSubscriber(session)
        .filter((row) => row.boundToParent)
        .map((row) => ({
          session: row.target,
          working: deps.working(row.target),
          notify: row.events.length > 0,
        }));
      const pending = store.pendingMessages(session);
      const rootKey = agentHostSessionKey(rootOf(store, session));
      return {
        session,
        subtasks: children,
        workingSubtasks: children.filter((child) => child.working).length,
        mailbox: {
          queued: pending.filter((row) => row.state !== "held").length,
          held: pending.filter((row) => row.state === "held").length,
        },
        queuedCreations: deps.queuedCreations().filter((entry) => entry.rootKey === rootKey).length,
      };
    },
    async getComputerLoad() {
      return {
        workingAgents: deps.workingAgents(),
        maxWorkingAgents: MAX_WORKING_AGENTS_PER_COMPUTER,
        maxWorkingSubtasksPerTask: MAX_WORKING_SUBTASKS_PER_TASK,
        queuedCreations: deps.queuedCreations().length,
      };
    },
    listComputers: () => deps.listComputers(),
    onDidChange: deps.changed.event,
  };
}
