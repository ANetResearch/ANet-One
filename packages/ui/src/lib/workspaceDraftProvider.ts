import type { ANetOneProvider } from "@anet-one/shared";
import type { WorkspaceANetOneUIState } from "@/store/anetOneSessionStore.js";

interface ResolveWorkspaceSwitchDraftProviderOptions {
  currentSelectedProvider: ANetOneProvider;
  targetWorkspacePath: string;
  targetWorkspaceIdentity?: string;
  workspaces: Record<string, WorkspaceANetOneUIState | undefined>;
}

export function resolveWorkspaceSwitchDraftProvider({
  currentSelectedProvider,
  targetWorkspacePath,
  targetWorkspaceIdentity,
  workspaces,
}: ResolveWorkspaceSwitchDraftProviderOptions): ANetOneProvider {
  const workspaceKey = targetWorkspaceIdentity?.trim() || targetWorkspacePath;
  const targetWorkspaceState = workspaces[workspaceKey] ?? workspaces[targetWorkspacePath];

  // 空态里切换 workspace 后直接新建草稿时，之前总把“来源 workspace 当前选中的 Agent”
  // 强行写给目标 workspace，导致目标项目自己刚用过的 Agent 被覆盖。
  // 这里优先沿用目标 workspace 已记住的 provider，只在目标还没建立 UI 状态时才继承当前选择。
  return targetWorkspaceState?.selectedProvider ?? currentSelectedProvider;
}
