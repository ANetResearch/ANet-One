/**
 * Prompt registry (docs/anet/developer-mode.rst).
 *
 * Every text that ANet One sends to a model or writes into a model context is declared once with
 * `definePrompt`: a stable id, a title, the component and the files that use it, a one-sentence
 * description, the named placeholders that are substituted when the prompt is built, and the
 * default text. Code reads the text only through `promptText`, at the moment the prompt is built.
 *
 * An override (Settings > Developer > Prompts) replaces the default text of one entry. Overrides are
 * supplied to this module by the process's override source (`setPromptOverrideSource`; the Node
 * implementation reads `<config>/prompts/<id>.md`). Without a source, or without an override for an
 * entry, the default text is used, so nothing changes for a user who never edits a prompt.
 *
 * This module is browser-safe: it has no file-system or crypto dependency.
 */

/** Groups shown in Settings > Developer > Prompts, in display order. */
export const PROMPT_COMPONENTS = [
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
] as const;

export type PromptComponent = (typeof PROMPT_COMPONENTS)[number];

/** Stable id: lowercase words separated by dots or hyphens; also the override file name. */
export const PROMPT_ID_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

/** Placeholder names are identifiers; the template form is `{{name}}`. */
export const PROMPT_PLACEHOLDER_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;

const PLACEHOLDER_PATTERN = /\{\{([A-Za-z][A-Za-z0-9_]*)\}\}/g;

export interface PromptDefinition<P extends string = string> {
  /** Stable id, for example `system.identity`; the override is stored as `<id>.md`. */
  readonly id: string;
  /** Short English title. */
  readonly title: string;
  readonly component: PromptComponent;
  /** Repository paths of the files that build this prompt. */
  readonly usedIn: readonly string[];
  /** One sentence: when the text is sent and what it governs. */
  readonly description: string;
  /** Names substituted at build time; each appears as `{{name}}` in the default text. */
  readonly placeholders: readonly P[];
  /** The text sent when there is no override. */
  readonly defaultText: string;
}

export interface PromptDefinitionInput<P extends string> {
  readonly id: string;
  readonly title: string;
  readonly component: PromptComponent;
  readonly usedIn: readonly string[];
  readonly description: string;
  readonly placeholders?: readonly P[];
  readonly defaultText: string;
}

/**
 * Declares a registry entry. The definition is checked when the module loads: a malformed id, a
 * placeholder that is not an identifier, a declared placeholder missing from the default text, or
 * a `{{name}}` in the default text that is not declared would make the entry unusable, so they
 * throw immediately (the catalogue test loads every entry).
 */
export function definePrompt<const P extends string = never>(
  input: PromptDefinitionInput<P>,
): PromptDefinition<P> {
  const placeholders = (input.placeholders ?? []) as readonly P[];
  if (!PROMPT_ID_PATTERN.test(input.id)) {
    throw new Error(`Prompt id "${input.id}" is not a valid registry id`);
  }
  for (const name of placeholders) {
    if (!PROMPT_PLACEHOLDER_NAME_PATTERN.test(name)) {
      throw new Error(`Prompt "${input.id}" declares an invalid placeholder "${name}"`);
    }
  }
  const check = comparePlaceholders(placeholders, input.defaultText);
  if (check.missing.length > 0 || check.unknown.length > 0) {
    throw new Error(
      `Prompt "${input.id}" default text does not match its placeholders (missing: ${
        check.missing.join(", ") || "none"
      }; undeclared: ${check.unknown.join(", ") || "none"})`,
    );
  }
  return Object.freeze({
    id: input.id,
    title: input.title,
    component: input.component,
    usedIn: Object.freeze([...input.usedIn]),
    description: input.description,
    placeholders: Object.freeze([...placeholders]),
    defaultText: input.defaultText,
  });
}

