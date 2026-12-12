/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the texts the CLI command center sends as the user's message — the /skill prompt and the
 * custom-command preamble of the terminal and headless paths.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builders must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildManualSkillPrompt } from "../src/command-center.js";
import { expandCliCustomCommandPrompt } from "../src/custom-command-expand.js";
import {
  PLATFORM_COMMAND_CUSTOM_ARGUMENTS_PROMPT,
  PLATFORM_COMMAND_CUSTOM_HEADER_PROMPT,
  PLATFORM_COMMAND_CUSTOM_SKILLS_PROMPT,
  PLATFORM_COMMAND_SKILL_NO_REQUEST_PROMPT,
  PLATFORM_COMMAND_SKILL_PROMPT,
  PLATFORM_COMMAND_SKILL_REQUEST_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-cli.json",
);

function command(content: string, skills?: string[]) {
  return {
    content,
    metadata: {
      name: "review",
      scope: "project",
      source: "anetone",
      ...(skills ? { skills } : {}),
    },
  };
}

function collect(): Record<string, string> {
  return {
    "skill.withTask": buildManualSkillPrompt("pdf-tools", "  Fill the form in invoice.pdf.\n "),
    "skill.noTask": buildManualSkillPrompt("pdf-tools", "   "),
    "custom.plain": expandCliCustomCommandPrompt({
      args: "",
      command: command("Review the staged changes.\n"),
    }).prompt,
    "custom.argumentsToken": expandCliCustomCommandPrompt({
      args: "src/app",
      command: command("Review $ARGUMENTS carefully.", ["code-review"]),
    }).prompt,
    "custom.trailingArguments": expandCliCustomCommandPrompt({
      args: " src/app --strict ",
      command: command("Review the staged changes.  \n", ["code-review", "security"]),
    }).prompt,
  };
}

describe("prompt registry (platform): CLI command golden texts", () => {
  it("produces the same bytes as before the migration", () => {
    const actual = collect();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1" && !existsSync(FIXTURE)) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, `${JSON.stringify(actual, null, 2)}\n`);
    }
    const expected = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });

  it("registers each text with a default equal to the fixture", () => {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(
      defaultPromptText(PLATFORM_COMMAND_SKILL_PROMPT, {
        skillName: "pdf-tools",
        request: defaultPromptText(PLATFORM_COMMAND_SKILL_REQUEST_PROMPT, {
          task: "Fill the form in invoice.pdf.",
        }),
      }),
    ).toBe(fixture["skill.withTask"]);
    expect(
      defaultPromptText(PLATFORM_COMMAND_SKILL_PROMPT, {
        skillName: "pdf-tools",
        request: defaultPromptText(PLATFORM_COMMAND_SKILL_NO_REQUEST_PROMPT),
      }),
    ).toBe(fixture["skill.noTask"]);
    const header = defaultPromptText(PLATFORM_COMMAND_CUSTOM_HEADER_PROMPT, {
      name: "review",
      scope: "project",
      source: "anetone",
    });
    expect(`${header}\n\nReview the staged changes.`).toBe(fixture["custom.plain"]);
    expect(
      [
        header,
        defaultPromptText(PLATFORM_COMMAND_CUSTOM_SKILLS_PROMPT, {
          skills: "`code-review`, `security`",
        }),
        "",
        "Review the staged changes.",
        "",
        defaultPromptText(PLATFORM_COMMAND_CUSTOM_ARGUMENTS_PROMPT, {
          arguments: "src/app --strict",
        }),
      ].join("\n"),
    ).toBe(fixture["custom.trailingArguments"]);
  });
});
