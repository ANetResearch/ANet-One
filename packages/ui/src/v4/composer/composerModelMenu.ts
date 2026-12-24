import type { ModelSelectGroup } from "@/ModelConfigSelect.js";

/**
 * One model of the composer's [+] menu. Without Agent details the model chip is absent and the
 * model is chosen here (ia-spec 2.7, 2.10.2): a flat list of models, with the model service as a
 * secondary line, and no provider, mode or effort controls.
 */
export interface ComposerModelMenuOption {
  readonly key: string;
  readonly label: string;
  /** The model service that offers the model. */
  readonly description: string;
  readonly selected: boolean;
  readonly onSelect: () => void;
}

/** The models of the [+] menu, in the order of the model groups; the chosen one is marked. */
export function composerModelMenuOptionsOf(
  groups: readonly ModelSelectGroup[],
  selectedValue: string,
  select: (value: string) => void,
): ComposerModelMenuOption[] {
  const seen = new Set<string>();
  const options: ComposerModelMenuOption[] = [];
  for (const group of groups) {
    for (const item of group.items) {
      if (seen.has(item.value)) continue;
      seen.add(item.value);
      options.push({
        key: `model:${item.value}`,
        label: item.name,
        description: group.label,
        selected: item.value === selectedValue,
        onSelect: () => select(item.value),
      });
    }
  }
  return options;
}
