import type { FoldCountKind, FoldCounts, FoldPart, FoldSentence } from "@/task-screen/contract.js";

/** The order in which the sentence names the counts (section 4.1). */
export const FOLD_COUNT_ORDER: readonly FoldCountKind[] = [
  "read",
  "searched",
  "ran",
  "changed",
  "started",
  "used",
];

/** At most this many counts are named; further ones become "and more". */
export const FOLD_SENTENCE_LIMIT = 3;

export const EMPTY_FOLD_COUNTS: FoldCounts = {
  read: 0,
  searched: 0,
  ran: 0,
  changed: 0,
  started: 0,
  used: 0,
};

/**
 * The sentence a finished turn is folded into: up to three non-zero counts in the fixed order
 * Read, Searched the web, Ran, Changed, Started, Used, then "and more" when counts were left out.
 * A turn without tool calls has no parts (its final reply alone is shown).
 */
export function foldSentenceOf(counts: Partial<FoldCounts>): FoldSentence {
  const present: FoldPart[] = [];
  for (const kind of FOLD_COUNT_ORDER) {
    const count = counts[kind] ?? 0;
    if (Number.isFinite(count) && count > 0) present.push({ kind, count: Math.floor(count) });
  }
  return {
    parts: present.slice(0, FOLD_SENTENCE_LIMIT),
    more: present.length > FOLD_SENTENCE_LIMIT,
  };
}

/** Message ids of the parts (`taskScreen.fold.<kind>`, ICU plural on `n`). */
export function foldPartMessageId(kind: FoldCountKind): string {
  return `taskScreen.fold.${kind}`;
}

/**
 * The sentence as text. `format` is the window's message formatter; the join and "and more" are
 * messages too, so that each language uses its own punctuation (Chinese joins with "，"). The
 * sentence is in sentence case: the parts after the first start in lower case ("Read 12 files,
 * searched the web 4 times"), in the rules of `locale`; scripts without case are unchanged.
 */
export function formatFoldSentence(
  sentence: FoldSentence,
  format: (id: string, values: Record<string, string | number>) => string,
  locale?: string,
): string {
  if (sentence.parts.length === 0) return "";
  const parts = sentence.parts.map((part, index) => {
    const text = format(foldPartMessageId(part.kind), { n: part.count });
    return index === 0 ? text : lowerFirst(text, locale);
  });
  const list = parts.reduce((joined, part) =>
    format("taskScreen.fold.join", { a: joined, b: part }),
  );
  return sentence.more ? format("taskScreen.fold.andMore", { list }) : list;
}

/** Adds one tool call of a kind to the counts. */
export function addFoldCount(counts: FoldCounts, kind: FoldCountKind, by = 1): FoldCounts {
  return { ...counts, [kind]: counts[kind] + by };
}

function lowerFirst(text: string, locale: string | undefined): string {
  const first = text.codePointAt(0);
  if (first === undefined) return text;
  const head = String.fromCodePoint(first);
  let lowered: string;
  try {
    lowered = head.toLocaleLowerCase(locale);
  } catch {
    lowered = head.toLowerCase();
  }
  return lowered + text.slice(head.length);
}
