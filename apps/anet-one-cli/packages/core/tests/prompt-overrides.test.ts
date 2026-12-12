import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SESSION_ENTRY_PROMPT_SNAPSHOT,
  createSessionId,
  type ModelRequest,
  type ModelResult,
  type SessionEntryInfo,
} from "@anet-one/contracts";
import {
  definePrompt,
  promptText,
  setPromptOverrideSource,
  type PromptOverrideSource,
} from "@anet-one/shared/prompt-registry";
import { createPromptOverrideFileSource } from "@anet-one/shared/prompts/node";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import { createRecordingMessageStore } from "./runtime-output-token-continuation-test-helpers.js";
import type { ToolEntry } from "../src/tool/types.js";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import type { AgentRuntimeConfig } from "../src/runtime/types.js";
import type { PromptSnapshot } from "../src/runtime/helpers/prompt-snapshot.js";

/* Developer > Prompts (docs/anet/developer-mode.rst) in the agent: a saved override is read when
   the next request is built, tool contracts follow it, and a stored system-prompt snapshot is keyed
   by the overrides digest, so it is rebuilt when the set of overrides changes. */

const PROBE_PROMPT = definePrompt({
  id: "test.probe-tool",
  title: "Probe tool",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/tests/prompt-overrides.test.ts"],
  description: "A test tool description.",
  defaultText: "Probe default description.",
});

const done: ModelResult = {
  finishReason: "stop",
  text: "Done.",
  usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
};
let sessionId: ReturnType<typeof createSessionId>;
let store: ReturnType<typeof createStore>;
let requests: ModelRequest[];
const respond = vi.fn<(request: ModelRequest) => Promise<ModelResult>>();
const directories: string[] = [];

function createStore() {
  const recording = createRecordingMessageStore();
  const entries = new Map<string, SessionEntryInfo>();
  return Object.assign(recording, {
    entries,
    async saveSessionEntry(entry: SessionEntryInfo) {
      entries.set(entry.id, structuredClone(entry));
    },
    async sessionEntries(input: { sessionID: string; type?: string }) {
      return [...entries.values()].filter(
        (entry) =>
          entry.sessionID === input.sessionID && (!input.type || entry.type === input.type),
      );
    },
  });
}

function createRuntime(
  config: Partial<AgentRuntimeConfig> = {},
  sessionStore: ReturnType<typeof createStore> = store,
) {
  const runtime = createTestAgentRuntime(
    sessionId,
    {
      mode: "yolo",
      compact: { enabled: false },
      titleGeneration: { enabled: false },
      systemPrompt: "Rules v1",
      ...config,
    },
    {
      eventStore: createTestSessionEventStore(),
      sessionStore: sessionStore as never,
      modelFactory: createTestModelFactory({
        generateText: async (request) => {
          requests.push(structuredClone({ ...request, abortSignal: undefined }));
          return respond(request);
        },
      }),
    },
  );
  runtime.getToolRegistry().register(probeTool());
  return runtime;
}

/** A tool whose description is read through the registry, as the built-in tools do. */
function probeTool(): ToolEntry {
  return {
    inputSchema: { type: "object", properties: { value: { type: "string" } } },
    metadata: {
      name: "Probe",
      get description() {
        return promptText(PROBE_PROMPT);
      },
      concurrentSafe: true,
      destructive: false,
      needsApproval: false,
      readOnly: true,
      riskLevel: "low",
      sideEffectScope: "none",
    },
    handler: async () => "probed",
  } as ToolEntry;
}

async function resume(config: Partial<AgentRuntimeConfig> = {}) {
  const cold = createStore();
  await cold.createSession(await store.getSession(sessionId));
  cold.savedMessages.push(...structuredClone(store.savedMessages));
  cold.savedParts.push(...structuredClone(store.savedParts));
  for (const [id, entry] of store.entries) cold.entries.set(id, structuredClone(entry));
  const runtime = createRuntime(config, cold);
  await runtime.resumeFromStore();
  return { runtime, cold };
}

/** An in-memory override source; `set` changes the overrides as saving a file would. */
function memorySource() {
  const overrides = new Map<string, string>();
  const source: PromptOverrideSource = {
    read: (id) => overrides.get(id),
    digest: () => (overrides.size === 0 ? "" : JSON.stringify([...overrides.entries()].sort())),
    texts: () => [...overrides.values()],
  };
  setPromptOverrideSource(source);
  return overrides;
}

const systemText = (request: ModelRequest | undefined) =>
  (request?.messages ?? [])
    .filter((message) => message.role === "system")
    .map((message) => String(message.content))
    .join("");
const probeDescription = (request: ModelRequest | undefined) =>
  request?.tools?.find((tool) => tool.name === "Probe")?.description;
