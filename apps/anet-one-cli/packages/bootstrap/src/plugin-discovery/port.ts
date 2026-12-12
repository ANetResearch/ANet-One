import type {
  PluginActivationStatus,
  PluginDiscoveryCandidate,
  PluginDiscoveryContext,
  PluginDiscoveryPort,
  SuggestPluginInstallOutput,
} from "@anet-one/contracts";
import { isDiscoverableOfficialPlugin } from "@anet-one/shared";
import {
  PLATFORM_PLUGIN_DISCOVERY_ABSENT_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_ALREADY_ENABLED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_DISABLED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_FORCED_REFRESH_FAILED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_INSTALLED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_INSTALLED_UNVERIFIED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_INSTALL_FAILED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_NEEDS_CONFIGURATION_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_NOT_DISCOVERABLE_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_NO_LONGER_AVAILABLE_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_READY_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_REFRESH_FAILED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_SKIPPED_BEFORE_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_STATE_CHANGED_PROMPT,
  PLATFORM_PLUGIN_DISCOVERY_USER_SKIPPED_PROMPT,
  promptText,
} from "@anet-one/shared/prompts";
import { searchPluginCatalog } from "./search.js";

export interface PluginDiscoveryDependencies {
  list(): PluginDiscoveryCandidate[] | Promise<PluginDiscoveryCandidate[]>;
  resolve(pluginId: string): Promise<PluginDiscoveryCandidate | undefined>;
  refresh(options: { force: boolean; signal: AbortSignal }): Promise<{ stale: boolean }>;
  apply(
    plugin: PluginDiscoveryCandidate,
    context: PluginDiscoveryContext,
  ): Promise<boolean>;
  confirm(
    plugin: PluginDiscoveryCandidate,
    reason: string,
    context: PluginDiscoveryContext,
  ): Promise<boolean>;
  activate?(pluginId: string, context: PluginDiscoveryContext, changed: boolean): Promise<PluginActivationStatus>;
  readSkipped?(): Promise<ReadonlyMap<string, string | undefined>>;
}
export function createPluginDiscoveryPort(deps: PluginDiscoveryDependencies): PluginDiscoveryPort {
  const skipped = new Map<string, string | undefined>();
  // 同一工具调用的重复派发复用结果；不同调用仍需各自用户确认。
  const operations = new Map<string, Promise<SuggestPluginInstallOutput>>();
  async function suggest(
    input: Parameters<PluginDiscoveryPort["suggest"]>[0],
    context: PluginDiscoveryContext,
  ): Promise<SuggestPluginInstallOutput> {
    const { pluginId } = input;
    const outcome = (
      status: SuggestPluginInstallOutput["status"],
      message: string,
    ): SuggestPluginInstallOutput => ({ pluginId, status, message });
    context.signal.throwIfAborted();
    if (!isDiscoverableOfficialPlugin(pluginId))
      return outcome("unavailable", promptText(PLATFORM_PLUGIN_DISCOVERY_NOT_DISCOVERABLE_PROMPT));
    const previous = skipped.has(pluginId) ? skipped : await deps.readSkipped?.();
    if (
      previous?.has(pluginId) &&
      !(input.reconsider === true && context.turnId && context.turnId !== previous.get(pluginId))
    ) {
      return outcome("skipped", promptText(PLATFORM_PLUGIN_DISCOVERY_SKIPPED_BEFORE_PROMPT));
    }
    let plugin = await deps.resolve(pluginId);
    if (!plugin) {
      const refreshed = await deps.refresh({ force: false, signal: context.signal });
      if (refreshed.stale)
        return outcome("unavailable", promptText(PLATFORM_PLUGIN_DISCOVERY_REFRESH_FAILED_PROMPT));
      plugin = await deps.resolve(pluginId);
    }
    if (!plugin) return outcome("unavailable", promptText(PLATFORM_PLUGIN_DISCOVERY_ABSENT_PROMPT));
    if (plugin.action === "none") {
      skipped.delete(pluginId);
      const activation = await activate(pluginId, context, false);
      return {
        ...outcome(
          "alreadyAvailable",
          promptText(PLATFORM_PLUGIN_DISCOVERY_ALREADY_ENABLED_PROMPT),
        ),
        activation,
      };
    }
    const accepted = await deps.confirm(plugin, input.reason, context);
    context.signal.throwIfAborted();
    if (!accepted) {
      skipped.set(pluginId, context.turnId);
      return outcome("skipped", promptText(PLATFORM_PLUGIN_DISCOVERY_USER_SKIPPED_PROMPT));
    }
    // 确认期间目录、安装态或 Workspace 覆盖可能变化；必须重新可信解析后才执行。
    const refreshed = await deps.refresh({ force: true, signal: context.signal });
    context.signal.throwIfAborted();
    if (refreshed.stale)
      return outcome(
        "unavailable",
        promptText(PLATFORM_PLUGIN_DISCOVERY_FORCED_REFRESH_FAILED_PROMPT),
      );
    const current = await deps.resolve(pluginId);
    if (!current)
      return outcome(
        "unavailable",
        promptText(PLATFORM_PLUGIN_DISCOVERY_NO_LONGER_AVAILABLE_PROMPT),
      );
    if (
      current.action !== "none" &&
      (current.action !== plugin.action || current.scope !== plugin.scope)
    ) {
      return outcome("unavailable", promptText(PLATFORM_PLUGIN_DISCOVERY_STATE_CHANGED_PROMPT));
    }
    let changed: boolean;
    try {
      changed = current.action !== "none" && await deps.apply(current, context);
    } catch (error) {
      context.signal.throwIfAborted();
      return outcome(
        "failed",
        error instanceof Error
          ? error.message
          : promptText(PLATFORM_PLUGIN_DISCOVERY_INSTALL_FAILED_PROMPT),
      );
    }
    const activation = await activate(pluginId, context, changed);
    skipped.delete(pluginId);
    return {
      ...outcome(
        !changed ? "alreadyAvailable" : current.action === "enable" ? "enabled" : "installed",
        activation === "ready"
          ? promptText(PLATFORM_PLUGIN_DISCOVERY_READY_PROMPT)
          : activation === "disabled"
            ? promptText(PLATFORM_PLUGIN_DISCOVERY_DISABLED_PROMPT)
            : activation === "needsConfiguration"
              ? promptText(PLATFORM_PLUGIN_DISCOVERY_NEEDS_CONFIGURATION_PROMPT)
              : changed && deps.activate
                ? // skill 与 MCP 目录已随安装记录热更，原先「本轮不要使用新能力」会误导模型放弃已可用的能力；
                  // 这里只报告安装结果，hooks 等仍由本轮结束后的自动重载生效，activation 保持 refreshRequired。
                  promptText(PLATFORM_PLUGIN_DISCOVERY_INSTALLED_PROMPT)
                : promptText(PLATFORM_PLUGIN_DISCOVERY_INSTALLED_UNVERIFIED_PROMPT),
      ),
      activation,
    };
  }
  async function activate(
    pluginId: string,
    context: PluginDiscoveryContext,
    changed: boolean,
  ): Promise<PluginActivationStatus> {
    if (!deps.activate) return "refreshRequired";
    try {
      return await deps.activate(pluginId, context, changed);
    } catch {
      return "failed";
    }
  }
  return {
    async search(input, context) {
      context.signal.throwIfAborted();
      const { stale } = await deps.refresh({ force: false, signal: context.signal });
      return searchPluginCatalog(await deps.list(), input, stale);
    },
    suggest(input, context) {
      const key = `${context.sessionId}:${context.toolCallId}`;
      const existing = operations.get(key);
      if (existing) return existing;
      const operation = suggest(input, context);
      operations.set(key, operation);
      // 工具结果由既有 Session 持久化；这里只保留有限数量的重复派发结果。
      if (operations.size > 128) operations.delete(operations.keys().next().value!);
      return operation;
    },
  };
}
