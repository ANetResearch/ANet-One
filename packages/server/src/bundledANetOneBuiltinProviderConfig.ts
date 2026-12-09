import { materializeANetOneBuiltinProviderConfig } from "@anet-one/services/node";

declare const __ANET_ONE_BUILTIN_PROVIDER_CONFIG_JSON__: string | undefined;

export interface MaterializeBundledANetOneBuiltinProviderConfigOptions {
  readonly environmentConfigRoot: string;
  readonly content: string;
}

/** 返回构建时嵌入远端 Server 的 ANet One Built-in Provider Config。 */
export function readBundledANetOneBuiltinProviderConfig(): string {
  if (typeof __ANET_ONE_BUILTIN_PROVIDER_CONFIG_JSON__ !== "string") {
    throw new Error("当前构建未嵌入 ANet One Built-in Provider Config");
  }
  return __ANET_ONE_BUILTIN_PROVIDER_CONFIG_JSON__;
}

/**
 * 将 ANet One Built-in Config 原子物化到所属环境的固定资源副本。
 * 升级前退出旧进程；不保留按内容 hash 增长的历史文件。
 */
export async function materializeBundledANetOneBuiltinProviderConfig(
  options: MaterializeBundledANetOneBuiltinProviderConfigOptions,
): Promise<string> {
  return materializeANetOneBuiltinProviderConfig(options);
}
