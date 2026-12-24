import type { AdvancedFeatures } from "@anet-one/shared";
import { DEFAULT_ADVANCED_FEATURES } from "@anet-one/shared";
import { CODING_ADVANCED_FEATURES, type FirstRunChoice } from "@/advanced-features/index.js";
import { normalizeInterfaceMode } from "@/lib/interfaceMode.js";

/*
 * The choice of the introduction (ia-spec 2.11) and how it is saved (pure functions).
 */

/**
 * The choice that the old interface-mode key stands for, or null without the key. The key exists
 * only on an existing installation that has not migrated yet; its introduction preselects the
 * mode that installation used instead of Everyday.
 */
export function legacyFirstRunChoiceOf(raw: string | null): FirstRunChoice | null {
  if (raw === null || raw.trim() === "") return null;
  return normalizeInterfaceMode(raw.trim()) === "coding" ? "coding" : "everyday";
}

/** The card preselected when the introduction first appears. */
export function initialFirstRunChoice(legacy: FirstRunChoice | null): FirstRunChoice {
  return legacy ?? "everyday";
}

/** ⇧⌘U while the introduction is shown flips the selected card only; nothing is written. */
export function toggledFirstRunChoice(draft: FirstRunChoice): FirstRunChoice {
  return draft === "coding" ? "everyday" : "coding";
}

/** What saving the introduction writes. */
export type FirstRunSave =
  /** Write all four switches of the preset (a new installation, or a changed choice later). */
  | { readonly kind: "preset"; readonly features: AdvancedFeatures }
  /**
   * An existing installation that has not migrated: the migration writes the switches with rules
   * A and C once the introduction closes, taking Coding tools from the choice.
   */
  | { readonly kind: "migration"; readonly codingTools: boolean }
  /** The introduction opened again and the choice did not change. */
  | { readonly kind: "none" };

export function firstRunSaveOf(input: {
  /** No switches are stored yet. */
  readonly firstRun: boolean;
  /** The choice the old key stands for (legacyFirstRunChoiceOf). */
  readonly legacy: FirstRunChoice | null;
  readonly choice: FirstRunChoice;
  /** The choice the stored switches stand for (Coding tools on: coding). */
  readonly current: FirstRunChoice;
}): FirstRunSave {
  if (input.firstRun && input.legacy !== null) {
    return { kind: "migration", codingTools: input.choice === "coding" };
  }
  if (input.firstRun || input.choice !== input.current) {
    return {
      kind: "preset",
      features: {
        ...(input.choice === "coding" ? CODING_ADVANCED_FEATURES : DEFAULT_ADVANCED_FEATURES),
      },
    };
  }
  return { kind: "none" };
}
