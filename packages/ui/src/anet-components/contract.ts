import type { IANetComponentsService } from "@anet-one/services";

/** 界面层经本合同取得组件服务的数据类型，不直接依赖服务包。 */
export type {
  ANetComponentAction,
  ANetComponentActionResult,
  ANetComponentId,
  ANetComponentStatus,
  ANetComponentStep,
  ANetComponentsActivity,
  ANetComponentsActivityReply,
  ANetComponentsAvailability,
  ANetComponentsStatus,
  IANetComponentsService,
} from "@anet-one/services";

/**
 * anet-components 界面模块合同（specs/anet-components.md）：ANet 页的「组件」分区与首次启动提示。
 * 组件的事实由 Host 服务唯一持有；分区只保存打开期间的最近一次读取与操作结果。
 */
export interface ANetComponentsSectionProps {
  /** 本机 Host 的组件服务（useANetComponentsService 的返回值）。 */
  readonly service: IANetComponentsService;
  /** 分区可见：页面在前台且工作区可见。不可见时停止轮询。 */
  readonly active: boolean;
}

export interface ANetComponentsNoticeProps {
  readonly service: IANetComponentsService;
  /** 打开 ANet 页的「组件」分区（由挂载处提供导航）。 */
  readonly onOpenComponents: () => void;
}
