import type { ComponentType, ReactNode } from "react";
import type { ANetInboxSessionRef, IANetInboxService } from "@anet-one/services";

/** 界面层经本合同取得 Inbox 服务的数据类型，不直接依赖服务包。 */
export type {
  ANetInboxComputer,
  ANetInboxComputerAccept,
  ANetInboxComputerAcceptResult,
  ANetInboxComputerCheck,
  ANetInboxComputerRef,
  ANetInboxAsk,
  ANetInboxAskOutcome,
  ANetInboxAttention,
  ANetInboxDevice,
  ANetInboxDeviceRemoveResult,
  ANetInboxGrant,
  ANetInboxIdentity,
  ANetInboxLogStoreStatus,
  ANetInboxOffline,
  ANetInboxPairing,
  ANetInboxPairingResult,
  ANetInboxPanel,
  ANetInboxPermissionAnswer,
  ANetInboxRemoteTask,
  ANetInboxRouting,
  ANetInboxRoutingAgentRule,
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionDetail,
  ANetInboxSessionRef,
  ANetInboxSessionState,
  ANetInboxSessionTurn,
  ANetInboxTask,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
  ANetInboxTranscriptToolState,
  ANetRoutingClass,
  IANetInboxService,
} from "@anet-one/services";

/**
 * anet-link 模块合同：主导航「ANet」页（ia-spec 2.8）。Shell 只负责入口与主视图切换；页面状态由页面的
 * hook 持有，界面不落盘（会话记录存储由 Host 持有）。
 */
export interface ANetPageProps {
  /** 本机 Host 的 ANet Inbox 服务（useANetInboxService 的返回值）。 */
  readonly service: IANetInboxService;
  /** 工作区可见：主视图为 ANet、未被设置页覆盖、所在标签页激活。窗口隐藏由页面自己判断。 */
  readonly active: boolean;
  /**
   * 手机远控：页面只读（配对、移除、添加与开关不提供）。Host 对手机 attachment 同样拒绝这些修改；
   * 界面只是不提供无效操作。
   */
  readonly remoteControl?: boolean;
  /**
   * Extensions of the page provided by other modules: devices of the ANet local core and the ANet
   * Card pairing (anet-services), and the installation of ANet (anet-components). The prop keeps
   * its historical name; the page has no tabs any more (ia-spec 2.8.1).
   */
  readonly sections?: ANetPageExtensions;
}

/** Extensions of the ANet page (each absent where its module has no service). */
export interface ANetPageExtensions {
  /** Devices that the ANet local core knows, merged into Devices by device id (ia-spec 2.8.1). */
  readonly localDevices?: ANetPageLocalDevices;
  /**
   * Sets up ANet on a computer without ANet Inbox (ia-spec 2.8.4): installs the components and
   * resolves true when they were installed. Absent where the components service does not exist.
   */
  readonly setUp?: () => Promise<boolean>;
}

/** A device of the ANet local core, as the Devices section needs it. */
export interface ANetLocalDeviceSummary {
  /** The local core's id of the device. */
  readonly id: string;
  /** The device's node AID; "" when the core does not give it. */
  readonly aid: string;
  readonly kind: "card" | "phone" | "other";
  readonly name: string;
  readonly online: boolean;
  /** Unix seconds; null when never seen. */
  readonly lastSeen: number | null;
  /** When it was paired, Unix seconds; null when unknown. */
  readonly pairedAt: number | null;
}

/** What anet-services contributes to the ANet page. */
export interface ANetPageLocalDevices {
  /**
   * Reads the local core's devices while active and reports them (null while unknown, or when the
   * core does not answer). Renders nothing.
   */
  readonly Reader: ComponentType<{
    readonly active: boolean;
    readonly onDevices: (devices: readonly ANetLocalDeviceSummary[] | null) => void;
  }>;
  /** The controls of one local-core device in the detail panel: rename, card settings, revoke. */
  readonly renderDetail: (id: string) => ReactNode;
  /** The content of the ANet Card tab of Pair a device; null where cards cannot be paired. */
  readonly renderCardPairing: ((active: boolean) => ReactNode) | null;
}

/**
 * 任务目的地（specs/anet-inbox-link.md「Tasks destination」）：工作区导航中与 ANet 页同级的一项，列出
 * 本机与本人其他电脑上全部 Agent 的会话、任务与请求，右侧为所选会话的完整对话。
 */
export interface ANetTasksPageProps {
  /** 本机 Host 的 ANet Inbox 服务（useANetInboxService 的返回值）。 */
  readonly service: IANetInboxService;
  /** 工作区可见且主视图为任务。窗口隐藏由页面自己判断。 */
  readonly active: boolean;
  /** 手机远控：高风险请求只能拒绝（Host 对手机 attachment 同样拒绝）。 */
  readonly remoteControl?: boolean;
  /** 打开本机 ANet One 会话的对话（任务详情中「打开对话」）；不提供时不显示该操作。 */
  readonly onOpenSession?: (session: ANetInboxSessionRef) => void;
  /**
   * "two-pane" (default): the list and the detail. "detail": one task only, chosen from the sidebar
   * of the window (ia-spec 2.6.2); the list pane is not rendered.
   */
  readonly layout?: "detail" | "two-pane";
}
