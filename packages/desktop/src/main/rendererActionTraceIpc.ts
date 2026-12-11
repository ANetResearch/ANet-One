import { BrowserWindow, ipcMain } from "electron";
import {
  DISABLED_RENDERER_ACTION_TRACE_CONFIG,
  PlatformChannels,
  type RendererActionTraceConfigV1,
} from "@anet-one/shared";
import type { RendererActionTraceRollout } from "./rendererActionTraceRollout.js";

const RENDERER_ACTION_TRACE_REFRESH_INTERVAL_MS = 60_000;

export function registerRendererActionTraceIpc(options: {
  rollout: RendererActionTraceRollout;
  env?: Record<string, string | undefined>;
  logger: {
    debug(...args: unknown[]): void;
    warn(...args: unknown[]): void;
  };
}): () => void {
  let lastConfig = resolveRuntimeConfig(options.rollout.getSnapshot(), options.env ?? process.env);

  const refresh = async (): Promise<RendererActionTraceConfigV1> => {
    const next = resolveRuntimeConfig(await options.rollout.refresh(), options.env ?? process.env);
    if (JSON.stringify(next) !== JSON.stringify(lastConfig)) {
      lastConfig = next;
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send(PlatformChannels.RendererActionTraceConfigChanged, next);
        }
      }
    }
    return next;
  };

  ipcMain.handle(PlatformChannels.GetRendererActionTraceConfig, refresh);

  const refreshTimer = setInterval(() => {
    void refresh().catch((error) => {
      options.logger.debug("[renderer-action-trace] refresh failed", { error });
    });
  }, RENDERER_ACTION_TRACE_REFRESH_INTERVAL_MS);
  refreshTimer.unref();

  return () => {
    clearInterval(refreshTimer);
    ipcMain.removeHandler(PlatformChannels.GetRendererActionTraceConfig);
  };
}

export function resolveRuntimeConfig(
  config: RendererActionTraceConfigV1,
  env: Record<string, string | undefined>,
): RendererActionTraceConfigV1 {
  if (isTruthy(env.ANET_ONE_LOCAL_TTFT_ENABLED)) config = { ...config, localTtftEnabled: true };
  if (!isTruthy(env.ANET_ONE_RENDERER_ACTION_TRACE_ENABLED)) return config;
  return {
    ...config,
    enabled: true,
    sampleRatio: 1,
    enabledGroups: ["core", "settings"],
    configVersion: "local-explicit",
  } as RendererActionTraceConfigV1;
}

export function disabledRendererActionTraceConfig(): RendererActionTraceConfigV1 {
  return { ...DISABLED_RENDERER_ACTION_TRACE_CONFIG };
}

function isTruthy(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on";
}
