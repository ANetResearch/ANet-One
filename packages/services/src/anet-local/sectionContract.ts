import type {
  ANetLocalChanges,
  ANetLocalCardSettings,
  ANetLocalCardSettingsValues,
  ANetLocalDevices,
  ANetLocalDiagnostics,
  ANetLocalEngines,
  ANetLocalMemoryMatch,
  ANetLocalNode,
  ANetLocalOutcome,
  ANetLocalPairOffer,
  ANetLocalProviderId,
  ANetLocalProviders,
  ANetLocalRefusal,
  ANetLocalReply,
  ANetLocalStorage,
  ANetLocalUsageReport,
} from "./types.js";

/**
 * 本机核心服务（contract.ts 的 IANetLocalService）中设备、服务商、引擎、数据、诊断与变化通知的部分
 * （specs/anet-local-core-link.md「Devices section」至「Diagnostics section」）。按职责分成读取与修改两个
 * 接口；IANetLocalService 继承二者，对外只经 contract.ts 导出。
 */

/** 设备与配对的修改（Devices 分区）。 */
export type ANetLocalDeviceChange =
  /** 开放卡片的配对窗口，30–600 秒。 */
  | { readonly kind: "pairing-open"; readonly seconds: number }
  | { readonly kind: "pairing-close" }
  /** 核对卡片上的配对码之后确认或拒绝一次配对请求。 */
  | { readonly kind: "pairing-answer"; readonly session: string; readonly accept: boolean }
  /** 为一台手机创建一次性配对码（二维码），name 为这台手机在这台 Mac 上的名称（可为空）。 */
  | { readonly kind: "offer-create"; readonly name: string; readonly seconds?: number }
  | { readonly kind: "offer-withdraw"; readonly id: string }
  /** 改名：1–40 个字符。 */
  | { readonly kind: "rename"; readonly id: string; readonly name: string }
  /** 撤销设备：删除其请求密钥，节点的允许名单随后移除其 AID。 */
  | { readonly kind: "revoke"; readonly id: string }
  /** 「局域网唤醒卡片」。 */
  | { readonly kind: "wake-cards"; readonly enabled: boolean };

/** 卡片设置的修改：名称与设置项，只发送给出的部分。 */
export interface ANetLocalCardSettingsChange {
  readonly id: string;
  readonly name?: string;
  readonly settings?: Partial<ANetLocalCardSettingsValues>;
}

/**
 * 模型服务商的修改。key 只写：字符串设置密钥，null 删除密钥，省略不变。密钥只经本方法发往核心，
 * Host 不记录、不保存、不在应答或错误中返回它。
 */
export type ANetLocalProviderChange =
  | {
      readonly provider: "minimax";
      readonly key?: string | null;
      readonly chatModel?: string;
      readonly voice?: string;
    }
  | {
      readonly provider: "openai";
      readonly key?: string | null;
      readonly baseURL?: string;
      readonly model?: string;
    }
  | { readonly provider: "apple"; readonly voice: string };

/** 本机引擎的操作。 */
export type ANetLocalEngineChange =
  | { readonly engine: "intent" | "embedding"; readonly action: "start" | "stop" }
  | { readonly engine: "asr"; readonly action: "install" };

/** 个人记忆与文件的修改（Data 分区）。 */
export type ANetLocalStorageChange =
  | { readonly kind: "memory-add"; readonly text: string }
  | { readonly kind: "memory-delete"; readonly id: number }
  | { readonly kind: "recording-delete"; readonly cid: string };

/** 节点的启动、停止、重启与按设置同步。 */
export type ANetLocalNodeAction = "start" | "stop" | "restart" | "sync";

/** 一次服务商测试或记忆检索的结果：完成，或被核心拒绝。 */
export type ANetLocalCheckResult<T extends object> =
  | ({ readonly outcome: "done" } & T)
  | { readonly outcome: "refused"; readonly refusal: ANetLocalRefusal };

