/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the refusal the adapters return instead of a coordinate frame reference whose raster cannot be
 * delivered. The frame contract is mocked so that the reference text is recognised.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builder must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  PLATFORM_ADAPTER_FRAME_REFERENCE_UNAVAILABLE_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";
import { undeliverableFrameReferenceText } from "../src/model/tool-result-media-projection.js";

vi.mock("@anet-one/anet-one-cua/frame-contract", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  containsOfficialCuaImageRefCredentialText: (text: string) => text.includes("image_ref"),
}));

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-adapters-frame.json",
);

function collect(): Record<string, string> {
  const frameRef = JSON.stringify({
    image_ref: { frame_id: "frame-1", width: 1, height: 1, actionable: true },
  });
  return {
    "tool.frameReferenceStripped":
      undeliverableFrameReferenceText([{ type: "text", text: frameRef }], { stripMedia: true }) ??
      "",
    "tool.frameReferenceUnpaired":
      undeliverableFrameReferenceText([{ type: "text", text: frameRef }], {}) ?? "",
  };
}

describe("prompt registry (platform): coordinate frame refusal golden text", () => {
  it("produces the same bytes as before the migration", () => {
    const actual = collect();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1" && !existsSync(FIXTURE)) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, `${JSON.stringify(actual, null, 2)}\n`);
    }
    const expected = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });

  it("registers the text with a default equal to the fixture", () => {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    const text = defaultPromptText(PLATFORM_ADAPTER_FRAME_REFERENCE_UNAVAILABLE_PROMPT);
    expect(text).toBe(fixture["tool.frameReferenceStripped"]);
    expect(text).toBe(fixture["tool.frameReferenceUnpaired"]);
  });
});
