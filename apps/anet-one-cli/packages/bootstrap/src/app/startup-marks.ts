import type { ConfigResult } from "@anet-one/adapters/config";
import { discoverNodePlugins } from "@anet-one/adapters/plugins";
import type { AgentRuntimeConfig } from "@anet-one/core";
import type { Logger, McpServerConfig, PluginLoadOutcome } from "@anet-one/contracts";
import { resolvePluginSecretsPath, withPluginSecrets } from "../plugin-secrets.js";
import { resolveOfficialPluginRoots } from "./bundled-plugins.js";
import { DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS } from "./official-plugin-definitions.js";
import { getPluginStorageRoot } from "./paths.js";
import type { ANetOneAppOptions } from "./types.js";
import { filterVisualizeSkillRoots } from "./visualize-skill-gate.js";
import { resolveWorkspacePluginDiscovery } from "../workspace-plugin-trust/index.js";

export async function resolveStartupPlugins(input: {
  cliStorageRoot: string;
  configResult: ConfigResult;
  env?: NodeJS.ProcessEnv;
  logger?: Logger;
  options: Pick<
    ANetOneAppOptions,
    | "officialPluginRoots"
    | "pluginStorageRoot"
    | "pluginPreparation"
    | "pluginDiscovery"
    | "runtimeConfig"
    | "includeVisualize"
  >;
  workingDirectory: string;
}): Promise<PluginLoadOutcome> {
  const pluginStorageRoot =
    input.options.pluginStorageRoot ?? getPluginStorageRoot(input.cliStorageRoot);
  const resolve = async (): Promise<PluginLoadOutcome> => {
    // 会话运行时的 MCP 展开也要读到私有文件里的敏感值（与 resolveANetOnePlugins 同一叠加）。
    const secrets = await withPluginSecrets(
      input.configResult,
      resolvePluginSecretsPath(pluginStorageRoot),
      input.logger,
    );
    const outcome = await (
      input.options.pluginDiscovery
        ? input.options.pluginDiscovery.discoverPlugins.bind(input.options.pluginDiscovery)
        : discoverNodePlugins
    )(
      {
        workspaceIdentity: input.options.runtimeConfig?.memory?.workspaceIdentity,
        remoteSessionId: input.options.runtimeConfig?.remoteSessionId,
        config: secrets.configResult.config.plugins,
        env: input.env ?? process.env,
        officialPluginRoots: await resolveOfficialPluginRoots({
          preparation: input.options.pluginPreparation,
          extraRoots: input.options.officialPluginRoots,
          logger: input.logger,
          storageRoot: pluginStorageRoot,
          suppressedBuiltins: new Set(input.configResult.config.plugins.suppressedBuiltins),
        }),
        // defaultEnabled 的 official plugin (如 skill-creator) 只有在这里
        // 把名单传给 discoverNodePlugins 才会真正默认开启。CLI 子命令路径
        // (resolveANetOnePlugins) 和应用启动路径都要传，否则 `/skill skill-creator` 在会话里
        // 报 "Skill not found: skill-creator"，但 `anet-one plugins list` 却显示它是 enabled。
        officialPluginsEnabledByDefault: DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS,
        storageRoot: pluginStorageRoot,
        workingDirectory: input.workingDirectory,
        // 项目目录插件按会话启动时的信任记录准入；会话运行中新增的信任不热加载。
        workspacePlugins: await resolveWorkspacePluginDiscovery({
          configResult: secrets.configResult,
          env: input.env,
          logger: input.logger,
          workingDirectory: input.workingDirectory,
          workspaceIdentity: input.options.runtimeConfig?.memory?.workspaceIdentity,
        }),
      },
      { signal: input.options.pluginPreparation?.signal },
    );
    return secrets.diagnostics.length > 0
      ? { ...outcome, diagnostics: [...outcome.diagnostics, ...secrets.diagnostics] }
      : outcome;
  };
  const pluginOutcome = await (input.options.pluginPreparation
    ? input.options.pluginPreparation.resolvePlugins(resolve)
    : resolve());
  pluginOutcome.skillRoots = filterVisualizeSkillRoots(
    pluginOutcome.skillRoots,
    input.options.includeVisualize,
  );
  return pluginOutcome;
}

export function debugRuntimeConfigResolved(input: {
  configResult: ConfigResult;
  logger: Logger;
  runtimeConfig: AgentRuntimeConfig;
}): void {
  input.logger.debug("Runtime config resolved", {
    mode: input.runtimeConfig.mode,
    module: "bootstrap",
    permissionAllowedToolCount: input.configResult.config.permission.allowedTools.length,
    permissionDisallowedToolCount: input.configResult.config.permission.disallowedTools.length,
    permissionSourceEnv: input.configResult.sources.env,
    permissionSourceUserConfig: input.configResult.sources.user.loaded,
  });
}
