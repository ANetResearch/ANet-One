import type { ANetOneSessionStateSnapshot } from "@anet-one/shared";
import type {
  ANetOneSessionWorkspaceTarget,
  ANetOneTaskTarget,
} from "#src/anet-one-session/anetOneSession.js";

function getWorkspaceKey(target: ANetOneSessionWorkspaceTarget): string {
  return target.workspaceIdentity?.trim() || target.workspacePath;
}

function getSessionScopedKey(target: ANetOneTaskTarget): string {
  return `${getWorkspaceKey(target)}\0${target.sessionId}`;
}

export function createANetOneDeferredDraftRegistry() {
  const sessionKeys = new Set<string>();

  return {
    remember(params: ANetOneSessionWorkspaceTarget, snapshot: ANetOneSessionStateSnapshot): void {
      sessionKeys.add(
        getSessionScopedKey({
          workspacePath: snapshot.session.workspace.workspacePath,
          workspaceIdentity:
            snapshot.session.workspace.workspaceIdentity ?? params.workspaceIdentity,
          sessionId: snapshot.session.sessionId,
        }),
      );
    },

    has(target: ANetOneTaskTarget): boolean {
      return sessionKeys.has(getSessionScopedKey(target));
    },

    forget(target: ANetOneTaskTarget): void {
      sessionKeys.delete(getSessionScopedKey(target));
    },
  };
}
