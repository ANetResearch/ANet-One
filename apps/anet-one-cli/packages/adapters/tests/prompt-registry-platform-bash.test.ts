/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the Bash result text that explains lost command output (temp filesystem full or out of inodes).
 * The file-system statistics are mocked.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builder must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  PLATFORM_ADAPTER_BASH_OUTPUT_LOST_INODES_PROMPT,
  PLATFORM_ADAPTER_BASH_OUTPUT_LOST_SPACE_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";

const statfsResults: Array<{ bavail: bigint; bsize: bigint; files: bigint; ffree: bigint }> = [];

vi.mock("node:fs/promises", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  statfs: async () => statfsResults.shift(),
}));

const { diagnoseLostBashOutput } = await import("../src/exec/bash-file-output.js");

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-adapters-bash.json",
);

async function collect(): Promise<Record<string, string>> {
  statfsResults.push(
    { bavail: 1024n, bsize: 4096n, files: 1000000n, ffree: 500000n },
    { bavail: 1048576n, bsize: 4096n, files: 1000000n, ffree: 12n },
  );
  return {
    "bash.outputLostSpace": (await diagnoseLostBashOutput("/tmp/anet-out/cmd-1.log")) ?? "",
    "bash.outputLostInodes": (await diagnoseLostBashOutput("/tmp/anet-out/cmd-2.log")) ?? "",
  };
}

describe("prompt registry (platform): lost Bash output golden texts", () => {
  it("produces the same bytes as before the migration", async () => {
    const actual = await collect();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1" && !existsSync(FIXTURE)) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, `${JSON.stringify(actual, null, 2)}\n`);
    }
    const expected = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });

  it("registers the texts with defaults equal to the fixture", () => {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(
      defaultPromptText(PLATFORM_ADAPTER_BASH_OUTPUT_LOST_SPACE_PROMPT, {
        outputDirectory: "/tmp/anet-out",
        availableMegabytes: "4",
      }),
    ).toBe(fixture["bash.outputLostSpace"]);
    expect(
      defaultPromptText(PLATFORM_ADAPTER_BASH_OUTPUT_LOST_INODES_PROMPT, {
        outputDirectory: "/tmp/anet-out",
        freeInodes: "12",
      }),
    ).toBe(fixture["bash.outputLostInodes"]);
  });
});
