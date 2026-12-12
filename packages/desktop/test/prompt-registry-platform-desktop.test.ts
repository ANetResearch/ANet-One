/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the in-app browser capability description that the browser tool's discovery gives to the model.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builder must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PLATFORM_BROWSER_IAB_VISIBILITY_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";
import { createBrowserControlMainBridge } from "../src/host/browserControlMainBridge.js";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-desktop.json",
);

async function collect(): Promise<Record<string, string>> {
  const bridge = createBrowserControlMainBridge({
    getBackendIdentity: () => ({ id: "iab-1", generation: 1 }),
    postToMain: () => undefined,
  });
  try {
    const [browser] = await bridge.list();
    return { "browser.iab.capabilities": JSON.stringify(browser?.capabilities) };
  } finally {
    bridge.dispose();
  }
}

describe("prompt registry (platform): desktop golden texts", () => {
  it("produces the same bytes as before the migration", async () => {
    const actual = await collect();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1" && !existsSync(FIXTURE)) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, `${JSON.stringify(actual, null, 2)}\n`);
    }
    const expected = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });

  it("registers the text with a default equal to the fixture", () => {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    const capabilities = JSON.parse(fixture["browser.iab.capabilities"]!) as {
      browser: { description: string }[];
    };
    expect(defaultPromptText(PLATFORM_BROWSER_IAB_VISIBILITY_PROMPT)).toBe(
      capabilities.browser[0]!.description,
    );
  });
});
