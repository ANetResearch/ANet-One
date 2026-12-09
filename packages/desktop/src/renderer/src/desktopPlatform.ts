import { recordArmsCustomEventForE2E } from "@anet-one/ui";
import {
  DesktopCommandIds,
  buildLocalMediaPreviewUrl,
  resolveLocaleFromLanguageTag,
  unwrapRemoteWorkspaceBindResult,
  type IPlatformService,
} from "@anet-one/shared";

import { desktopBrowserPlatformBridge } from "./desktopBrowserPlatformBridge.js";
import { registerAppControlNavigationHandler } from "#src/app-control-navigation/renderer.js";
import { createDesktopPluginSandboxPlatform } from "./plugin-sandbox/desktopPluginSandboxPlatform.js";

export function createDesktopPlatform(options: {
  isLocalDevelopmentRuntime: boolean;
}): IPlatformService {
  return {
    onAppControlNavigation: (handler) =>
      registerAppControlNavigationHandler(
        {
          subscribe: (listener) => window.anetone.onAppControlNavigationMessage(listener),
          register: (generation) =>
            window.anetone.sendAppControlNavigation({ type: "register", generation }),
          unregister: (generation) =>
            window.anetone.sendAppControlNavigation({ type: "unregister", generation }),
          reply: (message) => window.anetone.sendAppControlNavigation({ type: "result", ...message }),
        },
        handler,
        crypto.randomUUID(),
      ),
    canSelectFilePath: true,
    canOpenLocalFiles: true,
    pluginSandbox: createDesktopPluginSandboxPlatform(),
    createLocalMediaPreviewUrl: buildLocalMediaPreviewUrl,
    isLocalDevelopmentRuntime: options.isLocalDevelopmentRuntime,
    selectDirectory: () => window.anetone.selectDirectory(),
    updateDataBaseDir: (dataBaseDir) => window.anetone.updateDataBaseDir(dataBaseDir),
    selectDirectories: () => window.anetone.selectDirectories(),
    selectFile: () => window.anetone.selectFile(),
    selectFiles: () => window.anetone.selectFiles?.() ?? Promise.resolve([]),
    createTempTextAttachment: (payload) => window.anetone.createTempTextAttachment(payload),
    materializeWorkflowArtifactFile: (payload) =>
      window.anetone.materializeWorkflowArtifactFile(payload),
    onRemoteConnectionLog: (handler) => window.anetone.onRemoteConnectionLog(handler),
    onRemoteSessionClosed: (handler) => window.anetone.onRemoteSessionClosed(handler),
    // Source 自动重连会替换 logical session；统一由 preload bridge 转发换代事件。
    onRemoteSessionReconnected: (handler) =>
      window.anetone.onRemoteSessionReconnected?.(handler) ?? (() => {}),
    activateOrSetWorkspace: (path) =>
      window.anetone.activateOrSetWorkspace?.(path) ?? Promise.resolve({ activated: false }),
    connectRemote: (remoteOptions, requestId, context) =>
      window.anetone.connectRemote(remoteOptions, requestId, context),
    requestSourceSettingsAttachment: (sourceServerId) =>
      window.anetone.requestSourceSettingsAttachment?.(sourceServerId) ??
      Promise.reject(new Error("Source settings attachment bridge unavailable")),
    cancelPendingRemoteConnection: (requestId) =>
      window.anetone.cancelPendingRemoteConnection?.(requestId) ?? Promise.resolve(),
    bindRemoteWorkspaceSessionContext: async (context) => {
      if (!window.anetone.bindRemoteWorkspaceSessionContext) {
        throw new Error("Desktop bindRemoteWorkspaceSessionContext bridge unavailable");
      }
      // preload 返回结构化结果，在页面一侧还原错误才能保留 code/retryable。
      return unwrapRemoteWorkspaceBindResult(
        await window.anetone.bindRemoteWorkspaceSessionContext(context),
      );
    },
    startWebRemoteControl: (context) => window.anetone.startWebRemoteControl(context),
    stopWebRemoteControl: () => window.anetone.stopWebRemoteControl(),
    getWebRemoteControlStatus: () => window.anetone.getWebRemoteControlStatus(),
    onWebRemoteControlStatusChanged: (handler) =>
      window.anetone.onWebRemoteControlStatusChanged?.(handler) ?? (() => {}),
    disposeRemoteSession: (sessionId) => window.anetone.disposeRemoteSession(sessionId),
    isDockerAvailable: () => window.anetone.isDockerAvailable(),
    listWSLDistros: () => window.anetone.listWSLDistros(),
    listDockerContainers: () => window.anetone.listDockerContainers(),
    listSSHConfigAliases: () => window.anetone.listSSHConfigAliases(),
    loadMcpFromUserDirectory: (payload) => window.anetone.loadMcpFromUserDirectory(payload),
    saveMcpToUserDirectory: (payload) => window.anetone.saveMcpToUserDirectory(payload),
    migrateLegacyCommonMcp: (payload) => window.anetone.migrateLegacyCommonMcp(payload),
    openExternal: (url) => window.anetone.openExternal(url),
    openFeedback: () => window.anetone.executeDesktopCommand(DesktopCommandIds.OpenFeedback),
    openCommunity: () => window.anetone.executeDesktopCommand(DesktopCommandIds.OpenCommunity),
    canOpenCommunity: (locale) => window.anetone.canOpenCommunity(locale),
    openInFileManager: (path) => window.anetone.openInFileManager(path),
    openExternalFile: (path) => window.anetone.openExternalFile(path),
    openCuaPermissionOnboarding: window.anetone.openCuaPermissionOnboarding
      ? (permissionOptions) =>
          window.anetone.openCuaPermissionOnboarding?.(permissionOptions) ??
          Promise.resolve({ success: false, error: "not_supported" })
      : undefined,
    prepareCuaHelperPermissionDrag: window.anetone.prepareCuaHelperPermissionDrag
      ? () =>
          window.anetone.prepareCuaHelperPermissionDrag?.() ??
          Promise.resolve({ success: false, error: "not_supported" })
      : undefined,
    startCuaHelperPermissionDrag: window.anetone.startCuaHelperPermissionDrag
      ? () => window.anetone.startCuaHelperPermissionDrag?.()
      : undefined,
    notifyWebRemoteControlAuthStateChanged: (change) =>
      window.anetone.notifyWebRemoteControlAuthStateChanged(change),
    registerOAuthState: (payload) => window.anetone.registerOAuthState(payload),
    onOAuthCallback: (callback) => window.anetone.onOAuthCallback(callback),
    onPaymentCallback: (callback) => window.anetone.onPaymentCallback(callback),
    onShareImport: (callback) => window.anetone.onShareImport?.(callback) ?? (() => {}),
    notifyRendererReady: () => window.anetone.notifyRendererReady(),
    syncTelemetryContext: (context) => window.anetone.syncTelemetryContext(context),
    reportTelemetryEvent: (payload) => window.anetone.reportTelemetryEvent(payload),
    reportArmsCustomEvent: (payload) => {
      recordArmsCustomEventForE2E(payload);
      return window.anetone.reportArmsCustomEvent(payload);
    },
    getRendererActionTraceConfig: window.anetone.getRendererActionTraceConfig
      ? () => window.anetone.getRendererActionTraceConfig!()
      : undefined,
    onRendererActionTraceConfigChanged: window.anetone.onRendererActionTraceConfigChanged
      ? (callback) => window.anetone.onRendererActionTraceConfigChanged!(callback)
      : undefined,
    reportLocalTtftBatch: (batch) => window.anetone.reportLocalTtftBatch(batch),
    reportRendererActionTraceBatch: window.anetone.reportRendererActionTraceBatch
      ? (batch) => window.anetone.reportRendererActionTraceBatch!(batch)
      : undefined,
    reportRendererHeapSample: window.anetone.reportRendererHeapSample
      ? (sample) => window.anetone.reportRendererHeapSample!(sample)
      : undefined,
    showTaskNotification: (payload) => window.anetone.showTaskNotification(payload),
    // 扩展的系统通知（§18.1 H8）：只有桌面实现；Web 与手机远控没有这两个方法，Renderer 按 unsupported 处理。
    showExtensionNotification: (payload) => window.anetone.showExtensionNotification(payload),
    onExtensionNotificationClick: (handler) => window.anetone.onExtensionNotificationClick(handler),
    syncWindowTabs: (paths) => window.anetone.syncWindowTabs(paths),
    syncWebRemoteControlWorkspaces: (workspaces) =>
      window.anetone.syncWebRemoteControlWorkspaces?.(workspaces),
    onWebRemoteControlReconnectWorkspace: (handler) =>
      window.anetone.onWebRemoteControlReconnectWorkspace?.(handler) ?? (() => {}),
    onWebRemoteControlRendererAction: (handler) =>
      window.anetone.onWebRemoteControlRendererAction?.(handler) ?? (() => {}),
    syncWindowUnreadCount: (count) => window.anetone.syncWindowUnreadCount(count),
    syncActiveTaskSession: (sessionId) => window.anetone.syncActiveTaskSession(sessionId),
    syncAppSettings: (patch) => window.anetone.syncAppSettings?.(patch),
    // 桥缺失（旧 preload 升级窗口）时按 supported 兜底，与 Windows 现状一致，设置开关可用。
    getCloseToTrayCapability: () =>
      window.anetone.getCloseToTrayCapability?.() ??
      Promise.resolve({ supported: true, gnomeLikeWithoutTray: false }),
    setShortcutRecordingActive: (active) => window.anetone.setShortcutRecordingActive?.(active),
    onFocusTab: (handler) => window.anetone.onFocusTab(handler),
    onNewTab: (handler) => window.anetone.onNewTab(handler),
    onCloseActiveContextRequest: (handler) =>
      window.anetone.onCloseActiveContextRequest?.(handler) ?? (() => {}),
    onOpenBrowserUrl: (handler) => window.anetone.onOpenBrowserUrl?.(handler) ?? (() => {}),
    onEmbeddedBrowserPermissionPrompt: (handler) =>
      window.anetone.onEmbeddedBrowserPermissionPrompt?.(handler) ?? (() => {}),
    resolveEmbeddedBrowserPermissionPrompt: (request) =>
      window.anetone.resolveEmbeddedBrowserPermissionPrompt?.(request),
    getEmbeddedBrowserSitePermissions: () =>
      window.anetone.getEmbeddedBrowserSitePermissions?.() ?? Promise.resolve({}),
    setEmbeddedBrowserSitePermission: (request) =>
      window.anetone.setEmbeddedBrowserSitePermission?.(request) ?? Promise.resolve({}),
    clearEmbeddedBrowserSitePermissions: () =>
      window.anetone.clearEmbeddedBrowserSitePermissions?.() ?? Promise.resolve({}),
    resetEmbeddedBrowserSitePermission: (request) =>
      window.anetone.resetEmbeddedBrowserSitePermission?.(request) ?? Promise.resolve({}),
    onBrowserViewScreenshotSurfacePrepare: (handler) =>
      window.anetone.onBrowserViewScreenshotSurfacePrepare?.(handler) ?? (() => {}),
    onBrowserViewScreenshotSurfaceRelease: (handler) =>
      window.anetone.onBrowserViewScreenshotSurfaceRelease?.(handler) ?? (() => {}),
    browserViewScreenshotSurfaceReady: (payload) =>
      window.anetone.browserViewScreenshotSurfaceReady?.(payload),
    ...desktopBrowserPlatformBridge,
    onNewTask: (handler) => window.anetone.onNewTask(handler),
    onOpenWorkspace: (handler) => {
      // 开发态或升级后的旧窗口可能仍运行未暴露 onOpenWorkspace 的 preload，
      // renderer 直接调用会在启动时崩溃。这里和 activateOrSetWorkspace 一样做兼容兜底，
      // 缺少该 bridge 时只禁用原生菜单回调，不影响应用继续打开。
      return window.anetone.onOpenWorkspace?.(handler) ?? (() => {});
    },
    onOpenWorkspacePath: (handler) => window.anetone.onOpenWorkspacePath?.(handler) ?? (() => {}),
    onOpenAttachmentPaths: (handler) => window.anetone.onOpenAttachmentPaths?.(handler) ?? (() => {}),
    onOpenFeedbackDialog: (handler) => window.anetone.onOpenFeedbackDialog?.(handler) ?? (() => {}),
    onOpenTicketsPanel: (handler) => window.anetone.onOpenTicketsPanel?.(handler) ?? (() => {}),
    onWindowFullscreenChanged: (handler) => window.anetone.onWindowFullscreenChanged(handler),
    getDesktopWindowChromeState: window.anetone.getDesktopWindowChromeState
      ? () => window.anetone.getDesktopWindowChromeState!()
      : undefined,
    onDesktopWindowChromeStateChanged: window.anetone.onDesktopWindowChromeStateChanged
      ? (handler) => window.anetone.onDesktopWindowChromeStateChanged!(handler)
      : undefined,
    getWindowControlsOverlayMetrics: () => window.anetone.getWindowControlsOverlayMetrics?.() ?? null,
    onWindowControlsOverlayChanged: (handler) =>
      window.anetone.onWindowControlsOverlayChanged?.(handler) ?? (() => {}),
    getDesktopZoomLevel: () =>
      window.anetone.getDesktopZoomLevel?.() ?? Promise.resolve({ zoomLevel: 0 }),
    onDesktopZoomLevelChanged: (handler) =>
      window.anetone.onDesktopZoomLevelChanged?.(handler) ?? (() => {}),
    onTaskNotificationClick: (handler) => window.anetone.onTaskNotificationClick(handler),
    exportLogs: () => window.anetone.exportLogs(),
    captureWindowScreenshot: () =>
      window.anetone.captureWindowScreenshot?.() ?? Promise.resolve(null),
    onUpdateReady: (callback) => window.anetone.onUpdateReady(callback),
    onUpdateCheckResult: (callback) => window.anetone.onUpdateCheckResult(callback),
    onUpdateStateChanged: (callback) => window.anetone.onUpdateStateChanged?.(callback) ?? (() => {}),
    getUpdateState: () =>
      window.anetone.getUpdateState?.() ?? Promise.resolve({ kind: "idle", enabled: true }),
    downloadUpdate: () => window.anetone.downloadUpdate?.() ?? Promise.resolve(),
    cancelUpdateDownload: () => window.anetone.cancelUpdateDownload?.() ?? Promise.resolve(),
    openUpdateStatusWindow: () => window.anetone.openUpdateStatusWindow?.() ?? Promise.resolve(),
    getAutoUpdatePreferences: () =>
      window.anetone.getAutoUpdatePreferences?.() ??
      Promise.resolve({ autoDownloadAndInstallUpdates: false }),
    setAutoDownloadAndInstallUpdates: (enabled) =>
      window.anetone.setAutoDownloadAndInstallUpdates?.(enabled) ?? Promise.resolve(),
    getDesktopSessionActivity: () =>
      window.anetone.getDesktopSessionActivity?.() ??
      Promise.resolve({ runningAgentSessionCount: 0 }),
    getANetOneStdioTapDevState: () =>
      window.anetone.getANetOneStdioTapDevState?.() ??
      Promise.resolve({ enabled: false, visible: false, logDir: "", statePath: "" }),
    executePreinstalledToolsCommand: (command) =>
      window.anetone.executePreinstalledToolsCommand!(command),
    getPreinstalledToolsState: () => window.anetone.getPreinstalledToolsState!(),
    onPreinstalledToolsState: (callback) =>
      window.anetone.onPreinstalledToolsState?.(callback) ?? (() => {}),
    onSettingsChanged: (callback) => window.anetone.onSettingsChanged?.(callback) ?? (() => {}),
    onApplicationLocaleChanged: (callback) =>
      window.anetone.onApplicationLocaleChanged?.(callback) ?? (() => {}),
    onPostUpdateReleaseNotes: (callback) => window.anetone.onPostUpdateReleaseNotes(callback),
    acknowledgePostUpdateReleaseNotes: (version) =>
      window.anetone.acknowledgePostUpdateReleaseNotes(version),
    skipUpdateVersion: (version) => window.anetone.skipUpdateVersion?.(version) ?? Promise.resolve(),
    quitAndInstallUpdate: () => window.anetone.quitAndInstallUpdate(),
    getInstalledEditors: (filePath) => window.anetone.getInstalledEditors(filePath),
    getFileApplications: (target) => window.anetone.getFileApplications(target),
    openFileWithApplication: (applicationId, target) =>
      window.anetone.openFileWithApplication(applicationId, target),
    getApplicationIcon: (bundleId) =>
      window.anetone.getApplicationIcon?.(bundleId) ?? Promise.resolve(null),
    openInEditor: (editorId, path, editorOptions) =>
      window.anetone.openInEditor(editorId, path, editorOptions),
    executeDesktopCommand: (command) => window.anetone.executeDesktopCommand(command),
    setApplicationLocale: (locale) => window.anetone.setApplicationLocale(locale),
    setReplyLanguage: (language) => window.anetone.setReplyLanguage(language),
    getSystemLocale: () =>
      window.anetone.getSystemLocale?.() ??
      Promise.resolve(resolveLocaleFromLanguageTag(navigator.language)),
    getSystemLanguageTag: () =>
      window.anetone.getSystemLanguageTag?.() ?? Promise.resolve(navigator.language || null),
    setTitleBarTheme: (theme) => window.anetone.setTitleBarTheme(theme),
    getDeviceId: () =>
      (window as Window & { __ANET_ONE_DEVICE_ID__?: string }).__ANET_ONE_DEVICE_ID__ ?? "",
  };
}
