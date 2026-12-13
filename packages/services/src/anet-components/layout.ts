import { homedir } from "node:os";
import { join } from "node:path";
import type { ANetComponentId, ANetInstallableComponentId } from "./contract.js";

/**
 * 组件的安装位置（specs/anet-components.md「Paths」）。全部按本人的 home 目录解析，测试注入临时目录。
 * 安装从不需要管理员权限：目标不可写时报告并停止。
 * Windows：anet.exe 装在 anet 自己的安装程序首选的每用户目录 `%LOCALAPPDATA%\Programs\anet`；
 * ANet Inbox 与本机核心不在 Windows 上运行。
 */

/** Host 进程的环境变量：随包组件目录（打包后的 Resources/anet-components），由 Main 注入。 */
export const ANET_ONE_COMPONENTS_BUNDLE_DIR_ENV = "ANET_ONE_COMPONENTS_BUNDLE_DIR";

/** 本机核心的应用程序包名：随包目录中的名称，也是 4.4.0 及更早装在 /Applications 中的独立应用的名称。 */
export const ANET_LOCAL_APP_NAME = "ANet Local.app";

/** 本机核心的 LaunchAgent 标识（launchd 的 label）。 */
export const LOCAL_CORE_AGENT_LABEL = "chat.anet.one.core";

/** 后台运行的参数：核心不建菜单栏图标与窗口（核心 0.3.0 起）。 */
export const LOCAL_CORE_BACKGROUND_ARG = "--background";

/** 支持后台运行的最低核心版本。 */
export const LOCAL_CORE_MIN_VERSION = "0.3.0";

/** 替换可执行文件时保留的上一版本后缀：`~/.local/bin/anet.anet-one-prev`。 */
export const PREVIOUS_SUFFIX = ".anet-one-prev";

/** 复制中的临时文件前缀；安装中断后留下的同名文件在下一次安装时清除。 */
export const STAGING_MARKER = ".anet-one-new-";

export interface ANetComponentsLayout {
  readonly platform: NodeJS.Platform;
  readonly homeDir: string;
  /** `~/.local/bin`：anet 与 anet-inbox；Windows 为 `%LOCALAPPDATA%\Programs\anet`（anet.exe）。 */
  readonly binDir: string;
  /** anet 的 home：`$ANET_HOME`、`$ANET_DATA_DIR`，否则 `~/.anet`（Windows 为 `%USERPROFILE%\.anet`）。 */
  readonly anetHome: string;
  /** `/Applications`：4.4.0 及更早装入的独立 ANet Local 的位置（迁移时读取）。 */
  readonly applicationsDir: string;
  /** `/Applications/ANet Local.app`：独立的 ANet Local（迁移的来源）。 */
  readonly standaloneApp: string;
  /** `~/Library/Application Support/ANet One/component-backups`：迁移后的独立 ANet Local。 */
  readonly backupsDir: string;
  /** `~/Library/LaunchAgents`。 */
  readonly launchAgentsDir: string;
  /** `~/Library/LaunchAgents/chat.anet.one.core.plist`：本机核心的 LaunchAgent。 */
  readonly coreAgentPlist: string;
  /** 本机核心的本机接口套接字 `~/.anet-local/run/api.sock`。 */
  readonly anetLocalApiSocket: string;
  /** 核心的运行锁（0.3.0 起）：持有者写入进程号、版本、运行方式与可执行文件。 */
  readonly anetLocalLockFile: string;
  /** 本机核心的能力套接字 `~/.anet-local/run/anet-local.sock`（节点经它调用本机能力）。 */
  readonly anetLocalCapabilitySocket: string;
  /** 本机核心的数据目录 `~/Library/Application Support/ANetLocal`（迁移不移动它）。 */
  readonly anetLocalDataDir: string;
  /** 核心的密钥文件 `<数据目录>/secrets.json`（临时签名的构建与 0.2.x 使用）。 */
  readonly anetLocalSecrets: string;
  /** 本机核心的标准错误输出 `~/Library/Logs/ANet One/local-core.log`（LaunchAgent 的 StandardErrorPath）。 */
  readonly coreLogFile: string;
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
    /** Windows 的 `%LOCALAPPDATA%`；缺省取环境变量，再缺省为 `<home>\AppData\Local`。 */
    localAppDataDir?: string;
    env?: Readonly<Record<string, string | undefined>>;
  } = {},
): ANetComponentsLayout {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const home = options.homeDir ?? homedir();
  const applicationsDir = options.applicationsDir ?? "/Applications";
  const launchAgentsDir = join(home, "Library", "LaunchAgents");
  const localAppData =
    options.localAppDataDir ?? (env.LOCALAPPDATA?.trim() || join(home, "AppData", "Local"));
  return {
    platform,
    homeDir: home,
    binDir:
      platform === "win32" ? join(localAppData, "Programs", "anet") : join(home, ".local", "bin"),
    anetHome: env.ANET_HOME?.trim() || env.ANET_DATA_DIR?.trim() || join(home, ".anet"),
    applicationsDir,
    standaloneApp: join(applicationsDir, ANET_LOCAL_APP_NAME),
    backupsDir: join(home, "Library", "Application Support", "ANet One", "component-backups"),
    launchAgentsDir,
    coreAgentPlist: join(launchAgentsDir, `${LOCAL_CORE_AGENT_LABEL}.plist`),
    anetLocalApiSocket: join(home, ".anet-local", "run", "api.sock"),
    anetLocalLockFile: join(home, ".anet-local", "run", "anet-local.lock"),
    anetLocalCapabilitySocket: join(home, ".anet-local", "run", "anet-local.sock"),
    anetLocalDataDir: join(home, "Library", "Application Support", "ANetLocal"),
    anetLocalSecrets: join(home, "Library", "Application Support", "ANetLocal", "secrets.json"),
    coreLogFile: join(home, "Library", "Logs", "ANet One", "local-core.log"),
    anetLocalMarkers: [
      join(home, "Library", "Application Support", "ANetLocal"),
      join(home, ".anet-local", "run", "anet-local.sock"),
    ],
  };
}

