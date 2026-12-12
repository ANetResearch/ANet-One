import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";

/**
 * Byte-identity check for the prompt registry migration (region "agent").
 *
 * The fixture was written once from the code before the migration with `PROMPT_GOLDEN_UPDATE=1`
 * and is never regenerated: the same builders, called with the same fixed inputs, must keep
 * producing exactly the same texts when they read through the registry.
 */
export function expectPromptGolden(fixtureName: string, actual: Record<string, string>): void {
  const path = fileURLToPath(
    new URL(`./fixtures/prompt-registry/${fixtureName}.json`, import.meta.url),
  );
  if (process.env.PROMPT_GOLDEN_UPDATE === "1") {
    if (!existsSync(dirname(path))) mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(actual, null, 2)}\n`, "utf8");
    return;
  }
  const expected = JSON.parse(readFileSync(path, "utf8")) as Record<string, string>;
  expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
  for (const [name, text] of Object.entries(expected)) {
    expect(actual[name], name).toBe(text);
  }
}

/** Reads one fixture value (for the per-entry default-text assertions). */
export function promptGoldenValue(fixtureName: string, name: string): string {
  const path = fileURLToPath(
    new URL(`./fixtures/prompt-registry/${fixtureName}.json`, import.meta.url),
  );
  const fixture = JSON.parse(readFileSync(path, "utf8")) as Record<string, string>;
  const value = fixture[name];
  if (typeof value !== "string") throw new Error(`Fixture ${fixtureName} has no value "${name}"`);
  return value;
}
