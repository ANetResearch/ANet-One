import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type {
  ANetLocalCallerClass,
  ANetLocalCore,
  ANetLocalInference,
  ANetLocalLimits,
  ANetLocalModelSource,
  ANetLocalNode,
  ANetLocalOutcome,
  ANetLocalProviders,
  ANetLocalReply,
  ANetLocalScope,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
  ANetLocalTryResult,
} from "./types.js";
import type { IANetLocalSectionChanges, IANetLocalSectionReads } from "./sectionContract.js";

export type {
  ANetLocalCardSettingsChange,
  ANetLocalCheckResult,
  ANetLocalDeviceChange,
  ANetLocalEngineChange,
  ANetLocalNodeAction,
  ANetLocalProviderChange,
  ANetLocalStorageChange,
  IANetLocalSectionChanges,
  IANetLocalSectionReads,
} from "./sectionContract.js";

export type * from "./types.js";

/**
 * 本机核心服务合同（specs/anet-local-core-link.md）。
 *
 * 服务的唯一承载者是本机核心（ANet One 在后台运行的内置部分，应用程序包内的 ANet Local.app）：
 * 本服务在 Host 内经 Unix 套接字 `~/.anet-local/run/api.sock` 调用核心的本机接口。核心是数据的唯一
 * 所有者：本服务不缓存、不持久化，每次调用都重新检查套接字；每次修改之后返回核心的当前值。
 */

/**
 * 对一项服务的修改。限频按类别写入（核心逐字段合并）；授权经核心的授权路由逐条添加、修改与撤销。
 */
export type ANetLocalServiceChange =
  | {
      readonly kind: "settings";
      readonly key: string;
      readonly enabled?: boolean;
      readonly scope?: ANetLocalScope;
      readonly engine?: string;
    }
  | {
      readonly kind: "limits";
      readonly key: string;
      readonly callerClass: ANetLocalCallerClass;
      /** 该类的四项限频；null 恢复缺省值。 */
      readonly limits: ANetLocalLimits | null;
    }
  | {
      readonly kind: "grant-add";
      readonly key: string;
      readonly aid: string;
      /** 去掉首尾空白后 0–60 个字符。 */
      readonly label: string;
      /** 到期时间，Unix 秒；不过期为 null。 */
      readonly expiresAt: number | null;
    }
  | {
      readonly kind: "grant-update";
      readonly key: string;
      readonly aid: string;
      readonly enabled?: boolean;
      readonly label?: string;
      readonly expiresAt?: number | null;
      /** 单独限频；null 恢复为类别限频。 */
      readonly limits?: ANetLocalLimits | null;
    }
  | { readonly kind: "grant-revoke"; readonly key: string; readonly aid: string };

/** 对本机大模型的操作。 */
export type ANetLocalInferenceChange =
  | { readonly kind: "start" }
  | { readonly kind: "stop" }
  /** 下载并安装模型（同时选为当前模型）。 */
  | { readonly kind: "install"; readonly model: string }
  /** 选择已安装的模型；正在运行的模型会先停止。 */
  | { readonly kind: "select"; readonly model: string }
  /**
   * 本机核心启动时载入所选模型（llm.autostart）。核心何时启动由 ANet One 的 LaunchAgent 决定
   * （「关闭 ANet One 后本机服务继续运行」），不在这里设置。
   */
  | { readonly kind: "autostart"; readonly enabled: boolean }
  | { readonly kind: "source"; readonly source: ANetLocalModelSource };

/** 本机试用：以本机调用方（app）调用一项文字能力。 */
export interface ANetLocalTryRequest {
  /** llm.chat/1、text.summarize/1、intent.classify、text.embed/1。 */
  readonly capability: string;
  /** 去掉首尾空白后 1–4000 个字符。 */
  readonly text: string;
}

/** 本机试用支持的能力：输入为一段文字。语音、图像与个人数据的能力由本人的设备调用。 */
export const ANET_LOCAL_TRY_CAPABILITIES = [
  "llm.chat/1",
  "text.summarize/1",
  "intent.classify",
  "text.embed/1",
] as const;

/**
 * 本机核心的服务：服务、本机大模型、服务商状态与节点（本接口），加上设备、引擎、数据、诊断与变化通知的
 * 读取（IANetLocalSectionReads）和修改（IANetLocalSectionChanges，见 sectionContract.ts）。
 */
export interface IANetLocalService extends IANetLocalSectionReads, IANetLocalSectionChanges {
  /** 核心版本与可用功能。 */
  getCore(): Promise<ANetLocalReply<{ readonly core: ANetLocalCore }>>;
  getServices(): Promise<ANetLocalReply<{ readonly services: readonly ANetLocalServiceEntry[] }>>;
  /** 一项服务按调用方的用量；核心没有该功能时 usage 为 null。 */
  getServiceUsage(request: {
    readonly key: string;
    readonly hours?: number;
  }): Promise<ANetLocalReply<{ readonly usage: ANetLocalServiceUsage | null }>>;
  getInference(): Promise<ANetLocalReply<{ readonly inference: ANetLocalInference }>>;
  getNode(): Promise<ANetLocalReply<{ readonly node: ANetLocalNode }>>;
  /** 服务商的非机密设置与是否已配置；密钥从不返回。 */
  getProviders(): Promise<ANetLocalReply<{ readonly providers: ANetLocalProviders }>>;
  /** 修改一项服务；返回结果与核心的当前服务列表。 */
  changeService(change: ANetLocalServiceChange): Promise<
    ANetLocalReply<{
      readonly result: ANetLocalOutcome;
      readonly services: readonly ANetLocalServiceEntry[];
    }>
  >;
  /** 操作本机大模型；返回结果与核心的当前状态。 */
  changeInference(
    change: ANetLocalInferenceChange,
  ): Promise<
    ANetLocalReply<{ readonly result: ANetLocalOutcome; readonly inference: ANetLocalInference }>
  >;
  /**
   * 运行节点初始化（重复运行不改变已就绪的部分）。尚未加入 hub 时 hub 一步为 needs_action，
   * 界面取得 hub 地址与节点名称后带上它们再次调用。返回每一步的结果与节点的当前状态；
   * ok 为全部步骤已就绪或本次完成。
   */
  setupNode(request?: ANetLocalSetupRequest): Promise<
    ANetLocalReply<{
      readonly result: ANetLocalOutcome;
      readonly ok: boolean;
      readonly steps: readonly ANetLocalSetupStep[];
      readonly node: ANetLocalNode;
    }>
  >;
  tryService(
    request: ANetLocalTryRequest,
  ): Promise<ANetLocalReply<{ readonly result: ANetLocalTryResult }>>;
}

/**
 * 只读方法：手机远程控制只能调用这些方法（readOnly.ts）。getDevices 对手机不含配对窗口与配对码；
 * 修改、配对、密钥、测试与检索都不在其中。
 */
export const ANET_LOCAL_READ_METHODS = [
  "getCore",
  "getServices",
  "getServiceUsage",
  "getInference",
  "getNode",
  "getProviders",
  "getEngines",
  "getDevices",
  "getCardSettings",
  "getStorage",
  "getDiagnostics",
  "getUsage",
  "waitForChanges",
] as const satisfies ReadonlyArray<keyof IANetLocalService>;

export const IANetLocalService = createServiceDescriptor<IANetLocalService>(
  ServiceChannels.ANetLocal,
);
