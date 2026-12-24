import type { PromptEntryView } from "@anet-one/shared/prompt-registry";
import type { SkillSummary } from "@anet-one/shared";
import { describe, expect, it, vi } from "vitest";
import { DEVELOPER_MODE_RISK_MESSAGE_IDS } from "@/settings/developer/DeveloperModeSection.js";
import { developerMessagesEnUS } from "@/settings/developer/messages/en-US.js";
import { developerMessagesEsES } from "@/settings/developer/messages/es-ES.js";
import { developerMessagesHiIN } from "@/settings/developer/messages/hi-IN.js";
import { developerMessagesIdID } from "@/settings/developer/messages/id-ID.js";
import { developerMessagesJaJP } from "@/settings/developer/messages/ja-JP.js";
import { developerMessagesKoKR } from "@/settings/developer/messages/ko-KR.js";
import { developerMessagesPtBR } from "@/settings/developer/messages/pt-BR.js";
import { developerMessagesRuRU } from "@/settings/developer/messages/ru-RU.js";
import { developerMessagesTrTR } from "@/settings/developer/messages/tr-TR.js";
import { developerMessagesZhCN } from "@/settings/developer/messages/zh-CN.js";
import {
  PROMPT_ENTRY_STATE_MESSAGE_IDS,
  applyDeveloperModeOff,
  bundledSkills,
  checkPromptDraft,
  groupPromptEntries,
  promptComponentMessageId,
  promptEntryState,
} from "@/settings/developer/promptsPageModel.js";
import {
  createSettingsPageConfig,
  isSettingsSectionAvailable,
} from "@/settings/settingsPageConfig.js";
import { SETTINGS_SEARCH_ITEMS } from "@/settings-search/settingsSearchIndex.js";

/* Developer mode and Settings > Developer > Prompts (docs/anet/developer-mode.rst): the page is
   shown only on the desktop while developer mode is on, turning it off keeps the overrides unless
   asked, the page model, and the copy in ten languages. */

const LOCALES: Record<string, Record<string, string>> = {
  "es-ES": developerMessagesEsES,
  "hi-IN": developerMessagesHiIN,
  "id-ID": developerMessagesIdID,
  "ja-JP": developerMessagesJaJP,
  "ko-KR": developerMessagesKoKR,
  "pt-BR": developerMessagesPtBR,
  "ru-RU": developerMessagesRuRU,
  "tr-TR": developerMessagesTrTR,
  "zh-CN": developerMessagesZhCN,
};

function entry(partial: Partial<PromptEntryView> & { id: string }): PromptEntryView {
  return {
    title: partial.id,
    component: "system",
    usedIn: ["x.ts"],
    description: "d",
    placeholders: [],
    defaultText: "default",
    ...partial,
  };
}

function argumentNames(message: string): string[] {
  return [...message.matchAll(/\{(\w+)(?:,|\})/g)].map((match) => match[1]!).sort();
}

describe("Settings navigation", () => {
  it("shows Developer > Prompts only on the desktop while developer mode is on", () => {
    // Developer tools (the developer-mode switch) is always listed on the desktop (ia-spec 2.9.2).
    const hidden = createSettingsPageConfig({ isDesktop: true });
    expect(hidden.settingsSections.some((section) => section.id === "developerPrompts")).toBe(
      false,
    );
    expect(
      hidden.settingsSectionGroups
        .find((group) => group.id === "developer")
        ?.sections.map((section) => section.id),
    ).toEqual(["developerTools"]);

    const shown = createSettingsPageConfig({ isDesktop: true, developerMode: true });
    const group = shown.settingsSectionGroups.find((candidate) => candidate.id === "developer");
    expect(group?.titleId).toBe("settingsNav.group.developer");
    expect(group?.sections.map((section) => section.id)).toEqual([
      "developerTools",
      "developerPrompts",
    ]);

    const phone = createSettingsPageConfig({ isDesktop: false, developerMode: true });
    expect(phone.settingsSections.some((section) => section.id === "developerPrompts")).toBe(false);
    expect(phone.settingsSectionGroups.some((candidate) => candidate.id === "developer")).toBe(
      false,
    );
    expect(isSettingsSectionAvailable("developerPrompts", false)).toBe(false);
    expect(isSettingsSectionAvailable("developerPrompts", true)).toBe(true);
    expect(isSettingsSectionAvailable("developerTools", false)).toBe(false);
  });

  it("makes the switch searchable on the desktop only, on Developer tools", () => {
    const item = SETTINGS_SEARCH_ITEMS.find(
      (candidate) => candidate.id === "settings.developer.mode.title",
    );
    expect(item).toMatchObject({ section: "developerTools", visibility: "desktop" });
  });
});

describe("turning developer mode off", () => {
  it("keeps the overrides unless all defaults are restored", async () => {
    const saveSwitch = vi.fn(async () => undefined);
    const restoreAll = vi.fn(async () => ({ ok: true }));
    expect(await applyDeveloperModeOff({ saveSwitch, restoreAll, restoreDefaults: false })).toEqual(
      { switched: true, restored: true },
    );
    expect(saveSwitch).toHaveBeenCalledWith(false);
    expect(restoreAll).not.toHaveBeenCalled();

    expect(await applyDeveloperModeOff({ saveSwitch, restoreAll, restoreDefaults: true })).toEqual({
      switched: true,
      restored: true,
    });
    expect(restoreAll).toHaveBeenCalledTimes(1);
  });

  it("does not delete overrides when the switch could not be saved, and reports a failed restore", async () => {
    const restoreAll = vi.fn(async () => ({ ok: true }));
    expect(
      await applyDeveloperModeOff({
        saveSwitch: async () => {
          throw new Error("refused");
        },
        restoreAll,
        restoreDefaults: true,
      }),
    ).toEqual({ switched: false, restored: false });
    expect(restoreAll).not.toHaveBeenCalled();
    expect(
      await applyDeveloperModeOff({
        saveSwitch: async () => undefined,
        restoreAll: async () => ({ ok: false }),
        restoreDefaults: true,
      }),
    ).toEqual({ switched: true, restored: false });
  });
});

