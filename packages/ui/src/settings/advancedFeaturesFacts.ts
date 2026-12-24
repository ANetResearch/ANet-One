import type { IServiceAccessor } from "@anet-one/services";
import {
  ANET_ONE_CUA_OFFICIAL_PLUGIN_ID,
  DEFAULT_BROWSER_USE_DEFAULT_BROWSER,
  type AppSettings,
} from "@anet-one/shared";
import type {
  AutomationConfiguration,
  ConnectionsConfiguration,
} from "@/advanced-features/index.js";
import { logger } from "@/logger.js";
import { isExpertAutomation } from "@/settings/automationExpertSchedule.js";

/** How long one probe may take before it counts as unreadable. */
const PROBE_TIMEOUT_MS = 20_000;

export interface AdvancedFeaturesFacts {
  readonly connections: ConnectionsConfiguration;
  readonly automation: AutomationConfiguration;
}

/**
 * Runs one probe. A probe that fails or does not answer in time reads as configured: the migration
 * of an existing installation must never hide a surface that may be in use (ia-spec 0, item 8).
 */
async function probe(name: string, read: () => Promise<boolean>): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      read(),
      new Promise<boolean>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), PROBE_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    logger.warn("[advanced-features] migration fact unreadable; counted as configured", {
      probe: name,
      error: error instanceof Error ? error.message : String(error),
    });
    return true;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Facts that the settings file alone answers. */
export function settingsFactsOf(settings: Partial<AppSettings>): {
  readonly remoteHost: boolean;
  readonly browserControl: boolean;
} {
  return {
    remoteHost:
      (settings.connectionProfiles?.length ?? 0) > 0 || (settings.sourceServers?.length ?? 0) > 0,
    // Browser control is on by default; it counts as configured when its options were changed.
    browserControl:
      (settings.browserUseDefaultBrowser !== undefined &&
        settings.browserUseDefaultBrowser !== DEFAULT_BROWSER_USE_DEFAULT_BROWSER) ||
      settings.embeddedBrowserAllowInsecureCertificates === true,
  };
}

/**
 * Reads what rules A and C of the migration need (ia-spec 2.10.4) from this computer's Host: MCP
 * servers, hooks and commands of the user directory, remote hosts, data sync, browser and computer
 * control, and the automations with an agent-created or custom cron schedule. A service that the
 * Host does not provide reads as not configured.
 */
export async function collectAdvancedFeaturesFacts(params: {
  readonly services: IServiceAccessor;
  readonly settings: Partial<AppSettings>;
  /** Dynamic workflows is not Off (the effective mode after the build's default). */
  readonly dynamicWorkflowsOn: boolean;
}): Promise<AdvancedFeaturesFacts> {
  const { services, settings } = params;
  const fromSettings = settingsFactsOf(settings);
  const homedir = probeHome(services);
  const [mcpServer, hook, command, dataSync, computerControl, agentOrCronSchedule] =
    await Promise.all([
      probe("mcp", async () => {
        const result = await services.mcpSyncService.loadMcpFromUserDirectory();
        return result.servers.length > 0;
      }),
      probe("hooks", async () => {
        const workspacePath = await homedir;
        const result = await services.hooksService.loadHooks({ workspacePath, scope: "user" });
        return result.hooks.length > 0;
      }),
      probe("commands", async () => {
        const result = await services.commandsService.list({});
        return result.userCommands.length > 0;
      }),
      probe("data-sync", async () => {
        const service = services.deviceSyncStateService;
        if (!service) return false;
        return Object.keys(await service.getDeviceSyncStates()).length > 0;
      }),
      probe("computer-control", async () => {
        const workspacePath = await homedir;
        const list = await services.pluginManagementService.listPlugins({
          workspacePath,
          configScope: "user",
        });
        return list.plugins.some(
          (plugin) => plugin.id === ANET_ONE_CUA_OFFICIAL_PLUGIN_ID && plugin.enabled === true,
        );
      }),
      probe("automations", async () => {
        const automations = await services.anetOneAgentService.listAllAutomations();
        return automations.some(isExpertAutomation);
      }),
    ]);
  return {
    connections: {
      mcpServer,
      hook,
      command,
      remoteHost: fromSettings.remoteHost,
      dataSync,
      browserControl: fromSettings.browserControl,
      computerControl,
    },
    automation: { dynamicWorkflowsOn: params.dynamicWorkflowsOn, agentOrCronSchedule },
  };
}

function probeHome(services: IServiceAccessor): Promise<string> {
  const home = services.systemService.info().then((info) => info.homedir);
  // The probes that need it report their own failure; this copy only avoids an unhandled rejection.
  home.catch(() => undefined);
  return home;
}
