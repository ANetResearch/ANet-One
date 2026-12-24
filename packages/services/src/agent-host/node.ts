// Host 侧实现入口，由 @anet-one/services/node 转出。
import { join } from "node:path";
import { getAppConfigDir } from "../paths.js";

export {
  createAgentHostCoordinator,
  type AgentHostAdmission,
  type AgentHostCoordinator,
  type AgentHostCoordinatorOptions,
  type AgentHostCreationAdmission,
  type AgentHostDelivery,
  type AgentHostDeliveryOutcome,
  type AgentHostMessageInput,
} from "./coordinator.js";
export { createAgentHostStore, type AgentHostStore } from "./store.js";
export {
  OTHER_COMPUTERS_NOT_AVAILABLE,
  listOwnerComputers,
  resolveTargetComputer,
  type AgentHostComputerResolution,
  type AgentHostInboxComputers,
} from "./computers.js";
export { formatSessionNotice } from "./notices.js";

/** 相对 {appConfigDir} 的协调器数据库。 */
export const AGENT_HOST_STORE_FILE = "agent-host/coordinator.sqlite";

/** {appConfigDir}/agent-host/coordinator.sqlite */
export function getAgentHostStorePath(): string {
  return join(getAppConfigDir(), ...AGENT_HOST_STORE_FILE.split("/"));
}
