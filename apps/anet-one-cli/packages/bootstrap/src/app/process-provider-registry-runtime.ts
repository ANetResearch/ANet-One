import { resolveConfigServiceUrl, ANET_ONE_VERSION } from "@anet-one/shared";
import { dirname, join } from "node:path";
import {
  NodeModelSelectionConfigRepository,
  NodeProviderRegistryRuntime,
  resolveNodeProviderRuntimePaths,
  downloadANetOneBuiltinRelease,
  resolveANetOneBuiltinClientPlatform,
  ANET_ONE_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV,
  type ANetOneBuiltinRefreshEvent,
} from "@anet-one/provider-node";
import { readLegacyCliPersonalProviderConfig } from "./legacy-cli-personal-provider-config-importer.js";

export interface ProcessProviderRegistryRuntimeOptions {
  /** Standalone Prompt CLI / TUI 自己拥有旧配置的一次性导入与内置目录刷新。 */
  readonly standalone?: {
    readonly legacyCliUserConfigFilePath?: string;
    readonly request?: typeof fetch;
    readonly onBuiltinRefreshError?: (error: unknown) => void;
    readonly onBuiltinRefreshResult?: (event: ANetOneBuiltinRefreshEvent) => void;
  };
}

export async function startProcessProviderRegistryRuntime(
  env: Readonly<Record<string, string | undefined>>,
  options: ProcessProviderRegistryRuntimeOptions = {},
) {
  const paths = resolveNodeProviderRuntimePaths(env);
  if (!paths) {
    throw new Error("缺少进程 Provider Registry 的 ANet One Built-in / Personal Config 路径");
  }

  const bundledFile = options.standalone
    ? env[ANET_ONE_BUILTIN_PROVIDER_BUNDLED_CONFIG_FILE_ENV]?.trim()
    : undefined;
  // 内置模型目录只从产品配置服务刷新；未配置时只用随包目录，不建立刷新。
  const remoteRefresh = isBuiltinRemoteRefreshEnabled(env);
  const runtime = new NodeProviderRegistryRuntime({
    ...paths,
    ...(bundledFile
      ? {
          anetOneBuiltinFilePath: bundledFile,
          anetOneBuiltinActiveFilePath: paths.anetOneBuiltinFilePath,
          ...(remoteRefresh
            ? {
                anetOneBuiltinRemote: {
                  controlFilePath: join(
                    dirname(paths.anetOneBuiltinFilePath),
                    "anet-one-builtin-refresh.json",
                  ),
                  resolveEndpointKey: () => resolveConfigServiceUrl(env),
                  fetchRelease: (configServiceUrl, signal, { reuseUrl }) =>
                    downloadANetOneBuiltinRelease({
                      configServiceUrl,
                      signal,
                      appVersion: ANET_ONE_VERSION,
                      platform: resolveANetOneBuiltinClientPlatform(),
                      request: options.standalone?.request ?? globalThis.fetch,
                      ...(reuseUrl ? { reuseUrl } : {}),
                    }),
                  onRefreshResult: options.standalone?.onBuiltinRefreshResult,
                },
              }
            : {}),
        }
      : {}),
    onANetOneBuiltinRefreshError: options.standalone?.onBuiltinRefreshError,
    ...(options.standalone
      ? {
          importLegacy: () =>
            readLegacyCliPersonalProviderConfig({
              ...(options.standalone?.legacyCliUserConfigFilePath
                ? { filePath: options.standalone.legacyCliUserConfigFilePath }
                : {}),
            }),
        }
      : {}),
  });
  try {
    await runtime.start();
    const snapshot = runtime.registryService.getSnapshot()!;
    const modelSelectionConfigRepository = new NodeModelSelectionConfigRepository({
      personalRepository: runtime.personalRepository,
    });
    try {
      const configuredDefaultModelSelection = await modelSelectionConfigRepository.read();
      return Object.freeze({
        dispose() {
          modelSelectionConfigRepository.dispose();
          runtime.dispose();
        },
        runtime,
        snapshot,
        modelSelectionConfigRepository,
        configuredDefaultModelSelection,
      });
    } catch (error) {
      modelSelectionConfigRepository.dispose();
      throw error;
    }
  } catch (error) {
    runtime.dispose();
    throw error;
  }
}

/**
 * 是否从产品配置服务刷新内置模型目录：只有 ANET_ONE_CONFIG_SERVICE_URL 是 http(s) 地址时才刷新。
 * 目录与随包配置取 revision 较高者生效；未配置时不发请求，随包目录即最终目录。
 */
export function isBuiltinRemoteRefreshEnabled(
  env: Readonly<Record<string, string | undefined>>,
): boolean {
  return resolveConfigServiceUrl(env) !== "";
}
