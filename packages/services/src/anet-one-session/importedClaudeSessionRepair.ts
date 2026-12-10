import type { ANetOneSessionStateSnapshot } from "@anet-one/shared";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import { repairImportedClaudeSessionSnapshot } from "#src/session/claude-native/importedClaudeHistoryRepair.js";
import type { IANetOneAgentService } from "#src/anet-one-agent/anetOneAgent.js";
import type {
  ANetOneSessionReadParams,
  ANetOneSessionResumeParams,
} from "#src/anet-one-session/anetOneSession.js";

const logger = createServiceLogger("anet-one-session-service");

export async function repairEmptyImportedClaudeSessionSnapshot(params: {
  agentService: IANetOneAgentService;
  snapshot: ANetOneSessionStateSnapshot;
  target: ANetOneSessionResumeParams | ANetOneSessionReadParams;
}): Promise<ANetOneSessionStateSnapshot> {
  const repaired = await repairImportedClaudeSessionSnapshot({
    snapshot: params.snapshot,
    target: {
      workspacePath: params.target.workspacePath,
      workspaceIdentity: params.target.workspaceIdentity,
      taskId: params.target.sessionId,
      ...("mcpServers" in params.target && params.target.mcpServers
        ? { mcpServers: params.target.mcpServers }
        : {}),
    },
    createSession: (input) => params.agentService.createSession(input),
    onRepair: (history) => {
      logger.warn(
        undefined,
        `[anet-one-session-service] Claude 导入 session 历史异常，按 ${history.source} 回填 taskId=${params.target.sessionId}`,
      );
    },
  });
  return repaired ?? params.snapshot;
}
