// Reads the entries of an ANet One message file (`packages/ui/src/**/messages/<locale>.ts` and the
// locale tables of `packages/ui/src/i18n/locales/`). Used by the copy-terms check of
// scripts/anet-checks.mjs and by its tests; it has no side effects, so it can be imported.

// Entries `"key": <string literal> [+ <string literal>]...` of a message file. String literals are
// double-quoted, single-quoted or template literals without substitutions.
export function messageEntries(text) {
  const entries = [];
  const keyRe = /^\s*("(?:[^"\\\n]|\\.)*")\s*:\s*/gm;
  let m;
  while ((m = keyRe.exec(text))) {
    let at = keyRe.lastIndex;
    const parts = [];
    for (;;) {
      const lit = stringLiteralAt(text, at);
      if (!lit) break;
      parts.push(lit.value);
      at = lit.end;
      const plus = /^\s*\+\s*/.exec(text.slice(at, at + 200));
      if (!plus) break;
      at += plus[0].length;
    }
    if (parts.length) entries.push([JSON.parse(m[1]), parts.join("")]);
  }
  return entries;
}

function stringLiteralAt(text, at) {
  const q = text[at];
  if (q !== '"' && q !== "'" && q !== "`") return null;
  let i = at + 1;
  let raw = "";
  while (i < text.length && text[i] !== q) {
    if (text[i] === "\\") {
      raw += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (q === "`" && text[i] === "$" && text[i + 1] === "{") return null;
    if (q !== "`" && text[i] === "\n") return null;
    raw += text[i++];
  }
  if (i >= text.length) return null;
  const value = raw.replace(
    /\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g,
    (_, e) => {
      if (e[0] === "u") return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ""), 16));
      if (e[0] === "x" && e.length === 3) return String.fromCharCode(parseInt(e.slice(1), 16));
      return { n: "\n", t: "\t", r: "\r", "\n": "" }[e] ?? e;
    },
  );
  return { value, end: i + 1 };
}
