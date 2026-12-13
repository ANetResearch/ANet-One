import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type { IANetAgentConnectionOperations } from "./agentConnectionContract.js";
export type * from "./agentConnectionContract.js";

/**
 * ANet 组件服务合同（specs/anet-components.md；Agent 连接见 agentConnectionContract.ts）。ANet One 随包
 * 携带 anet 守护进程、ANet Inbox 与本机核心（manifest 记录版本与 SHA-256；Windows 只有 anet）。anet 与
 * ANet Inbox 由桌面本机 Host 安装到本人的目录：首次启动自动安装或升级，「组件」分区可安装、修复、卸载。
 * 本机核心是 ANet One 的内置部分：留在应用程序包内，由 launchd 按本人的 LaunchAgent 在后台运行，分区可
 * 启动、停止、重新启动它。已安装组件的事实只读磁盘、进程表、launchd 与核心的本机接口；本服务只持久化
 * 三项本人选择（自动安装开关、本人卸载过的组件、关闭 ANet One 后本机服务是否继续运行）。
 */

/** 组件标识，也是 manifest 中的 id。anet-local 为本机核心（内置，不可安装或卸载）。 */
export type ANetComponentId = "anet" | "anet-inbox" | "anet-local";

/** 可安装、修复、卸载的组件：两个可执行文件。 */
export type ANetInstallableComponentId = "anet" | "anet-inbox";

/** manifest 中全部组件的标识，按启动或安装的顺序：守护进程，本机核心（节点配置的写入方），最后是 Inbox。 */
export const ANET_COMPONENT_IDS: readonly ANetComponentId[] = ["anet", "anet-local", "anet-inbox"];

/** 「组件」分区列出的可安装组件，按安装顺序。 */
export const ANET_INSTALLABLE_COMPONENT_IDS: readonly ANetInstallableComponentId[] = [
  "anet",
  "anet-inbox",
];

/** binary：单个可执行文件；app：macOS 应用程序包。 */
export type ANetComponentKind = "binary" | "app";

/**
 * 本构建是否携带组件。available：manifest 中有本系统的组件；
 * - not-included：本构建不携带组件（无 manifest，或其中没有本系统的组件）；
 * - unsupported：本系统不安装组件（macOS、Linux 与 Windows 之外）；
 * - invalid：manifest 无法读取或格式不符，detail 给出原因。
 */
export type ANetComponentsAvailability = "available" | "not-included" | "unsupported" | "invalid";

/** 已安装版本相对随包版本：same、older（可升级）、newer（不替换）、unknown（读不到版本）。 */
export type ANetComponentComparison = "same" | "older" | "newer" | "unknown";

export interface ANetComponentStatus {
  readonly id: ANetInstallableComponentId;
  readonly kind: ANetComponentKind;
  /** false：本系统不提供该组件（Windows）。 */
  readonly supported: boolean;
  /** 本构建携带的版本；不携带为 null。 */
  readonly carriedVersion: string | null;
  /** 安装位置（绝对路径）；不支持时为 null。 */
  readonly location: string | null;
  readonly installed: boolean;
  /** 已安装的版本；未安装或读不到时为 null。 */
  readonly installedVersion: string | null;
  /** 已安装且本构建携带时的比较结果，否则为 null。 */
  readonly comparison: ANetComponentComparison | null;
  /** 版本相同时，已安装文件是否与随包文件一致（SHA-256）；未比较为 null。 */
  readonly matchesCarried: boolean | null;
  /** 是否在运行（只读进程表）；无法无副作用地判断时为 null。 */
  readonly running: boolean | null;
  /** 本人经 ANet One 卸载过：自动安装不再安装它，直到本人再次安装或修复。 */
  readonly heldBack: boolean;
}

export type ANetComponentAction = "install" | "repair" | "uninstall";

/**
 * 一次操作中的步骤。前一组属于 anet 与 ANet Inbox 的安装；verify-core 及其后属于本机核心：
 * 校验随包核心；从独立应用迁移（find-standalone、read-standalone、backup-secrets、login-item、quit-app、
 * backup，之后 verify-running、keychain、compare）；写入与载入 LaunchAgent、启动与停止核心；恢复之前的
 * 版本（unload-agent、remove-agent、restore-secrets、restore、open-app、login-item）。
 */
export type ANetComponentStepId =
  | "check"
  | "verify-source"
  | "prepare-target"
  | "copy"
  | "verify-copy"
  | "quit-app"
  | "backup"
  | "replace"
  | "register-service"
  | "unregister-service"
  | "open-app"
  | "login-item"
  | "remove"
  | "remember-choice"
  | "verify-core"
  | "find-standalone"
  | "restore"
  | "write-agent"
  | "load-agent"
  | "start-core"
  | "stop-core"
  | "read-standalone"
  | "backup-secrets"
  | "verify-running"
  | "keychain"
  | "compare"
  | "unload-agent"
  | "remove-agent"
  | "restore-secrets"
  | "check-space";