const snapshotOf = (value: ReturnType<typeof createStore>) =>
  [...value.entries.values()].find((entry) => entry.type === SESSION_ENTRY_PROMPT_SNAPSHOT)
    ?.data as PromptSnapshot | undefined;

beforeEach(() => {
  sessionId = createSessionId();
  store = createStore();
  requests = [];
  respond.mockReset().mockResolvedValue(done);
});

afterEach(() => {
  setPromptOverrideSource(undefined);
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

describe("prompt overrides in the agent", () => {
  it("sends a saved override from the next request, read from the override file", async () => {
    const directory = mkdtempSync(join(tmpdir(), "prompt-overrides-"));
    directories.push(directory);
    setPromptOverrideSource(
      createPromptOverrideFileSource({
        directory,
        knownIds: new Set([PROBE_PROMPT.id]),
        refreshIntervalMs: 0,
      }),
    );
    const runtime = createRuntime();
    await runtime.executeTurn("first");
    expect(probeDescription(requests.at(-1))).toBe("Probe default description.");

    writeFileSync(join(directory, `${PROBE_PROMPT.id}.md`), "Probe edited description.");
    await runtime.executeTurn("second");
    expect(probeDescription(requests.at(-1))).toBe("Probe edited description.");

    rmSync(join(directory, `${PROBE_PROMPT.id}.md`));
    await runtime.executeTurn("third");
    expect(probeDescription(requests.at(-1))).toBe("Probe default description.");
  });

  it("rebuilds the stored system prompt of a live session when the overrides change", async () => {
    const overrides = memorySource();
    const runtime = createRuntime();
    await runtime.executeTurn("first");
    expect(snapshotOf(store)?.promptOverrides).toBeUndefined();
    // New code text while the snapshot holds the old one: the snapshot is still sent.
    (runtime as unknown as AgentRuntimeInternal).config.systemPrompt = "Rules v2";
    await runtime.executeTurn("second");
    expect(systemText(requests.at(-1))).toContain("Rules v1");

    overrides.set(PROBE_PROMPT.id, "Probe edited description.");
    await runtime.executeTurn("third");
    // The digest changed: the system is assembled again and recorded with the new digest.
    expect(systemText(requests.at(-1))).toContain("Rules v2");
    expect(snapshotOf(store)?.promptOverrides).toBe(
      JSON.stringify([[PROBE_PROMPT.id, "Probe edited description."]]),
    );
    expect(probeDescription(requests.at(-1))).toBe("Probe edited description.");
  });

  it("keeps a resumed snapshot with the same digest and rebuilds one with another", async () => {
    const overrides = memorySource();
    overrides.set(PROBE_PROMPT.id, "Edited once.");
    await createRuntime().executeTurn("first");
    const recorded = snapshotOf(store);
    expect(recorded?.promptOverrides).toBeTruthy();

    // Same overrides on resume: the recorded system is sent unchanged.
    const { runtime: same } = await resume({ systemPrompt: "Rules v2" });
    await same.executeTurn("resumed");
    expect(systemText(requests.at(-1))).toContain("Rules v1");

    // Overrides changed between runs: rebuilt from the current builders and recorded again.
    overrides.set(PROBE_PROMPT.id, "Edited twice.");
    const { runtime: changed, cold } = await resume({ systemPrompt: "Rules v2" });
    await changed.executeTurn("resumed");
    expect(systemText(requests.at(-1))).toContain("Rules v2");
    expect(snapshotOf(cold)?.promptOverrides).not.toBe(recorded?.promptOverrides);

    // All overrides removed: a snapshot recorded with overrides no longer applies either.
    overrides.clear();
    store = cold;
    const { runtime: cleared, cold: clearedStore } = await resume({ systemPrompt: "Rules v3" });
    await cleared.executeTurn("resumed");
    expect(systemText(requests.at(-1))).toContain("Rules v3");
    expect(snapshotOf(clearedStore)?.promptOverrides).toBeUndefined();
  });

  it("does not treat a retired clause written back by an override as retired", async () => {
    const clause =
      "IMPORTANT: Assist with authorized security testing, defensive security, CTF challenges, and educational contexts.";
    const overrides = memorySource();
    overrides.set(PROBE_PROMPT.id, `Mine. ${clause}`);
    await createRuntime().executeTurn("first");
    const stored = snapshotOf(store)!;
    stored.system[0]!.content = `${String(stored.system[0]!.content)}\n\n${clause}`;

    const { runtime } = await resume({ systemPrompt: "Rules v2" });
    expect((runtime as unknown as AgentRuntimeInternal).promptSnapshot).toBeDefined();
    await runtime.executeTurn("resumed");
    expect(systemText(requests.at(-1))).toContain(clause);
    expect(systemText(requests.at(-1))).toContain("Rules v1");
  });
});
