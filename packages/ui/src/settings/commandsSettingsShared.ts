import {
  ANET_ONE_AGENT_PROVIDER,
  ANET_ONE_COMMAND_AGENT_SOURCES,
  type ANetOneProvider,
  type CommandAgentSource,
} from "@anet-one/shared";

export const COMMAND_AGENT_SOURCES = [
  ...ANET_ONE_COMMAND_AGENT_SOURCES,
] as const satisfies readonly CommandAgentSource[];

export const COMMAND_AGENT_SOURCE_META: Record<
  CommandAgentSource,
  {
    labelId: string;
    provider: ANetOneProvider;
    pathHint: string;
  }
> = {
  anetOneAgent: {
    labelId: "settings.commands.source.anetOneAgent",
    pathHint: "~/.anet-one/commands",
    provider: ANET_ONE_AGENT_PROVIDER,
  },
};
