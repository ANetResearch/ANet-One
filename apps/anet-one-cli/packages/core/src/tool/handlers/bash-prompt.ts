import { promptText, TOOL_BASH_PROMPT } from "@anet-one/shared/prompts";
import { FOREGROUND_SLEEP_MIN_SECONDS } from "./bash-semantics.js";

export function createBashProviderDescription(input: {
  defaultTimeoutMs: number;
  embeddedSearchEnabled?: boolean;
  maxTimeoutMs: number;
}): string {
  const avoidCommands = input.embeddedSearchEnabled
    ? "`cat`, `head`, `tail`, `sed`, `awk`, or `echo`"
    : "`find`, `grep`, `cat`, `head`, `tail`, `sed`, `awk`, or `echo`";

  return promptText(TOOL_BASH_PROMPT, {
    avoidCommands,
    defaultTimeoutMs: String(input.defaultTimeoutMs),
    maxTimeoutMs: String(input.maxTimeoutMs),
    foregroundSleepMinSeconds: String(FOREGROUND_SLEEP_MIN_SECONDS),
  });
}
