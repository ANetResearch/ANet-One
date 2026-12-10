// 遥测中的 Provider 身份按运行时 ID 原样投影；只在事件构造处使用，禁止回流业务配置。
// 早期版本为对齐旧报表而把内置 Provider 改写为旧统计桶，那些 Provider 已随厂商服务一并移除，
// 这里不再改写任何身份。导出保持不变，事件构造方无需区分新旧路径。

export function legacyTelemetryProviderId(providerId: string): string {
  return providerId;
}

/** Provider 前缀与模型内部编码均保持原样。 */
export function legacyTelemetryModelValue(value: string): string {
  return value;
}

/** 对话事件完成归因后再投影，不改 request/child/seed 的原始事实。 */
export function legacyTelemetryModelFields(detail: Record<string, string>): Record<string, string> {
  return { ...detail };
}
