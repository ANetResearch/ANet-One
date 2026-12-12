/**
 * Plural arguments in message texts: `{count, plural, one {# item} other {# items}}`.
 *
 * The messages of Settings > Developer (packages/ui/src/settings/developer/messages) use this ICU
 * form so that each language can state its own plural categories (Russian needs `few` and `many`).
 * A branch is chosen by an exact `=N` selector, else by the locale's plural rules, else `other`;
 * `#` in the branch is replaced with the number. Other `{name}` placeholders, inside or outside a
 * branch, are left for the caller's simple replacement. A message without a plural argument is
 * returned unchanged.
 */
const PLURAL_START = /\{(\w+),\s*plural,/g;

/** Index of the brace that closes the one at `open`, or -1. */
function closingBrace(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    const char = text[index];
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function pluralBranches(body: string): Map<string, string> | undefined {
  const branches = new Map<string, string>();
  let index = 0;
  while (index < body.length) {
    while (index < body.length && /\s/u.test(body[index]!)) index += 1;
    if (index >= body.length) break;
    const selectorStart = index;
    while (index < body.length && body[index] !== "{" && !/\s/u.test(body[index]!)) index += 1;
    const selector = body.slice(selectorStart, index);
    while (index < body.length && /\s/u.test(body[index]!)) index += 1;
    if (!selector || body[index] !== "{") return undefined;
    const close = closingBrace(body, index);
    if (close < 0) return undefined;
    branches.set(selector, body.slice(index + 1, close));
    index = close + 1;
  }
  return branches.size > 0 ? branches : undefined;
}

export function formatMessagePlurals(
  message: string,
  values: Readonly<Record<string, string | number>>,
  locale: string,
): string {
  if (!message.includes("plural,")) return message;
  let rules: Intl.PluralRules | undefined;
  let result = "";
  let cursor = 0;
  PLURAL_START.lastIndex = 0;
  for (let match = PLURAL_START.exec(message); match; match = PLURAL_START.exec(message)) {
    const start = match.index;
    const end = closingBrace(message, start);
    if (end < 0) break;
    const branches = pluralBranches(message.slice(start + match[0].length, end));
    const raw = values[match[1]!];
    const count = typeof raw === "number" ? raw : Number(raw);
    if (!branches || raw === undefined || !Number.isFinite(count)) {
      PLURAL_START.lastIndex = end + 1;
      continue;
    }
    rules ??= new Intl.PluralRules(locale);
    const chosen =
      branches.get(`=${count}`) ?? branches.get(rules.select(count)) ?? branches.get("other") ?? "";
    result += message.slice(cursor, start) + chosen.replaceAll("#", String(count));
    cursor = end + 1;
    PLURAL_START.lastIndex = end + 1;
  }
  return result + message.slice(cursor);
}
