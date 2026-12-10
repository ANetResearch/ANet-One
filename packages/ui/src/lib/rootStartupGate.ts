interface RootStartupGateState {
  isResolvingProviderStartupState: boolean;
  isRestoring: boolean;
  isBootstrappingInitialWorkspace: boolean;
}

interface RootStartupLoadingVisibilityState extends RootStartupGateState {
  isDesktop: boolean | undefined;
}

interface FallbackWorkspaceCreateState {
  isMounted: boolean;
  activeWorkspacePath: string | null;
}

interface ProviderStartupSyncState {
  providerFamilyDomainMigrationComplete: boolean;
  modelSelectionViewHydrated: boolean;
}

interface FirstRunProviderSetupState {
  isWebRemoteControlRoot: boolean;
}

interface ProviderStartupResolutionState {
  isWebRemoteControlRoot: boolean;
  providerStartupSyncPending: boolean;
  providerAvailabilityStartupCheckCompleted: boolean;
}

export function shouldBlockRootRender(state: RootStartupGateState): boolean {
  return (
    state.isResolvingProviderStartupState ||
    state.isRestoring ||
    state.isBootstrappingInitialWorkspace
  );
}

export function shouldShowRootStartupLoading(
  state: RootStartupLoadingVisibilityState,
): boolean {
  return Boolean(state.isDesktop) && shouldBlockRootRender(state);
}

export function shouldEnableFirstRunProviderSetup(state: FirstRunProviderSetupState): boolean {
  // 手机 Web 远控只 attachment 到桌面已有 host，不能用本地空 provider 快照打开设置页，
  // 否则断连/home-only 首页会被设置页覆盖。
  return !state.isWebRemoteControlRoot;
}

export function shouldResolveProviderStartupState(
  state: ProviderStartupResolutionState,
): boolean {
  if (state.isWebRemoteControlRoot) {
    // 修复原因：Web 远控的 workspace tab 由 shared-host bridge 注入；
    // provider 可用性属于桌面 host 侧状态，不应阻断手机端 paired loading / workspace 注入。
    return false;
  }

  return (
    state.providerStartupSyncPending ||
    !state.providerAvailabilityStartupCheckCompleted
  );
}

export function shouldOpenFallbackWorkspaceAfterCreate(
  state: FallbackWorkspaceCreateState,
): boolean {
  return state.isMounted && !state.activeWorkspacePath;
}

export function isProviderStartupSyncPending(
  state: ProviderStartupSyncState,
): boolean {
  return (
    !state.providerFamilyDomainMigrationComplete ||
    !state.modelSelectionViewHydrated
  );
}
