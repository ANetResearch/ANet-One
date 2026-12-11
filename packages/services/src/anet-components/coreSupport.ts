import { realpath } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  localGatewayAnswering,
  probeLocalCore,
  readLocalCoreLoginItem,
  readLocalCoreSnapshot,
  requestLocalCoreQuit,
  writeLocalCoreLoginItem,
  type LocalCoreProbe,
  type LocalCoreSnapshot,
} from "../anet-local/node.js";
import type { ANetComponentStep, ANetCorePermission } from "./contract.js";
import type { InstallerContext, StepLog } from "./installSteps.js";
import type { ANetComponentManifestEntry } from "./manifest.js";
import { readBundleInfo } from "./standaloneApp.js";
import { compareComponentVersions } from "./version.js";

/**
 * 本机核心生命周期的支撑部分（coreLifecycle.ts 使用并转出）：与核心本机接口的端口、随包核心的解析、
 * 权限面板、临时位置的判断，以及 ANet One 退出时请后台核心退出。
 */

/** 与核心本机接口的端口（缺省为 anet-local 的 coreControl；测试可替换）。 */
export interface LocalCorePort {
  probe(socketPath: string): Promise<LocalCoreProbe>;
  quit(socketPath: string): Promise<boolean>;
  readLoginItem(socketPath: string): Promise<boolean | null>;
  writeLoginItem(socketPath: string, enabled: boolean): Promise<boolean | null>;
  /** 迁移前后对照的状态（设备、服务、节点）。 */
  snapshot(socketPath: string): Promise<LocalCoreSnapshot>;
  /** 卡片网关（127.0.0.1:47300 的 GET /healthz）是否仍在应答。 */
  gatewayAnswering(): Promise<boolean>;
}

export const DEFAULT_LOCAL_CORE_PORT: LocalCorePort = {
  probe: (socketPath) => probeLocalCore(socketPath),
  quit: (socketPath) => requestLocalCoreQuit(socketPath),
  readLoginItem: (socketPath) => readLocalCoreLoginItem(socketPath),
  writeLoginItem: (socketPath, enabled) => writeLocalCoreLoginItem(socketPath, enabled),
  snapshot: (socketPath) => readLocalCoreSnapshot(socketPath),
  gatewayAnswering: () => localGatewayAnswering(),
};

/** 独立应用经本机接口退出的等待上限。 */
export const STANDALONE_QUIT_WAIT_MS = 10_000;
/** 迁移前后对照一致时，备份保留的时长。 */
export const MIGRATION_BACKUP_KEEP_MS = 30 * 24 * 60 * 60 * 1000;

export interface CoreContext extends InstallerContext {
  readonly core: LocalCorePort;
}

/** 随包的核心：ANet One 应用程序包内的 ANet Local.app。 */
export interface CarriedCore {
  readonly version: string;
  /** `<Resources>/anet-components/ANet Local.app`。 */
  readonly appPath: string;
  /** 核心的可执行文件；读不到 Info.plist 时为 null。 */
  readonly executable: string | null;
  /** ANet One 自己的应用程序包与 bundle identifier（开发运行时为 null）。 */
  readonly hostApp: string | null;
  readonly hostBundleId: string | null;
}

export interface CoreFailure {
  readonly code: string;
  readonly detail: string | null;
}

/** 一次核心设置或操作的结果。 */
export interface CoreRun {
  readonly outcome: "done" | "unchanged" | "failed";
  readonly steps: readonly ANetComponentStep[];
  readonly failure: CoreFailure | null;
  /** 有值得首次启动提示说明的变化：首次设置、迁移或换用更新的核心。 */
  readonly announce: boolean;
}

/**
 * 系统设置中对应权限的面板。只有本地网络：核心不需要语音识别授权（不请求、不提示）；钥匙串锁定没有
 * 面板（核心只经图形会话中的 LaunchAgent 启动时可用）。
 */
const PERMISSION_SETTINGS: Readonly<Record<string, string>> = {
  "local-network": "x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork",
};

export function permissionSettingsUrl(permission: string): string | null {
  return PERMISSION_SETTINGS[permission] ?? null;
}

