import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * ANet 组件服务合同（specs/anet-components.md）。
 *
 * ANet One 随包携带 anet 守护进程、ANet Inbox 与 ANet Local（manifest 记录版本与 SHA-256），
 * 由桌面本机 Host 安装到本人的目录：首次启动自动安装或升级，「组件」分区可安装、修复、卸载。
 * 已安装组件的事实只读磁盘与进程表；本服务只持久化两项本人选择（自动安装开关、本人卸载过的组件）。
 */

/** 组件标识，也是 manifest 中的 id。 */
export type ANetComponentId = "anet" | "anet-inbox" | "anet-local";

/** 安装顺序：守护进程，ANet Local（Mac 上节点配置的写入方），最后是 ANet Inbox。 */
export const ANET_COMPONENT_IDS: readonly ANetComponentId[] = ["anet", "anet-local", "anet-inbox"];

/** binary：单个可执行文件；app：macOS 应用程序包。 */
export type ANetComponentKind = "binary" | "app";

/**
 * 本构建是否携带组件：
 * - available：manifest 中有本系统的组件；
 * - not-included：本构建不携带组件（无 manifest，或其中没有本系统的组件）；
 * - unsupported：本系统不安装组件（Windows）；
 * - invalid：manifest 无法读取或格式不符，detail 给出原因。
 */
export type ANetComponentsAvailability = "available" | "not-included" | "unsupported" | "invalid";

/** 已安装版本相对随包版本：same、older（可升级）、newer（不替换）、unknown（读不到版本）。 */
export type ANetComponentComparison = "same" | "older" | "newer" | "unknown";

export interface ANetComponentStatus {
  readonly id: ANetComponentId;
  readonly kind: ANetComponentKind;
  /** false：本系统不提供该组件（ANet Local 只在 macOS 上）。 */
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

/** 一次操作中的步骤。 */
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
  | "remember-choice";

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
  readonly id: ANetComponentId;
  readonly action: ANetComponentAction;
  readonly outcome: "done" | "unchanged" | "failed" | "busy" | "unavailable";
  readonly steps: readonly ANetComponentStep[];
}

export interface ANetComponentsActivityItem {
  readonly id: ANetComponentId;
  readonly action: ANetComponentAction;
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
  /** 固定三项，按安装顺序。 */
  readonly components: readonly ANetComponentStatus[];
  readonly activity: ANetComponentsActivity | null;
}

export interface ANetComponentRequest {
  readonly id: ANetComponentId;
}

export interface IANetComponentsService {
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
}

export const IANetComponentsService = createServiceDescriptor<IANetComponentsService>(
  ServiceChannels.ANetComponents,
);