export interface ANetComponentStep {
  readonly step: ANetComponentStepId;
  readonly outcome: "done" | "skipped" | "failed";
  /** 跳过或失败的原因码（界面据此显示文案），例如 same-version、not-writable、checksum-mismatch。 */
  readonly code: string | null;
  /** 补充信息：路径、外部命令输出的最后一行或系统错误；不含凭据。 */
  readonly detail: string | null;
}

/**
 * 一次操作的结果：
 * - done：已按要求改变；unchanged：无需改变（例如已是相同或更新的版本）；
 * - failed：某一步失败，之前的状态保留；busy：另一个安装正在进行；
 * - unavailable：本构建不携带该组件或本系统不支持。
 */
export interface ANetComponentActionResult {
  readonly id: ANetInstallableComponentId;
  readonly action: ANetComponentAction;
  readonly outcome: "done" | "unchanged" | "failed" | "busy" | "unavailable";
  readonly steps: readonly ANetComponentStep[];
}

export interface ANetComponentsActivityItem {
  readonly id: ANetComponentId;
  /** install：安装或升级 anet、ANet Inbox；setup：设置本机核心（首次设置、从独立应用迁移或随包核心更新）。 */
  readonly action: ANetComponentAction | "setup";
  readonly fromVersion: string | null;
  readonly toVersion: string | null;
  readonly state: "pending" | "running" | "done" | "unchanged" | "failed";
}

/** 本 Host 最近一次安装活动：自动（首次启动或更新后）或本人操作。 */
export interface ANetComponentsActivity {
  readonly trigger: "automatic" | "owner";
  readonly state: "running" | "finished";
  /** Unix 毫秒。 */
  readonly startedAt: number;
  readonly finishedAt: number | null;
  readonly items: readonly ANetComponentsActivityItem[];
}

export interface ANetComponentsActivityReply {
  /** 自动安装已排定但尚未决定是否需要安装。 */
  readonly pending: boolean;
  readonly activity: ANetComponentsActivity | null;
}

export interface ANetComponentsStatus {
  readonly availability: ANetComponentsAvailability;
  /** availability 为 invalid 时的原因；其他情形为 null。 */
  readonly detail: string | null;
  /** 「自动安装和更新 ANet 组件」（缺省开启）。 */
  readonly automatic: boolean;
  /** 可安装的两项（anet、ANet Inbox），按安装顺序。 */
  readonly components: readonly ANetComponentStatus[];
  /** 本机核心（内置部分）。 */
  readonly core: ANetCoreStatus;
  readonly activity: ANetComponentsActivity | null;
}

export interface ANetComponentRequest {
  readonly id: ANetInstallableComponentId;
}

/**
 * 本机核心的状态（specs/anet-components.md「Local core」）：
 * - unsupported：本系统没有本机核心（macOS 之外）；
 * - not-included：本构建不携带本机核心；
 * - stopped：没有运行；
 * - starting：launchd 已启动核心，本机接口尚未应答；
 * - running：本机接口应答；
 * - failed：启动失败或核心异常退出，failure 给出原因；
 * - needs-permission：核心在运行，但缺少一项系统权限，permissions 给出是哪一项。
 */
export type ANetCoreState =
  | "unsupported"
  | "not-included"
  | "stopped"
  | "starting"
  | "running"
  | "failed"
  | "needs-permission";

/** 核心需要的系统权限：local-network（本地网络）、speech-recognition（语音识别）；未知标识原样保留。 */
export interface ANetCorePermission {
  readonly id: string;
  /** denied：已拒绝；not-determined：尚未询问；restricted：受系统限制；unknown：核心无法判断。 */
  readonly state: "denied" | "not-determined" | "restricted" | "unknown";
  /** 核心给出的说明（原文）；没有时为 null。 */
  readonly detail: string | null;
  /** 有对应的系统设置面板可以打开（openCorePermissionSettings）。 */
  readonly settings: boolean;
}

