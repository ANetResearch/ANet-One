/** 已下线的 Z.ai / BigModel 模板 ID；旧数据迁移与由这些模板创建的 Provider ID 仍沿用它们。 */
export const BUILTIN_PROVIDER_TEMPLATE_IDS = {
  zai: "zai-api",
  bigmodel: "bigmodel-api",
} as const;

/**
 * 已下线的 Z.ai / BigModel 官方模板（含 Coding Plan 与标准 API）。草稿模型迁移仍据此判定官方来源；
 * 模板下线并完成配置迁移后，已无 Provider 带这些模板 ID。
 */
export const OFFICIAL_PROVIDER_TEMPLATE_IDS: readonly string[] = [
  BUILTIN_PROVIDER_TEMPLATE_IDS.bigmodel,
  BUILTIN_PROVIDER_TEMPLATE_IDS.zai,
  "bigmodel-standard-api",
  "zai-standard-api",
];

/**
 * 已移除的 Highspeed 加速卡曾以隐藏账号 Provider（`account:<family>-highspeed-card`）写入单轮
 * Selection。旧会话消息、会话常驻选择、队列项与 Composer 最近选择仍可能带着这些 id；读取方据此
 * 跳过它们并退回会话普通选择，不让已不存在的 Provider 进入新的请求。
 */
const LEGACY_HIGHSPEED_PROVIDER_ID = /^account:[a-z]+-highspeed-card$/;

export function isLegacyHighspeedProviderId(providerId: string | undefined): boolean {
  return providerId !== undefined && LEGACY_HIGHSPEED_PROVIDER_ID.test(providerId);
}

/** 一个正式 Model 的连通性测试结果。 */
export type ModelConnectivityResult =
  | { readonly success: true }
  | {
      readonly success: false;
      readonly error: {
        readonly message: string;
        /** 设置连接测试边界已确认的资格失败；其他执行错误保留原消息。 */
        readonly code?: "provider-unavailable" | "model-unavailable";
      };
    };
