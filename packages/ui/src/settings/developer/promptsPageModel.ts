import {
  PROMPT_COMPONENTS,
  validatePromptOverride,
  type PromptComponent,
  type PromptEntryView,
} from "@anet-one/shared/prompt-registry";
import { ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID, type SkillSummary } from "@anet-one/shared";

/**
 * Page model of Settings > Developer > Prompts (docs/anet/developer-mode.rst): grouping, search,
 * the state shown beside each entry, and the placeholder check run while editing. The Electron main
 * process repeats the check on save and is the authority.
 */

export type PromptEntryState = "default" | "overridden" | "earlier" | "unknownBase" | "notApplied";

export const PROMPT_ENTRY_STATE_MESSAGE_IDS: Record<PromptEntryState, string> = {
  default: "settings.developer.prompts.state.default",
  overridden: "settings.developer.prompts.state.overridden",
  earlier: "settings.developer.prompts.state.earlier",
  unknownBase: "settings.developer.prompts.state.unknownBase",
  notApplied: "settings.developer.prompts.state.notApplied",
};

export function promptEntryState(entry: PromptEntryView): PromptEntryState {
  const override = entry.override;
  if (!override) return "default";
  if (!override.applied) return "notApplied";
  if (override.baseState === "earlier") return "earlier";
  if (override.baseState === "unknown") return "unknownBase";
  return "overridden";
}

export function promptComponentMessageId(component: PromptComponent | "skills"): string {
  return `settings.developer.prompts.component.${component}`;
}

export interface PromptGroup {
  readonly component: PromptComponent;
  readonly entries: readonly PromptEntryView[];
}

function matches(entry: PromptEntryView, terms: readonly string[]): boolean {
  if (terms.length === 0) return true;
  const haystack = [
    entry.title,
    entry.id,
    entry.description,
    ...entry.usedIn,
    entry.override?.text ?? entry.defaultText,
  ]
    .join("\n")
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

export function searchTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/u).filter(Boolean);
}

/** Entries grouped by component in display order; empty groups are left out. */
export function groupPromptEntries(
  entries: readonly PromptEntryView[],
  query: string,
): PromptGroup[] {
  const terms = searchTerms(query);
  return PROMPT_COMPONENTS.map((component) => ({
    component,
    entries: entries.filter((entry) => entry.component === component && matches(entry, terms)),
  })).filter((group) => group.entries.length > 0);
}

/** Skills shipped with ANet One: plugin skills of the official bundled marketplace. */
export function bundledSkills(skills: readonly SkillSummary[], query: string): SkillSummary[] {
  const terms = searchTerms(query);
  return skills
    .filter(
      (skill) =>
        skill.scope === "plugin" &&
        skill.pluginId?.endsWith(`@${ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID}`) === true,
    )
    .filter((skill) => {
      if (terms.length === 0) return true;
      const haystack = [skill.name, skill.description, skill.pluginName ?? "", skill.path]
        .join("\n")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    })
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

export interface DraftCheck {
  readonly ok: boolean;
  readonly missing: readonly string[];
  readonly unknown: readonly string[];
}

export function checkPromptDraft(entry: PromptEntryView, text: string): DraftCheck {
  const result = validatePromptOverride(entry, text);
  return result.ok
    ? { ok: true, missing: [], unknown: [] }
    : { ok: false, missing: result.missing, unknown: result.unknown };
}

/** The text the editor starts from: the saved override, else the default. */
export function savedPromptText(entry: PromptEntryView): string {
  return entry.override?.text ?? entry.defaultText;
}

/** How a placeholder is written in the text; also the example in the page's hint. */
export function placeholderToken(name: string): string {
  return `{{${name}}}`;
}

/**
 * Turning developer mode off (docs/anet/developer-mode.rst): the switch is saved first; the
 * overrides are deleted only when "Restore all defaults" was chosen, and stay in effect otherwise.
 * Returns whether the defaults were restored as asked (`true` when nothing was asked).
 */
export async function applyDeveloperModeOff(input: {
  saveSwitch: (next: false) => Promise<void>;
  restoreAll: () => Promise<{ ok: boolean }>;
  restoreDefaults: boolean;
}): Promise<{ switched: boolean; restored: boolean }> {
  try {
    await input.saveSwitch(false);
  } catch {
    return { switched: false, restored: false };
  }
  if (!input.restoreDefaults) return { switched: true, restored: true };
  const result = await input.restoreAll().catch(() => ({ ok: false }));
  return { switched: true, restored: result.ok };
}
