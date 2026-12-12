/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the messages of the SuggestPluginInstall tool result, which tell the model what happened to a
 * suggested official plugin and whether to recommend it again.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same port must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PluginDiscoveryCandidate, PluginDiscoveryContext } from "@anet-one/contracts";
import { describe, expect, it } from "vitest";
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
  defaultPromptText,
} from "@anet-one/shared/prompts";
import {
  createPluginDiscoveryPort,
  type PluginDiscoveryDependencies,
} from "../src/plugin-discovery/port.js";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-plugin-discovery.json",
);

const pluginId = "mail@anet-one-plugins-official";
const candidate: PluginDiscoveryCandidate = {
  pluginId,
  name: "mail",
  description: "Search email messages",
  installed: false,
  enabled: false,
  action: "install",
  scope: "user",
};
const context = (): PluginDiscoveryContext => ({
  sessionId: "session",
  toolCallId: "tool",
  traceId: "trace",
  turnId: "turn",
  signal: new AbortController().signal,
});

async function suggest(
  overrides: Partial<PluginDiscoveryDependencies>,
  id = pluginId,
): Promise<string> {
  const deps: PluginDiscoveryDependencies = {
    list: () => [candidate],
    resolve: async () => candidate,
    refresh: async () => ({ stale: false }),
    apply: async () => true,
    confirm: async () => true,
    ...overrides,
  };
  const output = await createPluginDiscoveryPort(deps).suggest(
    { pluginId: id, reason: "Read the inbox" } as never,
    context(),
  );
  return `${output.status}: ${output.message}`;
}

function sequence<T>(...values: T[]): () => Promise<T> {
  let index = 0;
  return async () => values[Math.min(index++, values.length - 1)]!;
}

async function collect(): Promise<Record<string, string>> {
  return {
    notDiscoverable: await suggest({}, "mail@personal"),
    previouslySkipped: await suggest({
      readSkipped: async () => new Map([[pluginId, "earlier-turn"]]),
    }),
    refreshStale: await suggest({
      resolve: async () => undefined,
      refresh: async () => ({ stale: true }),
    }),
    absent: await suggest({ resolve: async () => undefined }),
    alreadyEnabled: await suggest({ resolve: async () => ({ ...candidate, action: "none" }) }),
    userSkipped: await suggest({ confirm: async () => false }),
    forcedRefreshStale: await suggest({
      refresh: async (options) => ({ stale: options.force }),
    }),
    noLongerAvailable: await suggest({
      resolve: sequence<PluginDiscoveryCandidate | undefined>(candidate, undefined),
    }),
    stateChanged: await suggest({
      resolve: sequence<PluginDiscoveryCandidate | undefined>(candidate, {
        ...candidate,
        action: "enable",
      }),
    }),
    applyFailedUnknown: await suggest({
      apply: async () => {
        throw "boom";
      },
    }),
    ready: await suggest({ activate: async () => "ready" }),
    disabled: await suggest({ activate: async () => "disabled" }),
    needsConfiguration: await suggest({ activate: async () => "needsConfiguration" }),
    installedRefreshRequired: await suggest({ activate: async () => "refreshRequired" }),
    installedUnverified: await suggest({}),
    unchangedUnverified: await suggest({ apply: async () => false }),
  };
}

describe("prompt registry (platform): plugin discovery golden texts", () => {
  it("produces the same bytes as before the migration", async () => {
    const actual = await collect();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1" && !existsSync(FIXTURE)) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, `${JSON.stringify(actual, null, 2)}\n`);
    }
    const expected = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });

  it("registers each message with a default equal to the fixture", () => {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    const cases = [
      ["notDiscoverable", PLATFORM_PLUGIN_DISCOVERY_NOT_DISCOVERABLE_PROMPT],
      ["previouslySkipped", PLATFORM_PLUGIN_DISCOVERY_SKIPPED_BEFORE_PROMPT],
      ["refreshStale", PLATFORM_PLUGIN_DISCOVERY_REFRESH_FAILED_PROMPT],
      ["absent", PLATFORM_PLUGIN_DISCOVERY_ABSENT_PROMPT],
      ["alreadyEnabled", PLATFORM_PLUGIN_DISCOVERY_ALREADY_ENABLED_PROMPT],
      ["userSkipped", PLATFORM_PLUGIN_DISCOVERY_USER_SKIPPED_PROMPT],
      ["forcedRefreshStale", PLATFORM_PLUGIN_DISCOVERY_FORCED_REFRESH_FAILED_PROMPT],
      ["noLongerAvailable", PLATFORM_PLUGIN_DISCOVERY_NO_LONGER_AVAILABLE_PROMPT],
      ["stateChanged", PLATFORM_PLUGIN_DISCOVERY_STATE_CHANGED_PROMPT],
      ["applyFailedUnknown", PLATFORM_PLUGIN_DISCOVERY_INSTALL_FAILED_PROMPT],
      ["ready", PLATFORM_PLUGIN_DISCOVERY_READY_PROMPT],
      ["disabled", PLATFORM_PLUGIN_DISCOVERY_DISABLED_PROMPT],
      ["needsConfiguration", PLATFORM_PLUGIN_DISCOVERY_NEEDS_CONFIGURATION_PROMPT],
      ["installedRefreshRequired", PLATFORM_PLUGIN_DISCOVERY_INSTALLED_PROMPT],
      ["installedUnverified", PLATFORM_PLUGIN_DISCOVERY_INSTALLED_UNVERIFIED_PROMPT],
    ] as const;
    for (const [key, definition] of cases) {
      expect(fixture[key]!.slice(fixture[key]!.indexOf(": ") + 2)).toBe(
        defaultPromptText(definition),
      );
    }
  });
});
