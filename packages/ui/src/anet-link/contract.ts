import type { IANetInboxService } from "@anet-one/services";

/** 界面层经本合同取得 Inbox 服务的数据类型，不直接依赖服务包。 */
export type {
  ANetInboxAsk,
  ANetInboxDevice,
  ANetInboxIdentity,
  ANetInboxOffline,
  ANetInboxPanel,
  ANetInboxPermissionAnswer,
  IANetInboxService,
} from "@anet-one/services";

/**
 * anet-link 模块合同：主导航「ANet」页（specs/anet-inbox-link.md）。
 * Shell 只负责入口与主视图切换；页面状态由 useANetInbox 唯一持有，Inbox 数据不落盘。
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
}
