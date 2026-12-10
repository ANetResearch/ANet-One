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
  ANetLocalProvider,
  ANetLocalReply,
  ANetLocalScope,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
  ANetLocalTryResult,
} from "./types.js";

export type * from "./types.js";

/**
 * ANet Local 服务合同（specs/anet-local-core-link.md）。
 *
 * 服务的唯一承载者是本机核心 ANet Local：本服务在 Host 内经 Unix 套接字
 * `<ANet Local 目录>/run/api.sock` 调用核心的本机接口。核心是数据的唯一所有者：本服务不缓存、
 * 不持久化，每次调用都重新检查套接字；每次修改之后返回核心的当前值。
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
  /** 登录时启动：开启时同时让 ANet Local 登录时打开；关闭时只关闭模型的自动载入。 */
  | { readonly kind: "start-at-login"; readonly enabled: boolean }
  | { readonly kind: "source"; readonly source: ANetLocalModelSource };

/** 本机试用：以本机调用方（app）调用一项文字能力。 */
export interface ANetLocalTryRequest {
  /** llm.chat/1、text.summarize/1、intent.classify、text.embed/1。 */
  readonly capability: string;
  /** 去掉首尾空白后 1–4000 个字符。 */
  readonly text: string;
}

/** 本机试用支持的能力：输入为一段文字。其余能力（语音、图像、个人数据）只在 ANet Local 中试用。 */
export const ANET_LOCAL_TRY_CAPABILITIES = [
  "llm.chat/1",
  "text.summarize/1",
  "intent.classify",
  "text.embed/1",
] as const;

/** ANet Local 自己的设置页（模型服务商的密钥只在那里查看与修改）。 */
export type ANetLocalCorePage = "models" | "services";

export interface IANetLocalService {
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
  getProviders(): Promise<ANetLocalReply<{ readonly providers: readonly ANetLocalProvider[] }>>;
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
  /** 打开 ANet Local 自己的设置页。无界面运行的核心没有窗口，结果为 refused。 */
  openCorePage(request: {
    readonly page: ANetLocalCorePage;
  }): Promise<ANetLocalReply<{ readonly result: ANetLocalOutcome }>>;
}

/** 只读方法：手机远程控制只能调用这些方法（readOnly.ts）。 */
export const ANET_LOCAL_READ_METHODS = [
  "getCore",
  "getServices",
  "getServiceUsage",
  "getInference",
  "getNode",
  "getProviders",
] as const satisfies ReadonlyArray<keyof IANetLocalService>;

export const IANetLocalService = createServiceDescriptor<IANetLocalService>(
  ServiceChannels.ANetLocal,
);