/** ANet One 的应用程序包：`<X>.app/Contents/Resources/anet-components` 的 `<X>.app`。 */
export function hostAppOf(bundleDir: string): string | null {
  const resources = dirname(bundleDir);
  const contents = dirname(resources);
  const app = dirname(contents);
  return resources.endsWith("/Resources") && contents.endsWith("/Contents") && app.endsWith(".app")
    ? app
    : null;
}

/**
 * 临时位置：从磁盘映像（/Volumes）或经 App Translocation 运行的 ANet One。LaunchAgent 不能指向这些
 * 位置（它们在卸载映像或重新启动后消失）；ANet One 须先移到「应用程序」文件夹。
 */
export function isTemporaryLocation(path: string): boolean {
  return path.startsWith("/Volumes/") || path.includes("/AppTranslocation/");
}

export async function resolveCarriedCore(
  context: InstallerContext,
  entry: ANetComponentManifestEntry | null,
): Promise<CarriedCore | null> {
  if (!entry || !context.bundleDir) return null;
  const appPath = join(context.bundleDir, entry.path);
  const info = await readBundleInfo(context, appPath);
  const hostApp = hostAppOf(context.bundleDir);
  const hostInfo = hostApp ? await readBundleInfo(context, hostApp) : null;
  return {
    version: entry.version,
    appPath,
    executable: info?.executable ? join(appPath, "Contents", "MacOS", info.executable) : null,
    hostApp,
    hostBundleId: hostInfo?.bundleId ?? null,
  };
}

const NEEDS_ACTION = new Set(["denied", "restricted"]);

export function corePermissionsOf(probe: LocalCoreProbe): ANetCorePermission[] {
  if (!probe.answering) return [];
  return probe.permissions.flatMap((permission) =>
    permission.needed && NEEDS_ACTION.has(permission.state)
      ? [
          {
            id: permission.id,
            state: permission.state as ANetCorePermission["state"],
            detail: permission.detail,
            settings: permissionSettingsUrl(permission.id) !== null,
          },
        ]
      : [],
  );
}

export function older(version: string | null, than: string): boolean {
  if (!version) return false;
  const order = compareComponentVersions(version, than);
  return order !== null && order < 0;
}

/**
 * ANet One 退出时（Main 调用）：本人关闭了「关闭 ANet One 后本机服务继续运行」时，经本机接口请后台核心
 * 退出。只请 ANet One 的后台核心退出（mode 为 background）；独立的菜单栏应用不动。不等待退出完成。
 */
export async function quitLocalCoreUnlessKept(options: {
  readonly keepRunning: boolean;
  readonly socketPath: string;
  readonly platform?: NodeJS.Platform;
  readonly core?: LocalCorePort;
}): Promise<"kept" | "quit" | "not-running" | "unsupported"> {
  if ((options.platform ?? process.platform) !== "darwin") return "unsupported";
  if (options.keepRunning) return "kept";
  const core = options.core ?? DEFAULT_LOCAL_CORE_PORT;
  const current = await core.probe(options.socketPath);
  if (!current.answering) return "not-running";
  if (current.mode !== "background") return "kept";
  return (await core.quit(options.socketPath)) ? "quit" : "not-running";
}

/** 两个路径是否指同一位置（解析符号链接；解析不了时按原文比较）。 */
export async function samePath(a: string, b: string): Promise<boolean> {
  const resolved = async (path: string) => realpath(path).catch(() => path);
  return (await resolved(a)) === (await resolved(b));
}

/** 迁移之后：密钥是否已迁入钥匙串（只报告，不是失败）。 */
export function reportKeychain(current: LocalCoreProbe, steps: StepLog): void {
  const keychain = current.answering ? current.keychain : null;
  if (!keychain) {
    steps.skipped("keychain", "not-reported");
  } else if (keychain.state === "not used" || keychain.backend === "file") {
    steps.skipped("keychain", "file-store");
  } else if (keychain.state === "ok" && keychain.fileItems === 0) {
    steps.done("keychain", null, "moved");
  } else if (keychain.state === "ok") {
    steps.skipped("keychain", "pending", String(keychain.fileItems ?? ""));
  } else {
    steps.skipped("keychain", keychain.state === "locked" ? "locked" : "error", keychain.state);
  }
}
