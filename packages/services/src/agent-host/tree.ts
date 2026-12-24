import {
  AGENT_HOST_LOOP_MAX_AGENTS,
  agentHostSessionKey,
  type AgentHostSessionRef,
} from "./contract.js";
import type { AgentHostStore } from "./store.js";

/* 任务树：CreateSession 建立的父子关系（bound_to_parent 的订阅）。工作上限按根任务计算。 */

type TreeStore = Pick<AgentHostStore, "parentOf" | "subscriptionsOfSubscriber">;
const MAX_TREE_DEPTH = 50;

export function rootOf(store: TreeStore, session: AgentHostSessionRef): AgentHostSessionRef {
  let current = session;
  const seen = new Set<string>([agentHostSessionKey(session)]);
  for (let depth = 0; depth < MAX_TREE_DEPTH; depth += 1) {
    const parent = store.parentOf(current);
    if (!parent || seen.has(agentHostSessionKey(parent))) break;
    seen.add(agentHostSessionKey(parent));
    current = parent;
  }
  return current;
}
export function isAncestor(
  store: TreeStore,
  candidate: AgentHostSessionRef,
  of: AgentHostSessionRef,
): boolean {
  const wanted = agentHostSessionKey(candidate);
  let current = of;
  const seen = new Set<string>();
  for (let depth = 0; depth < MAX_TREE_DEPTH; depth += 1) {
    const parent = store.parentOf(current);
    if (!parent) return false;
    const key = agentHostSessionKey(parent);
    if (key === wanted) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    current = parent;
  }
  return false;
}
export function descendants(store: TreeStore, root: AgentHostSessionRef): AgentHostSessionRef[] {
  const result: AgentHostSessionRef[] = [];
  const seen = new Set<string>([agentHostSessionKey(root)]);
  const pending = [root];
  while (pending.length > 0 && result.length < AGENT_HOST_LOOP_MAX_AGENTS) {
    const next = pending.shift()!;
    for (const row of store.subscriptionsOfSubscriber(next)) {
      if (!row.boundToParent) continue;
      const key = agentHostSessionKey(row.target);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(row.target);
      pending.push(row.target);
    }
  }
  return result;
}
