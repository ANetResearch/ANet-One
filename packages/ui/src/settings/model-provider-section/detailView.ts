/**
 * 模型供应商设置页右侧详情区显示什么。
 *
 * 首次启动没有任何供应商时，左栏为空、也就没有可选中的条目。上游总有厂商账号与套餐条目可选，
 * 详情区把“未选中”当作加载中；账号供应商移除后（0046、0047）这一状态不再结束，页面一直转圈。
 * 配置读完且没有供应商时直接给出预设与自定义入口，不依赖任何网络请求。
 */
export type ModelProviderDetailView =
  /** 用户点了“添加供应商”。 */
  | "template-picker"
  /** 配置已读完且没有任何供应商：直接列出预设与自定义入口。 */
  | "first-run-picker"
  /** 本机配置尚未读完，或已有供应商但选中项尚未落定（下一次渲染即选中第一个）。 */
  | "loading"
  | "provider";

export function resolveModelProviderDetailView(input: {
  /** 本机供应商配置是否已读完（Settings View 就绪）。 */
  readonly viewReady: boolean;
  readonly providerCount: number;
  readonly templatePickerOpen: boolean;
  readonly hasSelectedProvider: boolean;
}): ModelProviderDetailView {
  if (input.templatePickerOpen) return "template-picker";
  if (!input.viewReady) return "loading";
  if (input.providerCount === 0) return "first-run-picker";
  return input.hasSelectedProvider ? "provider" : "loading";
}
