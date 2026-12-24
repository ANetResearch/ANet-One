import type { ReactNode } from "react";
import type { ANetInboxSessionRef, IANetInboxService } from "@anet-one/services";

/** 界面层经本合同取得 Inbox 服务的数据类型，不直接依赖服务包。 */
export type {
  ANetInboxComputer,
  ANetInboxComputerCheck,
  ANetInboxComputerRef,
  ANetInboxAsk,
  ANetInboxAskOutcome,
  ANetInboxAttention,
  ANetInboxDevice,
  ANetInboxGrant,
  ANetInboxIdentity,
  ANetInboxLogStoreStatus,
  ANetInboxOffline,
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
 * anet-link 模块合同：主导航「ANet」页（specs/anet-inbox-link.md）。
 * Shell 只负责入口与主视图切换；页面状态由 useANetInbox 唯一持有，界面不落盘（会话记录存储由 Host 持有）。
 */
export interface ANetPageProps {
  /** 本机 Host 的 ANet Inbox 服务（useANetInboxService 的返回值）。 */
  readonly service: IANetInboxService;
  /** 工作区可见：主视图为 ANet、未被设置页覆盖、所在标签页激活。窗口隐藏由页面自己判断。 */
  readonly active: boolean;
  /**
   * 手机远控：高风险请求只显示详情与「拒绝」，并说明可在电脑或本人设备上允许。
   * Host 对手机 attachment 同样拒绝这类回答；界面只是不提供无效操作。
   */
  readonly remoteControl?: boolean;
  /**
   * 概览之后的分区（扩展点）：服务与模型（anet-services 的 useANetLocalSections）、组件等由各自的
   * 模块提供，按数组顺序排在概览之后。没有分区时页面只显示概览，不显示分区切换。
   * 所选分区由本窗口的分区导航保存（requestANetPageOpen 可指定分区），本窗口没有该分区时显示概览。
   */
  readonly sections?: readonly ANetPageSection[];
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

/** ANet 页的一个分区。 */
export interface ANetPageSection {
  /** 稳定标识（"services"、"models"、"components" 等），用于选中状态、深链与 data-testid。 */
  readonly id: string;
  /** 分区标签（已本地化）。 */
  readonly label: string;
  /** 分区内容。active：页面可见、窗口可见且为当前分区；为 false 时分区应停止读取。 */
  readonly render: (active: boolean) => ReactNode;
}
