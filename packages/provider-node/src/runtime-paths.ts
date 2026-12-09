export const ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE_ENV = "ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE";
export const ANET_ONE_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV =
  "ANET_ONE_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE";
export const ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE_ENV = "ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE";
export const PERSONAL_PROVIDER_CONFIG_FILE_NAME = "provider_config.json";

export interface NodeProviderRuntimePaths {
  readonly anetOneBuiltinFilePath: string;
  readonly personalFilePath: string;
}

export function createNodeProviderRuntimePathEnv(
  paths: NodeProviderRuntimePaths,
): Record<string, string> {
  return {
    [ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE_ENV]: paths.anetOneBuiltinFilePath,
    [ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE_ENV]: paths.personalFilePath,
  };
}

export function resolveNodeProviderRuntimePaths(
  env: Readonly<Record<string, string | undefined>>,
): NodeProviderRuntimePaths | null {
  const anetOneBuiltinFilePath = env[ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE_ENV]?.trim();
  const personalFilePath = env[ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE_ENV]?.trim();
  if (!anetOneBuiltinFilePath && !personalFilePath) return null;
  if (!anetOneBuiltinFilePath || !personalFilePath) {
    throw new Error("ANet One Built-in 与 Personal Provider Config 路径必须同时提供");
  }
  return Object.freeze({ anetOneBuiltinFilePath, personalFilePath });
}
