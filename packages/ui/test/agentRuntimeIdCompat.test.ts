import { describe, expect, it } from "vitest";
import { ANET_ONE_AGENT_PROVIDER, LEGACY_ANET_ONE_AGENT_RUNTIME_ID } from "@anet-one/shared";
import {
  LAST_SELECTED_AGENT_PROVIDER_STORAGE_KEY,
  persistLastSelectedAgentProvider,
  readLastSelectedAgentProvider,
} from "@/lib/anetOneProviderPreference.js";
import { filterSkillsForProvider } from "@/lib/skillSourceFilter.js";
import { resolveLegacyConversationModelValue } from "@/v4/telemetry/conversationPromptTelemetry.js";

/* 内置 Agent 运行时标识改名：界面侧读取的旧值（localStorage、旧运行时生成的技能 id、
   以运行时标识作 provider 的模型选择）按当前运行时处理，写入只用当前标识。 */
const LEGACY = LEGACY_ANET_ONE_AGENT_RUNTIME_ID;

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe("界面侧的运行时标识兼容", () => {
  it("localStorage 中的旧标识读为当前运行时，写回当前标识", () => {
    const storage = memoryStorage({ [LAST_SELECTED_AGENT_PROVIDER_STORAGE_KEY]: LEGACY });
    expect(readLastSelectedAgentProvider(storage)).toBe(ANET_ONE_AGENT_PROVIDER);
    persistLastSelectedAgentProvider(ANET_ONE_AGENT_PROVIDER, storage);
    expect(storage.getItem(LAST_SELECTED_AGENT_PROVIDER_STORAGE_KEY)).toBe(ANET_ONE_AGENT_PROVIDER);
    expect(readLastSelectedAgentProvider(storage)).toBe(ANET_ONE_AGENT_PROVIDER);
  });

  it("新旧运行时标识前缀的技能都归入 ANet One 技能", () => {
    const skills = [
      { id: `${LEGACY}:workspace:/repo/skill-a/SKILL.md`, path: "/repo/skill-a/SKILL.md" },
      {
        id: `${ANET_ONE_AGENT_PROVIDER}:user:/home/skill-b/SKILL.md`,
        path: "/home/skill-b/SKILL.md",
      },
      { id: "other:user:/home/skill-c/SKILL.md", path: "/home/skill-c/SKILL.md" },
    ];
    expect(
      filterSkillsForProvider(skills, ANET_ONE_AGENT_PROVIDER).map((skill) => skill.path),
    ).toEqual(["/repo/skill-a/SKILL.md", "/home/skill-b/SKILL.md"]);
  });

  it("以运行时标识作 provider 的模型选择按裸模型值处理", () => {
    for (const configProvider of [LEGACY, ANET_ONE_AGENT_PROVIDER]) {
      expect(resolveLegacyConversationModelValue({ configProvider, modelName: "model-a" })).toBe(
        "model-a",
      );
    }
  });
});
