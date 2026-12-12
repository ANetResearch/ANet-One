/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the refusals the workflow escalation registry returns when the main agent answers a question
 * that is already answered, no longer awaited, or unknown.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same registry must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PLATFORM_WORKFLOW_QUESTION_ALREADY_RESOLVED_PROMPT,
  PLATFORM_WORKFLOW_QUESTION_NOT_IN_FLIGHT_PROMPT,
  PLATFORM_WORKFLOW_QUESTION_UNKNOWN_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";
import { createWorkflowEscalationRegistry } from "../src/app/workflow-escalation-registry.js";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-escalation.json",
);

function collect(): Record<string, string> {
  const registry = createWorkflowEscalationRegistry();
  const park = (qid: string) =>
    registry.park(
      { qid, runId: "run-1", actor: "actor#1@1", question: "Which branch?", askedAt: 1 },
      () => undefined,
    );
  park("q-1.1");
  registry.resolve("q-1.1", "main");
  park("q-1.2");
  registry.withdraw("q-1.2");
  return {
    alreadyResolved: JSON.stringify(registry.resolve("q-1.1", "main")),
    runNotInFlight: JSON.stringify(registry.resolve("q-1.2", "main")),
    unknownQuestion: JSON.stringify(registry.resolve("q-9.9", "main")),
  };
}

describe("prompt registry (platform): escalation registry golden texts", () => {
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
    const messageOf = (key: string) => (JSON.parse(fixture[key]!) as { message: string }).message;
    expect(
      defaultPromptText(PLATFORM_WORKFLOW_QUESTION_ALREADY_RESOLVED_PROMPT, {
        questionId: "q-1.1",
      }),
    ).toBe(messageOf("alreadyResolved"));
    expect(
      defaultPromptText(PLATFORM_WORKFLOW_QUESTION_NOT_IN_FLIGHT_PROMPT, { questionId: "q-1.2" }),
    ).toBe(messageOf("runNotInFlight"));
    expect(
      defaultPromptText(PLATFORM_WORKFLOW_QUESTION_UNKNOWN_PROMPT, { questionId: "q-9.9" }),
    ).toBe(messageOf("unknownQuestion"));
  });
});
