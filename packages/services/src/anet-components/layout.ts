import { homedir } from "node:os";
import { join } from "node:path";
import type { ANetComponentId } from "./contract.js";

/**
 * 组件的安装位置（specs/anet-components.md「Paths」）。全部按本人的 home 目录解析，测试注入临时目录。
 * 安装从不需要管理员权限：目标不可写时报告并停止。
 */

/** Host 进程的环境变量：随包组件目录（打包后的 Resources/anet-components），由 Main 注入。 */
export const ANET_ONE_COMPONENTS_BUNDLE_DIR_ENV = "ANET_ONE_COMPONENTS_BUNDLE_DIR";

/** ANet Local 安装后的应用程序包名。 */
export const ANET_LOCAL_APP_NAME = "ANet Local.app";

/** 替换可执行文件时保留的上一版本后缀：`~/.local/bin/anet.anet-one-prev`。 */
export const PREVIOUS_SUFFIX = ".anet-one-prev";

/** 复制中的临时文件前缀；安装中断后留下的同名文件在下一次安装时清除。 */
export const STAGING_MARKER = ".anet-one-new-";

export interface ANetComponentsLayout {
  readonly platform: NodeJS.Platform;
  readonly homeDir: string;
  /** `~/.local/bin`：anet 与 anet-inbox。 */
  readonly binDir: string;
  /** `/Applications`：ANet Local（只在 macOS）。 */
  readonly applicationsDir: string;
  /** `~/Library/Application Support/ANet One/component-backups`：被替换或卸载的 ANet Local。 */
  readonly backupsDir: string;
  /** ANet Local 的本机接口套接字 `~/.anet-local/run/api.sock`。 */
  readonly anetLocalApiSocket: string;
  /**
   * ANet Local 存在的标志（与 ANet Inbox 判断节点配置写入方的规则一致）：
   * 有其一时 `anet-inbox install` 把声明交给 ANet Local，不需要节点正在运行。
   */
  readonly anetLocalMarkers: readonly string[];
}

export function resolveANetComponentsLayout(
  options: {
    platform?: NodeJS.Platform;
    homeDir?: string;
    applicationsDir?: string;
  } = {},
): ANetComponentsLayout {
  const home = options.homeDir ?? homedir();
  return {
    platform: options.platform ?? process.platform,
    homeDir: home,
    binDir: join(home, ".local", "bin"),
    applicationsDir: options.applicationsDir ?? "/Applications",
    backupsDir: join(home, "Library", "Application Support", "ANet One", "component-backups"),
    anetLocalApiSocket: join(home, ".anet-local", "run", "api.sock"),
    anetLocalMarkers: [
      join(home, "Library", "Application Support", "ANetLocal"),
      join(home, ".anet-local", "run", "anet-local.sock"),
    ],
  };
}

/** 本系统是否安装组件：macOS 与 Linux。 */
export function componentsSupportedOn(platform: NodeJS.Platform): boolean {
  return platform === "darwin" || platform === "linux";
}

/** 组件在本系统是否提供：ANet Local 只在 macOS。 */
export function componentSupportedOn(id: ANetComponentId, platform: NodeJS.Platform): boolean {
  if (!componentsSupportedOn(platform)) return false;
  return id === "anet-local" ? platform === "darwin" : true;
}

export function componentTarget(layout: ANetComponentsLayout, id: ANetComponentId): string {
  switch (id) {
    case "anet":
      return join(layout.binDir, "anet");
    case "anet-inbox":
      return join(layout.binDir, "anet-inbox");
    case "anet-local":
      return join(layout.applicationsDir, ANET_LOCAL_APP_NAME);
  }
}

/**
 * 外部命令的环境：只带 home、PATH、语言与 Inbox/节点的目录变量，不把 ANet One Host 的环境传下去。
 * PATH 与 ANet Inbox 的 LaunchAgent 一致，先找 `~/.local/bin`。
 */
export function componentCommandEnv(
  layout: ANetComponentsLayout,
  inherited: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    HOME: layout.homeDir,
    PATH: [
      layout.binDir,
      "/opt/homebrew/bin",
      "/usr/local/bin",
      "/usr/bin",
      "/bin",
      "/usr/sbin",
      "/sbin",
    ].join(":"),
  };
  for (const key of [
    "USER",
    "LOGNAME",
    "LANG",
    "LC_ALL",
    "TMPDIR",
    "ANET_INBOX_DIR",
    "ANET_DATA_DIR",
  ]) {
    const value = inherited[key];
    if (value) env[key] = value;
  }
  return env;
}