/** The `{{name}}` placeholders found in a text, in order of first appearance, without duplicates. */
export function findPromptPlaceholders(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER_PATTERN)) {
    const name = match[1]!;
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

function comparePlaceholders(
  declared: readonly string[],
  text: string,
): { missing: string[]; unknown: string[] } {
  const found = findPromptPlaceholders(text);
  return {
    missing: declared.filter((name) => !found.includes(name)),
    unknown: found.filter((name) => !declared.includes(name)),
  };
}

export type PromptOverrideValidation =
  | { readonly ok: true }
  | {
      readonly ok: false;
      /** Declared placeholders the text does not contain. */
      readonly missing: readonly string[];
      /** `{{name}}` occurrences that are not declared placeholders of the entry. */
      readonly unknown: readonly string[];
    };

/**
 * An override must contain every placeholder of the entry and no other `{{name}}`: a missing
 * placeholder would silently drop run-time facts (paths, tool names, dates) from the prompt, and an
 * unknown one would be sent to the model as literal braces.
 */
export function validatePromptOverride(
  definition: Pick<PromptDefinition, "placeholders">,
  text: string,
): PromptOverrideValidation {
  const { missing, unknown } = comparePlaceholders(definition.placeholders, text);
  return missing.length === 0 && unknown.length === 0
    ? { ok: true }
    : { ok: false, missing, unknown };
}

/**
 * Substitutes the declared placeholders in one pass. Values are inserted literally (no further
 * expansion), and `{{name}}` sequences that are not declared stay as they are.
 */
export function renderPromptTemplate(
  template: string,
  placeholders: readonly string[],
  variables: Readonly<Record<string, string>> | undefined,
): string {
  if (placeholders.length === 0) return template;
  return template.replace(PLACEHOLDER_PATTERN, (match, name: string) => {
    if (!placeholders.includes(name)) return match;
    const value = variables?.[name];
    if (typeof value !== "string") {
      throw new Error(`Prompt placeholder "${name}" has no value`);
    }
    return value;
  });
}

/** Supplies overrides to `promptText`; installed once per process by its settings bridge. */
export interface PromptOverrideSource {
  /** The override text for an id, or undefined when the default applies. */
  read(id: string): string | undefined;
  /**
   * Digest of the current set of overrides; the empty string when there are none. A stored
   * system-prompt snapshot carries the digest it was built with and is rebuilt when it differs.
   */
  digest(): string;
  /** The texts of the current overrides (used to keep retired-clause checks off user text). */
  texts(): readonly string[];
}

let overrideSource: PromptOverrideSource | undefined;

export function setPromptOverrideSource(source: PromptOverrideSource | undefined): void {
  overrideSource = source;
}

export function getPromptOverrideSource(): PromptOverrideSource | undefined {
  return overrideSource;
}

function readOverride(definition: PromptDefinition): string | undefined {
  if (!overrideSource) return undefined;
  let text: string | undefined;
  try {
    text = overrideSource.read(definition.id);
  } catch {
    // An unreadable override never blocks a request; the default applies.
    return undefined;
  }
  if (text === undefined) return undefined;
  // A file edited outside the application can break the placeholder contract; it is not applied.
  return validatePromptOverride(definition, text).ok ? text : undefined;
}

/**
 * The text of a registry entry for this build: the override when one is saved and valid, else the
 * default, with the placeholders substituted. Call it where the prompt is built, not at module load,
 * so that a saved override applies from the next request.
 */
export function promptText(definition: PromptDefinition<never>): string;
export function promptText<P extends string>(
  definition: PromptDefinition<P>,
  variables: Readonly<Record<P, string>>,
): string;
export function promptText(
  definition: PromptDefinition,
  variables?: Readonly<Record<string, string>>,
): string {
  const template = readOverride(definition) ?? definition.defaultText;
  return renderPromptTemplate(template, definition.placeholders, variables);
}

/** The default text with placeholders substituted, ignoring any override. */
export function defaultPromptText(definition: PromptDefinition<never>): string;
export function defaultPromptText<P extends string>(
  definition: PromptDefinition<P>,
  variables: Readonly<Record<P, string>>,
): string;
export function defaultPromptText(
  definition: PromptDefinition,
  variables?: Readonly<Record<string, string>>,
): string {
  return renderPromptTemplate(definition.defaultText, definition.placeholders, variables);
}

/** Whether an override is in effect for this entry. */
export function isPromptOverridden(definition: PromptDefinition): boolean {
  return readOverride(definition) !== undefined;
}

/** Digest of the overrides in effect in this process; the empty string when there are none. */
export function promptOverridesDigest(): string {
  if (!overrideSource) return "";
  try {
    return overrideSource.digest();
  } catch {
    return "";
  }
}

/** The texts of the overrides in effect in this process. */
export function promptOverrideTexts(): readonly string[] {
  if (!overrideSource) return [];
  try {
    return overrideSource.texts();
  } catch {
    return [];
  }
}
