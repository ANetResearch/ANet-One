/**
 * Prompt override files and the views of Settings > Developer > Prompts
 * (docs/anet/developer-mode.rst). Browser-safe: parsing and formatting only.
 *
 * An override is the file `<config>/prompts/<id>.md`. Its first line is a header that records the
 * id and the SHA-256 of the default text at the time of editing; the rest of the file, after that
 * line, is the override text exactly:
 *
 *     <!-- anet-one prompt override; id=system.identity; default-sha256=<64 hex digits> -->
 *     You are an agent ...
 *
 * A file without the header is read whole as the override text; the default it was based on is
 * then unknown. The default text at the time of editing is kept beside it in
 * `<config>/prompts/.defaults/<id>.md` for the three-way view.
 */
import type { PromptComponent } from "./registry.js";

export const PROMPT_OVERRIDE_FILE_EXTENSION = ".md";
export const PROMPT_OVERRIDE_DEFAULTS_DIRECTORY = ".defaults";
/** Larger override files are not read (no prompt comes near this size) and are not written. */
export const MAX_PROMPT_OVERRIDE_BYTES = 1024 * 1024;

const HEADER_PATTERN =
  /^<!-- anet-one prompt override; id=([a-z0-9.-]+); default-sha256=([0-9a-f]{64}) -->\r?\n/;

export interface ParsedPromptOverrideFile {
  /** The override text (line endings normalised to `\n`). */
  readonly text: string;
  /** Id recorded in the header; absent for a file without the header. */
  readonly headerId?: string;
  /** SHA-256 of the default text the override was based on; absent when not recorded. */
  readonly baseHash?: string;
}

export function formatPromptOverrideFile(input: {
  id: string;
  defaultHash: string;
  text: string;
}): string {
  return `<!-- anet-one prompt override; id=${input.id}; default-sha256=${input.defaultHash} -->\n${input.text}`;
}

export function parsePromptOverrideFile(content: string): ParsedPromptOverrideFile {
  const withoutBom = content.startsWith("﻿") ? content.slice(1) : content;
  const match = HEADER_PATTERN.exec(withoutBom);
  if (!match) return { text: normaliseLineEndings(withoutBom) };
  return {
    text: normaliseLineEndings(withoutBom.slice(match[0].length)),
    headerId: match[1]!,
    baseHash: match[2]!,
  };
}

function normaliseLineEndings(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

/**
 * - `current`: saved against the default text of this version;
 * - `earlier`: the default text has changed since the override was saved (a later version);
 * - `unknown`: the file has no header, so the default it was based on is not known.
 */
export type PromptOverrideBaseState = "current" | "earlier" | "unknown";

export interface PromptOverrideView {
  readonly text: string;
  readonly baseState: PromptOverrideBaseState;
  /** The default text at the time of editing, when it was kept (three-way view). */
  readonly baseText?: string;
  /** False when the placeholders do not match; the default is then used. */
  readonly applied: boolean;
  readonly missing: readonly string[];
  readonly unknown: readonly string[];
}

export interface PromptEntryView {
  readonly id: string;
  readonly title: string;
  readonly component: PromptComponent;
  readonly usedIn: readonly string[];
  readonly description: string;
  readonly placeholders: readonly string[];
  readonly defaultText: string;
  readonly override?: PromptOverrideView;
}

export interface BundledSkillView {
  readonly name: string;
  readonly description: string;
  /** Absolute path of the SKILL.md file. */
  readonly path: string;
  readonly pluginName?: string;
}

export interface PromptCatalogView {
  /** The directory that holds the override files on this computer. */
  readonly directory: string;
  readonly entries: readonly PromptEntryView[];
}

export type SavePromptOverrideResult =
  | { readonly ok: true; readonly entry: PromptEntryView }
  | {
      readonly ok: false;
      readonly code: "placeholders";
      readonly missing: readonly string[];
      readonly unknown: readonly string[];
    }
  | { readonly ok: false; readonly code: "unknown-prompt" }
  /** The override file, header included, would exceed `MAX_PROMPT_OVERRIDE_BYTES`. */
  | { readonly ok: false; readonly code: "too-large" }
  | { readonly ok: false; readonly code: "write-failed"; readonly message: string };

export type RestorePromptOverridesResult =
  | { readonly ok: true; readonly removed: number }
  | {
      readonly ok: false;
      readonly code: "unknown-prompt" | "write-failed";
      readonly message?: string;
    };
