import { homedir } from "node:os";
import type { IntegratedTerminalShellOption, SystemInfo } from "@anet-one/shared";
import type { WindowsGitBashDiscoveryOptions } from "@anet-one/shared/node";
import type { ISystemService } from "./system.js";
import { listIntegratedTerminalShellOptions } from "./integratedTerminalShells.js";

interface CreateSystemServiceOptions {
  env?: NodeJS.ProcessEnv;
  gitBashDiscovery?: Omit<WindowsGitBashDiscoveryOptions, "env" | "platform" | "isExecutable">;
  isExecutable?: WindowsGitBashDiscoveryOptions["isExecutable"];
  platform?: NodeJS.Platform;
}

export function createSystemService(options: CreateSystemServiceOptions = {}): ISystemService {
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;

  return {
    async info(): Promise<SystemInfo> {
      return { homedir: homedir(), platform: process.platform };
    },

    async listIntegratedTerminalShells(): Promise<IntegratedTerminalShellOption[]> {
      return listIntegratedTerminalShellOptions({
        env,
        gitBashDiscovery: options.gitBashDiscovery,
        isExecutable: options.isExecutable,
        platform,
      });
    },
  };
}
