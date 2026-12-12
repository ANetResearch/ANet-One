/**
 * Exchange files of prompt overrides: Export and Import on Settings > Developer > Prompts
 * (docs/anet/developer-mode.rst, "Exporting and importing"). Browser-safe: parsing, formatting and
 * the review of an import; the Electron main process reads and writes the files.
 *
 * An exchange file is one JSON document that holds only modified prompts:
 *
 *     {
 *       "format": "anet-one-prompt-overrides",
 *       "version": 1,
 *       "application": "4.8.0",
 *       "exported": "2026-12-12T09:30:00.000Z",
 *       "prompts": [
 *         { "id": "utility.title", "title": "Title generation",
 *           "baseDefaultSha256": "<64 hex digits>", "text": "..." }
 *       ]
 *     }
 *
 * The file is untrusted input. Parsing is strict: unknown members, wrong types and values beyond
 * the limits refuse the whole file. Entry ids are compared with the registry and never used to
 * build a path; only a registry entry's own id names an override file.
 */
import { validatePromptOverride, type PromptDefinition } from "./registry.js";
import { MAX_PROMPT_OVERRIDE_BYTES } from "./overrideFile.js";

export const PROMPT_EXCHANGE_FORMAT = "anet-one-prompt-overrides";
export const PROMPT_EXCHANGE_VERSION = 1;
/** Larger files are refused before they are parsed. */
export const MAX_PROMPT_EXCHANGE_FILE_BYTES = 2 * 1024 * 1024;
/** Longest accepted `id` value; registry ids are far shorter. */
export const MAX_PROMPT_EXCHANGE_ID_LENGTH = 128;
/** Longest accepted `application`, `exported` and `title` value. */
export const MAX_PROMPT_EXCHANGE_LABEL_LENGTH = 200;

const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const DOCUMENT_MEMBERS = new Set(["format", "version", "application", "exported", "prompts"]);
const ENTRY_MEMBERS = new Set(["id", "title", "baseDefaultSha256", "text"]);
/** Unknown member names are quoted in the error; a long name is cut. */
const MAX_REPORTED_MEMBER_LENGTH = 64;

export interface PromptExchangeEntry {
  /** Registry id of the prompt. */
  readonly id: string;
  /** Title of the prompt in the exporting version; informational, never used on import. */
  readonly title?: string;
  /** SHA-256 of the default text the override was written against; absent when not recorded. */
  readonly baseDefaultSha256?: string;
  /** The override text, line endings `\n`. */
  readonly text: string;
}

export interface PromptExchangeDocument {
  readonly format: typeof PROMPT_EXCHANGE_FORMAT;
  readonly version: typeof PROMPT_EXCHANGE_VERSION;
  /** Version of ANet One that wrote the file; informational. */
  readonly application?: string;
  /** Time of the export, ISO 8601; informational. */
  readonly exported?: string;
  readonly prompts: readonly PromptExchangeEntry[];
}

/** Why a file is refused as a whole. Codes are stable; the page words each one. */
export type PromptExchangeFileError =
  | { readonly code: "not-a-file" }
  | { readonly code: "read-failed" }
  | { readonly code: "too-large"; readonly limit: number }
  | { readonly code: "encoding" }
  | { readonly code: "not-json" }
  | { readonly code: "not-an-export" }
  | { readonly code: "unsupported-version"; readonly version: string }
  | { readonly code: "empty" }
  | { readonly code: "too-many-entries"; readonly limit: number }
  /** `member` names the offending member, for example `prompts[2].text`. */
  | { readonly code: "malformed"; readonly member: string };

export type PromptExchangeParseResult =
  | { readonly ok: true; readonly document: PromptExchangeDocument }
  | { readonly ok: false; readonly error: PromptExchangeFileError };

/** `anet-one-prompt-overrides-YYYY-MM-DD.json`, with the local date. */
export function promptExchangeFileName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `anet-one-prompt-overrides-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}.json`;
}

