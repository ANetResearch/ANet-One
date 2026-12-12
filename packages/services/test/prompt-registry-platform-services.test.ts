/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the texts the services send to a model — the Git commit message request and the fixed sentences
 * of the topic history file attached to bot group inputs.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builders must produce the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GitCommitMessageGenerator } from "../src/git/gitCommitMessageGenerator.js";
import { createTopicHistoryAttachment } from "../src/bots/topicHistoryAttachment.js";
import {
  PLATFORM_BOT_TOPIC_HISTORY_NOTICE_PROMPT,
  PLATFORM_BOT_TOPIC_HISTORY_RESOURCES_PROMPT,
  PLATFORM_DESKTOP_COMMIT_MESSAGE_NO_DIFF_PROMPT,
  PLATFORM_DESKTOP_COMMIT_MESSAGE_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-services.json",
);

async function commitPrompt(params: Record<string, unknown>): Promise<string> {
  let prompt = "";
  const selection = { providerId: "provider-a", modelId: "model-a" };
  const generator = new GitCommitMessageGenerator({
    currentModelProvider: { readCurrentModel: async () => selection },
    textGenerator: {
      generateText: async (input) => {
        prompt = input.prompt;
        return { text: "feat: add the parser", selection };
      },
    },
  });
  await generator.generate({ workspacePath: "/work/repo", ...params } as never);
  return prompt;
}

async function collect(): Promise<Record<string, string>> {
  const files = Array.from({ length: 22 }, (_, index) => ({
    kind: index % 2 === 0 ? "modified" : "added",
    repoRelativePath: `src/module-${index}.ts`,
    added: index + 1,
    removed: index,
  }));
  const out: Record<string, string> = {};
  out["commit.full"] = await commitPrompt({
    branchName: " feature/parser ",
    locale: "zh-CN",
    files,
    diffs: [
      { path: "src/module-0.ts", patch: "@@ -1 +1 @@\n-old\n+new\n" },
      { path: "src/module-1.ts", summary: "Binary file" },
      { path: "src/module-2.ts" },
      { path: "src/big.ts", patch: `@@ -1 +1 @@\n${"+x\n".repeat(1500)}` },
    ],
    conversationContext: {
      omittedMessageCount: 3,
      messages: [
        { role: "user", content: "Please add a parser for the config file.\r\n\r\n\r\nThanks." },
        { role: "assistant", content: "Added the parser and tests.  \nDone." },
      ],
    },
  });
  out["commit.minimal"] = await commitPrompt({
    branchName: null,
    locale: "en-US",
    files: [],
    diffs: [],
  });
  const batch = {
    hasGap: true,
    messages: [
      {
        id: "m1",
        createdAt: Date.UTC(2026, 0, 2, 3, 4, 5),
        senderName: "Alex",
        senderId: "ou_1",
        text: "Can we ship the parser today?",
        attachments: [{ name: "spec.pdf", kind: "file" }],
      },
      {
        id: "m2",
        createdAt: Date.UTC(2026, 0, 2, 3, 5, 0),
        senderName: "",
        senderId: "ou_2",
        parentId: "m1",
        text: "Yes, after review.",
      },
    ],
  };
  out["topic.withResources"] =
    createTopicHistoryAttachment(batch as never, "input-1", "Parser release")?.textContent ?? "";
  out["topic.plain"] =
    createTopicHistoryAttachment(
      { hasGap: false, messages: [batch.messages[1]] } as never,
      "input-2",
      "Parser release",
    )?.textContent ?? "";
  return out;
}

describe("prompt registry (platform): services golden texts", () => {
  it("produces the same bytes as before the migration", async () => {
    const actual = await collect();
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
      defaultPromptText(PLATFORM_DESKTOP_COMMIT_MESSAGE_PROMPT, {
        branchName: "(detached or unknown)",
        language: "English",
        conversationContext: "(not provided)",
        changedFiles: "- (no file summary available)",
        diffExcerpts: defaultPromptText(PLATFORM_DESKTOP_COMMIT_MESSAGE_NO_DIFF_PROMPT),
      }),
    ).toBe(fixture["commit.minimal"]);
    const full = fixture["commit.full"]!;
    const head = defaultPromptText(PLATFORM_DESKTOP_COMMIT_MESSAGE_PROMPT, {
      branchName: "feature/parser",
      language: "Chinese",
      conversationContext: "C",
      changedFiles: "F",
      diffExcerpts: "D",
    });
    expect(full.startsWith(head.slice(0, head.indexOf("\nC\n")))).toBe(true);
    for (const key of ["topic.withResources", "topic.plain"]) {
      expect(fixture[key]).toContain(
        `\n\n${defaultPromptText(PLATFORM_BOT_TOPIC_HISTORY_NOTICE_PROMPT)}\n\n`,
      );
    }
    expect(
      fixture["topic.withResources"]!.endsWith(
        `\n\n${defaultPromptText(PLATFORM_BOT_TOPIC_HISTORY_RESOURCES_PROMPT)}`,
      ),
    ).toBe(true);
  });
});
