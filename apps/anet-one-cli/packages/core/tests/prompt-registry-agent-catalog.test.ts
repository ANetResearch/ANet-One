import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AGENT_PROMPTS } from "@anet-one/shared/prompts";

/**
 * Cross-check of the catalogue against the golden fixtures of region "agent".
 *
 * Every literal piece of every registered default text (the text between placeholders) must occur
 * in a text the unmodified builders produced. This proves that the catalogue holds the wording the
 * code sent before the migration, independently of how the code now joins the pieces.
 */
const FIXTURES = [
  "agent-context",
  "agent-runtime",
  "agent-title",
  "agent-longtail",
  "agent-rewind",
];

/**
 * Entries whose text no golden case produces (the fixed inputs do not reach these branches). Their
 * wording was compared by hand with the committed sources named in each entry's `usedIn`.
 */
const NOT_COVERED_BY_GOLDEN = new Set<string>([
  "reminder.interrupted",
  "reminder.interrupted.tool-use",
  "reminder.stream-recovery.not-executed",
  "reminder.stream-recovery.unknown-state",
  "workflow.delivery.artifacts-short",
  "workflow.scheduler.planner.nodes",
  "compaction.restored-file.too-large",
  "memory.dream.updated",
  "memory.dream.files-changed",
  "memory.dream.stale-copy",
]);

function fixtureTexts(): string[] {
  return FIXTURES.flatMap((name) => {
    const path = fileURLToPath(new URL(`./fixtures/prompt-registry/${name}.json`, import.meta.url));
    return Object.values(JSON.parse(readFileSync(path, "utf8")) as Record<string, string>);
  });
}

function literalPieces(template: string): string[] {
  return template
    .split(/\{\{[A-Za-z][A-Za-z0-9_]*\}\}/u)
    .filter((piece) => piece.trim().length > 0);
}

describe("prompt registry catalogue: agent", () => {
  it("lists every entry once", () => {
    const ids = AGENT_PROMPTS.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("holds the wording the builders produced before the migration", () => {
    const texts = fixtureTexts();
    const missing: string[] = [];
    for (const entry of AGENT_PROMPTS) {
      if (NOT_COVERED_BY_GOLDEN.has(entry.id)) continue;
      for (const piece of literalPieces(entry.defaultText)) {
        if (!texts.some((text) => text.includes(piece))) {
          missing.push(`${entry.id}: ${JSON.stringify(piece.slice(0, 80))}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