export interface ANetCoreStatus {
  readonly state: ANetCoreState;
  /** 运行中的核心报告的版本；未运行时为 null。 */
  readonly version: string | null;
  /** 本构建携带的核心版本；不携带为 null。 */
  readonly carriedVersion: string | null;
  /** 随包核心的位置（ANet One 应用程序包内）；不携带为 null。 */
  readonly location: string | null;
  /** 应答的核心的运行方式：background（ANet One 的后台核心）、menubar（独立的菜单栏应用）；未知为 null。 */
  readonly mode: "background" | "menubar" | null;
  /** 「关闭 ANet One 后本机服务继续运行」（缺省开启）。 */
  readonly keepRunning: boolean;
  /**
   * 本次运行中最近一次设置或操作失败的原因（原因码与补充信息，不含凭据）；之后成功即清除。状态为
   * failed 时是核心没有运行的原因；有核心应答时（例如迁移未完成、独立应用仍在运行）也可能有值。
   */
  readonly failure: { readonly code: string; readonly detail: string | null } | null;
  /** 需要本人处理的系统权限；没有时为空列表。 */
  readonly permissions: readonly ANetCorePermission[];
  /** /Applications 中仍有独立的 ANet Local 应用（迁移未完成）时为其位置，否则为 null。 */
  readonly standalone: string | null;
  /** 本次 ANet One 运行中最近一次有步骤的设置或操作（迁移的每一步都在这里）；没有时为 null。 */
  readonly lastRun: ANetCoreRun | null;
  /**
   * 迁移留下的之前版本（component-backups 中的独立应用与 secrets.json 副本）；没有时为 null。
   * 本人可以经 restoreStandalone 恢复它。
   */
  readonly backup: ANetCoreBackup | null;
  /** 本人恢复了之前的独立版本：ANet One 不再启动本机核心，直到本人选择再次使用（controlCore start）。 */
  readonly restored: boolean;
}

export interface ANetCoreBackup {
  /** 移入备份的时间（毫秒）；没有迁移记录时为 null。 */
  readonly movedAt: number | null;
  readonly version: string | null;
  /** 有 secrets.json 的副本（恢复时放回）。 */
  readonly secrets: boolean;
  /** 迁移前后的对照一致：备份保留到这个时间（毫秒）后删除；不一致或未知时为 null（一直保留）。 */
  readonly keepUntil: number | null;
}

export type ANetCoreAction = "start" | "stop" | "restart";

/** 一次本机核心的设置（启动时，含迁移）或本人的操作，及其逐步结果。 */
export interface ANetCoreRun {
  readonly action: "setup" | "restore" | ANetCoreAction;
  readonly outcome: "done" | "unchanged" | "failed";
  readonly steps: readonly ANetComponentStep[];
  readonly finishedAt: number;
}

/**
 * 本机核心操作的结果：done 已按要求改变；unchanged 无需改变（已在运行或已停止）；failed 某一步失败；
 * busy 另一个操作正在进行；unavailable 本系统或本构建没有本机核心。
 */
export interface ANetCoreActionResult {
  readonly action: ANetCoreAction | "restore";
  readonly outcome: "done" | "unchanged" | "failed" | "busy" | "unavailable";
  readonly steps: readonly ANetComponentStep[];
  /** 操作之后的状态。 */
  readonly core: ANetCoreStatus;
}

export interface IANetComponentsService extends IANetAgentConnectionOperations {
  /** 读取 manifest、已安装版本与运行状态；只读，不改变任何东西。 */
  getStatus(): Promise<ANetComponentsStatus>;
  /** 只读内存中的活动，供首次启动提示轮询。 */
  getActivity(): Promise<ANetComponentsActivityReply>;
  /** 未安装或已安装的版本更旧时安装随包版本；相同或更新的版本不动。 */
  install(request: ANetComponentRequest): Promise<ANetComponentActionResult>;
  /** 让已安装的组件与随包版本一致（文件不同则替换），并重做注册步骤；不替换更新的版本。 */
  repair(request: ANetComponentRequest): Promise<ANetComponentActionResult>;
  /** 卸载组件，数据保留；之后自动安装不再安装它。 */
  uninstall(request: ANetComponentRequest): Promise<ANetComponentActionResult>;
  /** 打开或关闭自动安装。 */
  setAutomatic(request: { readonly enabled: boolean }): Promise<{ readonly automatic: boolean }>;
  /** 启动、停止或重新启动本机核心（经 launchd 与核心自己的退出路径，从不向进程发送信号）。 */
  controlCore(request: { readonly action: ANetCoreAction }): Promise<ANetCoreActionResult>;
  /**
   * 「关闭 ANet One 后本机服务继续运行」：开启时 LaunchAgent 在登录时启动核心；关闭时只在 ANet One
   * 运行期间运行，ANet One 退出时经核心的本机接口请它退出。
   */
  setCoreKeepRunning(request: {
    readonly enabled: boolean;
  }): Promise<{ readonly keepRunning: boolean }>;
  /**
   * 恢复迁移之前的独立版本（本人确认之后）：停止本机核心、卸下并删除 LaunchAgent、放回 secrets.json 的
   * 副本与应用程序包、打开它并恢复它的登录项。之后 ANet One 不再启动本机核心，直到本人选择再次使用。
   */
  restoreStandalone(): Promise<ANetCoreActionResult>;
  /** 打开某项权限的系统设置面板（只接受已知的权限标识）。 */
  openCorePermissionSettings(request: {
    readonly permission: string;
  }): Promise<{ readonly opened: boolean }>;
}

export const IANetComponentsService = createServiceDescriptor<IANetComponentsService>(
  ServiceChannels.ANetComponents,
);
