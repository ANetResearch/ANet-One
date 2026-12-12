/**
 * Rules for Markdown that comes from an agent or another computer (pure functions;
 * specs/anet-inbox-link.md, "Markdown"). The renderer is the chat's Streamdown renderer in its
 * untrusted mode; these rules decide which links may open.
 */

/** Only http and https links open, and only in the system browser. */
export function isRemoteLinkOpenable(url: string): boolean {
  try {
    const protocol = new URL(url).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * A fenced code block around text, for a tool's input or output: the fence is longer than any run
 * of backticks in the text, so the text cannot close it.
 */
export function codeFenceOf(text: string, language = ""): string {
  const longest = Math.max(0, ...[...text.matchAll(/`+/g)].map((match) => match[0].length));
  const fence = "`".repeat(Math.max(3, longest + 1));
  return `${fence}${language}\n${text.replace(/\n$/, "")}\n${fence}`;
}

/** The language of a tool's input: shell commands, JSON, else plain text. */
export function toolInputLanguageOf(tool: string, input: string): string {
  if (/^(bash|shell|sh|powershell)$/i.test(tool)) return "bash";
  const trimmed = input.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {
      return "text";
    }
  }
  return "text";
}
