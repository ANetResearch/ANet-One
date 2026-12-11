import type { IntegratedTerminalShellOption, SystemInfo } from "@anet-one/shared";
import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

export interface ISystemService {
  info(): Promise<SystemInfo>;
  listIntegratedTerminalShells(): Promise<IntegratedTerminalShellOption[]>;
}

export const ISystemService = createServiceDescriptor<ISystemService>(ServiceChannels.System);
