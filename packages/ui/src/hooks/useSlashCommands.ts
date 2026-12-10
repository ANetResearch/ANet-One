/**
 * ANet One Agent Slash Commands 便捷 hook
 *
 * 返回当前 workspace 下 Agent 广播的可用 slash commands 列表。
 */
import { useANetOneSessionStore, selectWorkspaceANetOneState } from "../store/anetOneSessionStore.js";

export function useSlashCommands(workspacePath: string, workspaceIdentity?: string) {
  return useANetOneSessionStore(
    (state) => selectWorkspaceANetOneState(state, workspacePath, workspaceIdentity).slashCommands,
  );
}