/** 本系统是否安装组件：macOS、Linux 与 Windows。 */
export function componentsSupportedOn(platform: NodeJS.Platform): boolean {
  return platform === "darwin" || platform === "linux" || platform === "win32";
}

/**
 * 组件在本系统是否提供：本机核心只在 macOS；ANet Inbox 不在 Windows（anet 在 Windows 上不接受
 * 本机的服务后端，Inbox 的本机接口也是 Unix 套接字），Windows 只安装 anet。
 */
export function componentSupportedOn(id: ANetComponentId, platform: NodeJS.Platform): boolean {
  if (!componentsSupportedOn(platform)) return false;
  if (id === "anet-local") return platform === "darwin";
  if (id === "anet-inbox") return platform !== "win32";
  return true;
}

/** 可安装组件的安装位置（本机核心不安装，留在 ANet One 的应用程序包内）；Windows 加 `.exe`。 */
export function componentTarget(
  layout: ANetComponentsLayout,
  id: ANetInstallableComponentId,
): string {
  return join(layout.binDir, layout.platform === "win32" ? `${id}.exe` : id);
}

/** Windows 的系统目录：`%SystemRoot%`，缺省 `C:\Windows`。 */
function windowsSystemRoot(inherited: NodeJS.ProcessEnv): string {
  return inherited.SystemRoot?.trim() || inherited.windir?.trim() || "C:\\Windows";
}

/** Windows 上传给外部命令的变量：Go 程序需要 SystemRoot（网络与随机数），其余为用户目录与临时目录。 */
const WINDOWS_COMMAND_ENV_KEYS = [
  "USERPROFILE",
  "HOMEDRIVE",
  "HOMEPATH",
  "LOCALAPPDATA",
  "APPDATA",
  "ProgramData",
  "SystemDrive",
  "windir",
  "ComSpec",
  "PATHEXT",
  "TEMP",
  "TMP",
  "USERNAME",
  "USERDOMAIN",
  "LANG",
  "LC_ALL",
  "ANET_HOME",
  "ANET_DATA_DIR",
] as const;

/**
 * 外部命令的环境：只带 home、PATH、语言与 Inbox/节点的目录变量，不把 ANet One Host 的环境传下去。
 * PATH 与 ANet Inbox 的 LaunchAgent 一致，先找 `~/.local/bin`。
 */
export function componentCommandEnv(
  layout: ANetComponentsLayout,
  inherited: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  if (layout.platform === "win32") {
    const systemRoot = windowsSystemRoot(inherited);
    const env: NodeJS.ProcessEnv = {
      SystemRoot: systemRoot,
      PATH: [
        layout.binDir,
        `${systemRoot}\\System32`,
        systemRoot,
        `${systemRoot}\\System32\\Wbem`,
        `${systemRoot}\\System32\\WindowsPowerShell\\v1.0`,
      ].join(";"),
    };
    for (const key of WINDOWS_COMMAND_ENV_KEYS) {
      const value = inherited[key];
      if (value) env[key] = value;
    }
    return env;
  }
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
    "ANET_HOME",
  ]) {
    const value = inherited[key];
    if (value) env[key] = value;
  }
  return env;
}