/** The file text: two-space indented JSON with a final newline; members in documented order. */
export function formatPromptExchangeDocument(input: {
  application: string;
  exported: Date;
  prompts: readonly PromptExchangeEntry[];
}): string {
  const document = {
    format: PROMPT_EXCHANGE_FORMAT,
    version: PROMPT_EXCHANGE_VERSION,
    application: input.application,
    exported: input.exported.toISOString(),
    prompts: input.prompts.map((entry) => ({
      id: entry.id,
      ...(entry.title === undefined ? {} : { title: entry.title }),
      ...(entry.baseDefaultSha256 === undefined
        ? {}
        : { baseDefaultSha256: entry.baseDefaultSha256 }),
      text: entry.text,
    })),
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function memberName(name: string): string {
  return name.length > MAX_REPORTED_MEMBER_LENGTH
    ? `${name.slice(0, MAX_REPORTED_MEMBER_LENGTH)}...`
    : name;
}

function utf8Length(text: string): number {
  return new TextEncoder().encode(text).length;
}

function optionalLabel(value: unknown): value is string | undefined {
  return (
    value === undefined ||
    (typeof value === "string" && value.length <= MAX_PROMPT_EXCHANGE_LABEL_LENGTH)
  );
}

function malformed(member: string): PromptExchangeParseResult {
  return { ok: false, error: { code: "malformed", member } };
}

/**
 * Parses an exchange file strictly. `maxEntries` is the number of registry entries: a file cannot
 * hold more modified prompts than there are prompts.
 */
export function parsePromptExchangeDocument(
  content: string,
  options: { maxEntries: number },
): PromptExchangeParseResult {
  const withoutBom = content.startsWith("﻿") ? content.slice(1) : content;
  let value: unknown;
  try {
    value = JSON.parse(withoutBom);
  } catch {
    return { ok: false, error: { code: "not-json" } };
  }
  if (!isPlainObject(value) || value.format !== PROMPT_EXCHANGE_FORMAT) {
    return { ok: false, error: { code: "not-an-export" } };
  }
  const version = value.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return malformed("version");
  }
  if (version !== PROMPT_EXCHANGE_VERSION) {
    return { ok: false, error: { code: "unsupported-version", version: String(version) } };
  }
  for (const name of Object.keys(value)) {
    if (!DOCUMENT_MEMBERS.has(name)) return malformed(memberName(name));
  }
  if (!optionalLabel(value.application)) return malformed("application");
  if (!optionalLabel(value.exported)) return malformed("exported");
  const prompts = value.prompts;
  if (!Array.isArray(prompts)) return malformed("prompts");
  if (prompts.length === 0) return { ok: false, error: { code: "empty" } };
  if (prompts.length > options.maxEntries) {
    return { ok: false, error: { code: "too-many-entries", limit: options.maxEntries } };
  }
  const entries: PromptExchangeEntry[] = [];
  for (const [index, candidate] of prompts.entries()) {
    const at = `prompts[${index}]`;
    if (!isPlainObject(candidate)) return malformed(at);
    for (const name of Object.keys(candidate)) {
      if (!ENTRY_MEMBERS.has(name)) return malformed(`${at}.${memberName(name)}`);
    }
    const { id, title, baseDefaultSha256, text } = candidate;
    if (typeof id !== "string" || id.length === 0 || id.length > MAX_PROMPT_EXCHANGE_ID_LENGTH) {
      return malformed(`${at}.id`);
    }
    if (!optionalLabel(title)) return malformed(`${at}.title`);
    if (
      baseDefaultSha256 !== undefined &&
      (typeof baseDefaultSha256 !== "string" || !SHA256_PATTERN.test(baseDefaultSha256))
    ) {
      return malformed(`${at}.baseDefaultSha256`);
    }
    if (typeof text !== "string" || utf8Length(text) > MAX_PROMPT_OVERRIDE_BYTES) {
      return malformed(`${at}.text`);
    }
    entries.push({
      id,
      ...(title === undefined ? {} : { title }),
      ...(baseDefaultSha256 === undefined ? {} : { baseDefaultSha256 }),
      text: text.replace(/\r\n/g, "\n"),
    });
  }
  return {
    ok: true,
    document: {
      format: PROMPT_EXCHANGE_FORMAT,
      version: PROMPT_EXCHANGE_VERSION,
      ...(value.application === undefined ? {} : { application: value.application as string }),
      ...(value.exported === undefined ? {} : { exported: value.exported as string }),
      prompts: entries,
    },
  };
}

// ---------------------------------------------------------------------------
// Review of an import: the effect of each entry on this computer.
// ---------------------------------------------------------------------------

/**
 * - `change`: valid; replaces the saved text of the prompt;
 * - `default`: valid; the text equals the built-in default, so applying it removes the override;
 * - `earlierDefault`: valid; written against a default that differs from the current default;
 * - `same`: the saved text already equals the entry; nothing to apply;
 * - `unknownId`: no registry entry has this id;
 * - `duplicate`: the id appears more than once in the file;
 * - `placeholders`: the text lacks a placeholder of the prompt or contains an unknown one.
 */
export type PromptImportEntryState =
  | "change"
  | "default"
  | "earlierDefault"
  | "same"
  | "unknownId"
  | "duplicate"
  | "placeholders";

export interface PromptImportReviewEntry {
  /** Position of the entry in the file, from 0. */
  readonly index: number;
  readonly id: string;
  readonly state: PromptImportEntryState;
  /** Whether the entry can be applied. */
  readonly selectable: boolean;
  /** Whether the review starts with the entry selected: valid changes, except `earlierDefault`. */
  readonly selected: boolean;
  /** The text in the file. */
  readonly text: string;
  /** Registry title; absent for an unknown id. */
  readonly title?: string;
  /** The saved text on this computer (override, else default); absent for an unknown id. */
  readonly currentText?: string;
  /** The current default text; absent for an unknown id. */
  readonly defaultText?: string;
  /**
   * For `earlierDefault`: the default the entry was written against, when this computer kept that
   * text beside a saved override (three-way comparison).
   */
  readonly baseText?: string;
  /** For `placeholders`: declared placeholders the text lacks, and unknown `{{name}}` it has. */
  readonly missing: readonly string[];
  readonly unknown: readonly string[];
}

export interface PromptImportReview {
  /** Base name of the chosen file. */
  readonly fileName: string;
  readonly application?: string;
  readonly exported?: string;
  readonly entries: readonly PromptImportReviewEntry[];
}

/** What the review knows about one registry entry on this computer. */
export interface PromptImportTarget {
  readonly definition: Pick<PromptDefinition, "id" | "title" | "placeholders" | "defaultText">;
  readonly defaultSha256: string;
  /** The saved text: the override when one is saved, else the default. */
  readonly savedText: string;
  /** The default kept beside the saved override, with its SHA-256. */
  readonly keptBase?: { readonly text: string; readonly sha256: string };
}

const SELECTABLE: Readonly<Record<PromptImportEntryState, boolean>> = {
  change: true,
  default: true,
  earlierDefault: true,
  same: false,
  unknownId: false,
  duplicate: false,
  placeholders: false,
};

/**
 * Decides the state of every entry, in this order: unknown id, duplicate id, placeholders, same as
 * the saved text, equal to the default, written against a different default, change.
 */
export function reviewPromptImportEntries(
  prompts: readonly PromptExchangeEntry[],
  targetOf: (id: string) => PromptImportTarget | undefined,
): PromptImportReviewEntry[] {
  const occurrences = new Map<string, number>();
  for (const entry of prompts) occurrences.set(entry.id, (occurrences.get(entry.id) ?? 0) + 1);
  return prompts.map((entry, index) => {
    const target = targetOf(entry.id);
    const make = (
      state: PromptImportEntryState,
      extra: Partial<PromptImportReviewEntry> = {},
    ): PromptImportReviewEntry => ({
      index,
      id: entry.id,
      state,
      selectable: SELECTABLE[state],
      selected: state === "change" || state === "default",
      text: entry.text,
      ...(target
        ? {
            title: target.definition.title,
            currentText: target.savedText,
            defaultText: target.definition.defaultText,
          }
        : {}),
      missing: [],
      unknown: [],
      ...extra,
    });
    if (!target) return make("unknownId");
    if ((occurrences.get(entry.id) ?? 0) > 1) return make("duplicate");
    const validation = validatePromptOverride(target.definition, entry.text);
    if (!validation.ok) {
      return make("placeholders", { missing: validation.missing, unknown: validation.unknown });
    }
    if (entry.text === target.savedText) return make("same");
    if (entry.text === target.definition.defaultText) return make("default");
    if (entry.baseDefaultSha256 !== undefined && entry.baseDefaultSha256 !== target.defaultSha256) {
      return make(
        "earlierDefault",
        target.keptBase && target.keptBase.sha256 === entry.baseDefaultSha256
          ? { baseText: target.keptBase.text }
          : {},
      );
    }
    return make("change");
  });
}

// ---------------------------------------------------------------------------
// Results returned by the Electron main process.
// ---------------------------------------------------------------------------

/** Refusals common to export and import. */
export type PromptExchangeRefusal =
  /** Developer mode is off; export and import are offered only while it is on. */
  | { readonly ok: false; readonly code: "developer-mode-off" }
  /** The request did not come from the main frame of a desktop window. */
  | { readonly ok: false; readonly code: "not-desktop" }
  | { readonly ok: false; readonly code: "invalid-request" };

export type PromptExportResult =
  | { readonly ok: true; readonly path: string; readonly count: number }
  | { readonly ok: false; readonly code: "canceled" }
  /** None of the requested prompts differs from its default. */
  | { readonly ok: false; readonly code: "nothing-to-export" }
  | { readonly ok: false; readonly code: "write-failed"; readonly message: string }
  | PromptExchangeRefusal;

export type PromptImportOpenResult =
  | { readonly ok: true; readonly review: PromptImportReview }
  | { readonly ok: false; readonly code: "canceled" }
  | { readonly ok: false; readonly code: "invalid-file"; readonly error: PromptExchangeFileError }
  | PromptExchangeRefusal;

export interface PromptImportApplyEntry {
  readonly id: string;
  readonly text: string;
}

export type PromptImportApplyFailureCode =
  | "unknown-prompt"
  | "duplicate"
  | "placeholders"
  | "too-large"
  | "write-failed";

export type PromptImportOutcome =
  /** `written`: an override file was saved; `removed`: the text equals the default. */
  | { readonly id: string; readonly ok: true; readonly result: "written" | "removed" }
  | {
      readonly id: string;
      readonly ok: false;
      readonly code: PromptImportApplyFailureCode;
      readonly missing?: readonly string[];
      readonly unknown?: readonly string[];
      readonly message?: string;
    };

export type PromptImportApplyResult =
  | { readonly ok: true; readonly outcomes: readonly PromptImportOutcome[] }
  | PromptExchangeRefusal;