/** 设备、引擎、数据与诊断的读取，以及核心的变化通知。手机远程控制可以调用（ANET_LOCAL_READ_METHODS）。 */
export interface IANetLocalSectionReads {
  /** 本机引擎与检测到的 OpenAI 兼容服务。 */
  getEngines(): Promise<ANetLocalReply<{ readonly engines: ANetLocalEngines }>>;
  /** 已配对的设备、配对窗口与配对码。 */
  getDevices(): Promise<ANetLocalReply<{ readonly devices: ANetLocalDevices }>>;
  /** 一张卡片的设置；设备不存在或不是卡片时 card 为 null。 */
  getCardSettings(request: {
    readonly id: string;
  }): Promise<ANetLocalReply<{ readonly card: ANetLocalCardSettings | null }>>;
  /** 存储用量、最近的记忆与文件。 */
  getStorage(): Promise<ANetLocalReply<{ readonly storage: ANetLocalStorage }>>;
  /** 运行状态、访问策略、文件位置与权限。 */
  getDiagnostics(): Promise<ANetLocalReply<{ readonly diagnostics: ANetLocalDiagnostics }>>;
  /** 全部用量（1 小时至 90 天）。 */
  getUsage(request?: {
    readonly hours?: number;
  }): Promise<ANetLocalReply<{ readonly usage: ANetLocalUsageReport }>>;
  /**
   * 等待核心的变化（0.3.0 的 GET /api/changes 长轮询，至多约 20 秒）：since 为上次的 seq，省略时立即应答
   * 当前计数。较早的核心没有变化通知，changes 为 null，界面按固定间隔读取。
   */
  waitForChanges(request?: {
    readonly since?: number | null;
  }): Promise<ANetLocalReply<{ readonly changes: ANetLocalChanges | null }>>;
}

/** 设备与配对、卡片设置、服务商、引擎、数据与节点的修改。手机远程控制一律拒绝。 */
export interface IANetLocalSectionChanges {
  /**
   * 修改设备与配对；返回结果与核心的当前设备列表。创建配对码时 offer 为新配对码（带二维码），
   * 其他修改为 null。
   */
  changeDevices(change: ANetLocalDeviceChange): Promise<
    ANetLocalReply<{
      readonly result: ANetLocalOutcome;
      readonly devices: ANetLocalDevices;
      readonly offer: ANetLocalPairOffer | null;
    }>
  >;
  changeCardSettings(change: ANetLocalCardSettingsChange): Promise<
    ANetLocalReply<{
      readonly result: ANetLocalOutcome;
      readonly card: ANetLocalCardSettings | null;
    }>
  >;
  /** 修改服务商；返回结果与服务商的当前设置（不含密钥）。 */
  changeProvider(
    change: ANetLocalProviderChange,
  ): Promise<
    ANetLocalReply<{ readonly result: ANetLocalOutcome; readonly providers: ANetLocalProviders }>
  >;
  /** 以一句固定问题测试服务商（apple 为一句合成）。 */
  testProvider(request: { readonly provider: ANetLocalProviderId }): Promise<
    ANetLocalReply<{
      readonly result: ANetLocalCheckResult<{ readonly reply: string; readonly ms: number }>;
    }>
  >;
  changeEngine(
    change: ANetLocalEngineChange,
  ): Promise<
    ANetLocalReply<{ readonly result: ANetLocalOutcome; readonly engines: ANetLocalEngines }>
  >;
  changeStorage(
    change: ANetLocalStorageChange,
  ): Promise<
    ANetLocalReply<{ readonly result: ANetLocalOutcome; readonly storage: ANetLocalStorage }>
  >;
  /** 检索测试：按一句话检索个人记忆，不改变任何东西。 */
  searchMemory(request: { readonly query: string }): Promise<
    ANetLocalReply<{
      readonly result: ANetLocalCheckResult<{ readonly items: readonly ANetLocalMemoryMatch[] }>;
    }>
  >;
  changeNode(request: {
    readonly action: ANetLocalNodeAction;
  }): Promise<ANetLocalReply<{ readonly result: ANetLocalOutcome; readonly node: ANetLocalNode }>>;
}