describe("page model", () => {
  it("groups by component in display order and searches title, id, description, path and text", () => {
    const entries = [
      entry({ id: "tool.glob", component: "tools", title: "Glob tool", defaultText: "Fast file" }),
      entry({ id: "system.identity", component: "system", title: "Agent identity" }),
      entry({ id: "memory.extraction", component: "memory", usedIn: ["core/memory/x.ts"] }),
    ];
    expect(groupPromptEntries(entries, "").map((group) => group.component)).toEqual([
      "system",
      "tools",
      "memory",
    ]);
    expect(groupPromptEntries(entries, "fast FILE")[0]?.entries.map((e) => e.id)).toEqual([
      "tool.glob",
    ]);
    expect(groupPromptEntries(entries, "core/memory")[0]?.entries.map((e) => e.id)).toEqual([
      "memory.extraction",
    ]);
    expect(groupPromptEntries(entries, "nothing")).toEqual([]);
  });

  it("states each entry's override state in words", () => {
    const base = { text: "x", missing: [], unknown: [] };
    expect(promptEntryState(entry({ id: "a" }))).toBe("default");
    expect(
      promptEntryState(
        entry({ id: "a", override: { ...base, baseState: "current", applied: true } }),
      ),
    ).toBe("overridden");
    expect(
      promptEntryState(
        entry({ id: "a", override: { ...base, baseState: "earlier", applied: true } }),
      ),
    ).toBe("earlier");
    expect(
      promptEntryState(
        entry({ id: "a", override: { ...base, baseState: "unknown", applied: true } }),
      ),
    ).toBe("unknownBase");
    expect(
      promptEntryState(
        entry({ id: "a", override: { ...base, baseState: "earlier", applied: false } }),
      ),
    ).toBe("notApplied");
  });

  it("names missing and unknown placeholders while editing", () => {
    const withPlaceholders = entry({
      id: "a",
      placeholders: ["cwd", "shell"],
      defaultText: "{{cwd}} {{shell}}",
    });
    expect(checkPromptDraft(withPlaceholders, "{{shell}} then {{cwd}}")).toEqual({
      ok: true,
      missing: [],
      unknown: [],
    });
    expect(checkPromptDraft(withPlaceholders, "{{cwd}} {{platform}}")).toEqual({
      ok: false,
      missing: ["shell"],
      unknown: ["platform"],
    });
  });

  it("lists only the skills of the bundled official plugins, read-only", () => {
    const skill = (partial: Partial<SkillSummary>): SkillSummary => ({
      id: partial.name ?? "s",
      name: "s",
      description: "",
      body: "",
      path: `/p/${partial.name ?? "s"}/SKILL.md`,
      scope: "plugin",
      enabled: true,
      ...partial,
    });
    const listed = bundledSkills(
      [
        skill({ name: "pdf", pluginId: "pdf@anet-one-plugins-official" }),
        skill({ name: "mine", scope: "user" }),
        skill({ name: "other", pluginId: "other@someone-else" }),
        skill({ name: "design", pluginId: "design@anet-one-plugins-official" }),
      ],
      "",
    );
    expect(listed.map((item) => item.name)).toEqual(["design", "pdf"]);
  });
});

describe("copy", () => {
  it("has every key in ten languages with the same message arguments", () => {
    const keys = Object.keys(developerMessagesEnUS).sort();
    for (const [locale, messages] of Object.entries(LOCALES)) {
      expect(Object.keys(messages).sort(), locale).toEqual(keys);
      for (const key of keys) {
        expect(messages[key]?.trim(), `${locale} ${key}`).toBeTruthy();
        expect(argumentNames(messages[key]!), `${locale} ${key}`).toEqual(
          argumentNames(developerMessagesEnUS[key]!),
        );
      }
    }
  });

  it("covers the risk statements, states, components and the indicator", () => {
    expect(DEVELOPER_MODE_RISK_MESSAGE_IDS).toHaveLength(4);
    const ids = [
      ...DEVELOPER_MODE_RISK_MESSAGE_IDS,
      ...Object.values(PROMPT_ENTRY_STATE_MESSAGE_IDS),
      ...[
        "system",
        "context",
        "reminders",
        "subagents",
        "workflows",
        "tools",
        "compaction",
        "memory",
        "utility",
        "desktop",
        "skills",
      ].map((component) => promptComponentMessageId(component as "skills")),
      "settings.developer.indicator",
      "settings.developer.disable.restoreAll",
    ];
    for (const id of ids) expect(developerMessagesEnUS[id], id).toBeTruthy();
  });

  it("is formal: no exclamation marks", () => {
    for (const messages of [developerMessagesEnUS, ...Object.values(LOCALES)]) {
      for (const [key, value] of Object.entries(messages)) {
        expect(value.includes("!") || value.includes("！"), key).toBe(false);
      }
    }
  });
});
