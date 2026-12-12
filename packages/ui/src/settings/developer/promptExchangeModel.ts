import type {
  PromptEntryView,
  PromptExchangeFileError,
  PromptExchangeRefusal,
  PromptImportApplyEntry,
  PromptImportApplyFailureCode,
  PromptImportEntryState,
  PromptImportOutcome,
  PromptImportReview,
} from "@anet-one/shared/prompt-registry";

/**
 * Page model of Export and Import on Settings > Developer > Prompts (docs/anet/developer-mode.rst,
 * "Exporting and importing"): which prompts Export offers, the starting selection of a review, the
 * entries sent to the main process, the summary of an import, and the message of each state and
 * error. The Electron main process repeats every check and is the authority.
 */

/**
 * The prompts Export offers: overrides that are applied and whose text differs from the default.
 * The main process applies the same rule to the ids it receives.
 */
export function exportablePromptEntries(entries: readonly PromptEntryView[]): PromptEntryView[] {
  return entries.filter(
    (entry) =>
      entry.override !== undefined &&
      entry.override.applied &&
      entry.override.text !== entry.defaultText,
  );
}

/** Saved overrides that differ from the default but are not applied; Export leaves them out. */
export function notAppliedOverrideCount(entries: readonly PromptEntryView[]): number {
  return entries.filter(
    (entry) =>
      entry.override !== undefined &&
      !entry.override.applied &&
      entry.override.text !== entry.defaultText,
  ).length;
}

export const PROMPT_IMPORT_STATE_MESSAGE_IDS: Record<PromptImportEntryState, string> = {
  change: "settings.developer.prompts.import.state.change",
  default: "settings.developer.prompts.import.state.default",
  earlierDefault: "settings.developer.prompts.import.state.earlierDefault",
  same: "settings.developer.prompts.import.state.same",
  unknownId: "settings.developer.prompts.import.state.unknownId",
  duplicate: "settings.developer.prompts.import.state.duplicate",
  placeholders: "settings.developer.prompts.import.state.placeholders",
};

/** The sentence under an entry; `placeholders` names the placeholders instead. */
export const PROMPT_IMPORT_DETAIL_MESSAGE_IDS: Partial<Record<PromptImportEntryState, string>> = {
  default: "settings.developer.prompts.import.detail.default",
  earlierDefault: "settings.developer.prompts.import.detail.earlierDefault",
  same: "settings.developer.prompts.import.detail.same",
  unknownId: "settings.developer.prompts.import.detail.unknownId",
  duplicate: "settings.developer.prompts.import.detail.duplicate",
};

/** Entries whose effect can be compared with the current text before applying. */
export function canComparePromptImportEntry(state: PromptImportEntryState): boolean {
  return state === "change" || state === "default" || state === "earlierDefault";
}

/** Positions of the entries selected when the review opens: valid changes. */
export function initialPromptImportSelection(review: PromptImportReview): Set<number> {
  return new Set(
    review.entries.filter((entry) => entry.selectable && entry.selected).map((e) => e.index),
  );
}

/** Toggles one entry; an entry that cannot be applied is never added. */
export function togglePromptImportSelection(
  review: PromptImportReview,
  selection: ReadonlySet<number>,
  index: number,
): Set<number> {
  const next = new Set(selection);
  if (next.has(index)) {
    next.delete(index);
    return next;
  }
  if (review.entries.some((entry) => entry.index === index && entry.selectable)) next.add(index);
  return next;
}

/** Every entry that can be applied, or none. */
export function promptImportSelectionOfAll(review: PromptImportReview, all: boolean): Set<number> {
  return new Set(
    all ? review.entries.filter((entry) => entry.selectable).map((entry) => entry.index) : [],
  );
}

/** The selected entries that can be applied, in file order, as the main process receives them. */
export function promptImportApplyEntries(
  review: PromptImportReview,
  selection: ReadonlySet<number>,
): PromptImportApplyEntry[] {
  return review.entries
    .filter((entry) => entry.selectable && selection.has(entry.index))
    .map((entry) => ({ id: entry.id, text: entry.text }));
}

export interface PromptImportFailure {
  readonly id: string;
  readonly code: PromptImportApplyFailureCode;
  readonly missing: readonly string[];
  readonly unknown: readonly string[];
}

export interface PromptImportSummary {
  readonly written: number;
  readonly removed: number;
  readonly failed: readonly PromptImportFailure[];
}

export function summarizePromptImport(
  outcomes: readonly PromptImportOutcome[],
): PromptImportSummary {
  let written = 0;
  let removed = 0;
  const failed: PromptImportFailure[] = [];
  for (const outcome of outcomes) {
    if (outcome.ok) {
      if (outcome.result === "written") written += 1;
      else removed += 1;
    } else {
      failed.push({
        id: outcome.id,
        code: outcome.code,
        missing: outcome.missing ?? [],
        unknown: outcome.unknown ?? [],
      });
    }
  }
  return { written, removed, failed };
}

export const PROMPT_IMPORT_FAILURE_MESSAGE_IDS: Record<PromptImportApplyFailureCode, string> = {
  "unknown-prompt": "settings.developer.prompts.import.failure.unknown-prompt",
  duplicate: "settings.developer.prompts.import.failure.duplicate",
  placeholders: "settings.developer.prompts.import.failure.placeholders",
  "too-large": "settings.developer.prompts.import.failure.too-large",
  "write-failed": "settings.developer.prompts.import.failure.write-failed",
};

export interface PromptExchangeMessage {
  readonly id: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

function formatMebibytes(bytes: number): string {
  const mebibytes = bytes / (1024 * 1024);
  return `${Number.isInteger(mebibytes) ? mebibytes : mebibytes.toFixed(1)} MiB`;
}

/** Why a file was refused, as a message of the page. */
export function promptImportFileErrorMessage(
  error: PromptExchangeFileError,
): PromptExchangeMessage {
  const id = `settings.developer.prompts.import.error.${error.code}`;
  switch (error.code) {
    case "too-large":
      return { id, values: { limit: formatMebibytes(error.limit) } };
    case "unsupported-version":
      return { id, values: { version: error.version } };
    case "too-many-entries":
      return { id, values: { limit: error.limit } };
    case "malformed":
      return { id, values: { member: error.member } };
    default:
      return { id };
  }
}

/** The refusals shared by export and import. */
export function promptExchangeRefusalMessageId(code: PromptExchangeRefusal["code"]): string {
  switch (code) {
    case "developer-mode-off":
      return "settings.developer.prompts.exchange.developerModeOff";
    case "not-desktop":
      return "settings.developer.prompts.exchange.notDesktop";
    default:
      return "settings.developer.prompts.exchange.invalidRequest";
  }
}

/** The export time of a file, when it is a valid date. */
export function promptExchangeExportedDate(exported: string | undefined): Date | undefined {
  if (exported === undefined) return undefined;
  const time = Date.parse(exported);
  return Number.isFinite(time) ? new Date(time) : undefined;
}
