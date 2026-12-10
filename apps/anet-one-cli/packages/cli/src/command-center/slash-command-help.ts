import {
  BUILTIN_ANET_ONE_SLASH_COMMAND_HELP_ENTRIES,
  type BuiltinANetOneSlashCommandHelpEntry,
} from "@anet-one/shared";

export type SlashCommandHelpEntry = BuiltinANetOneSlashCommandHelpEntry;

/** The CLI offers no vendor sign-in; the shared catalogue may still list these entries. */
const UNSUPPORTED_CLI_SLASH_COMMAND_NAMES: ReadonlySet<string> = new Set(["login", "logout"]);

export const SLASH_COMMAND_HELP_ENTRIES: readonly SlashCommandHelpEntry[] =
  BUILTIN_ANET_ONE_SLASH_COMMAND_HELP_ENTRIES.filter(
    (entry) => !UNSUPPORTED_CLI_SLASH_COMMAND_NAMES.has(entry.name),
  );
