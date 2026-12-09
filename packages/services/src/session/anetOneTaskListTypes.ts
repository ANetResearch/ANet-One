import type { WorkspacePurpose, ANetOneTaskMeta } from "@anet-one/shared";

export type ANetOneTaskListKind = "pinned" | "archived" | "timeline" | "active";
export type ANetOneTaskListSortBy = "created" | "updated";

export interface ANetOneTaskListWorkspaceScope {
  workspacePath: string;
  workspaceIdentity?: string;
  workspacePurpose?: WorkspacePurpose;
}

export interface ANetOneTaskListQuery {
  kind: ANetOneTaskListKind | "all";
  /** host 由存储 owner 确定全部范围，不接受 UI 已打开工作区作为历史目录。 */
  workspaceScopes: ANetOneTaskListWorkspaceScope[] | "host";
  sortBy: ANetOneTaskListSortBy;
  search?: string;
  limit?: number;
  /** 只返回这些会话（例如分享管理按来源会话 ID 解析跳转目标）；空数组返回空结果。 */
  taskIds?: readonly string[];
}

export type ANetOneTaskListItem = ANetOneTaskMeta & {
  searchSnippet?: string;
  searchSnippets?: string[];
};

export interface ANetOneTaskListResult {
  items: ANetOneTaskListItem[];
  total: number;
  hasMore: boolean;
}

export interface ANetOneWorkspaceEventSubscriptionParams {
  workspacePath: string;
  workspaceIdentity?: string;
}
