/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the texts the model adapters insert into requests — the empty-content and removed-thinking
 * placeholders, the unreadable-media notices, the tool-result media introduction and the git status
 * truncation note of the environment context (the coordinate frame refusal is covered by
 * prompt-registry-platform-frame.test.ts, which needs a mocked frame contract).
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builders must produce the same bytes.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ModelInputMessage } from "@anet-one/contracts";
import { describe, expect, it } from "vitest";
import { resolveGitSnapshot } from "../src/context/git-snapshot.js";
import {
  normalizeReasoningHistory,
  removeRejectedReasoning,
} from "../src/model/reasoning-history-normalization.js";
import { toAiSdkMessages } from "../src/model/transform.js";
import {
  PLATFORM_ADAPTER_EMPTY_ASSISTANT_CONTENT_PROMPT,
  PLATFORM_ADAPTER_EMPTY_USER_CONTENT_PROMPT,
  PLATFORM_ADAPTER_IMAGE_UNREADABLE_PROMPT,
  PLATFORM_ADAPTER_THINKING_REMOVED_PROMPT,
  PLATFORM_ADAPTER_TOOL_RESULT_MEDIA_INTRO_PROMPT,
  PLATFORM_ADAPTER_VIDEO_UNREADABLE_PROMPT,
  PLATFORM_CONTEXT_GIT_STATUS_TRUNCATED_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-adapters.json",
);

function texts(value: unknown): string {
  return JSON.stringify(value);
}

async function gitStatusTail(): Promise<string> {
  const directory = mkdtempSync(join(tmpdir(), "prompt-registry-git-"));
  try {
    execFileSync("git", ["init", "-q"], { cwd: directory });
    for (let index = 0; index < 80; index += 1) {
      writeFileSync(join(directory, `untracked-file-with-a-long-name-${index}.txt`), "x");
    }
    const snapshot = await resolveGitSnapshot(directory);
    return (snapshot.gitStatusLines ?? []).at(-1) ?? "";
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

async function collect(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  out["user.emptyContent"] = texts(
    toAiSdkMessages([
      { role: "user", content: "" },
      { role: "user", content: [] },
    ]),
  );
  out["user.brokenImage"] = texts(
    toAiSdkMessages([
      {
        role: "user",
        content: [{ type: "image", mediaType: "image/png", dataUrl: "data:image/png;base64," }],
      },
    ] as ModelInputMessage[]),
  );
  out["user.brokenVideo"] = texts(
    toAiSdkMessages([
      {
        role: "user",
        content: [{ type: "video", mediaType: "video/mp4", dataUrl: "data:video/mp4;base64," }],
      },
    ] as ModelInputMessage[]),
  );
  out["tool.brokenImage"] = texts(
    toAiSdkMessages(
      [
        {
          role: "tool",
          content: [{ type: "image", mediaType: "image/png", dataUrl: "data:image/png;base64," }],
          toolCallId: "call_1",
          toolName: "Read",
        },
      ] as ModelInputMessage[],
      { providerKind: "anthropic", supportsImages: true } as never,
    ),
  );
  out["tool.mediaIntro"] = texts(
    toAiSdkMessages(
      [
        {
          role: "tool",
          content: [
            {
              type: "image",
              mediaType: "image/jpeg",
              dataUrl: "data:image/jpeg;base64,cmVhZC1pbWFnZQ==",
              source: { id: "read-image", kind: "inline", placeholder: "Read image" },
            },
          ],
          toolCallId: "call_2",
          toolName: "Read",
        },
      ] as ModelInputMessage[],
      { providerKind: "openai-compatible" } as never,
    ),
  );
  out["assistant.thinkingRemoved"] = texts(
    removeRejectedReasoning([
      {
        role: "assistant",
        content: [
          { type: "reasoning", text: "signed", providerOptions: { anthropic: { signature: "s" } } },
          { type: "reasoning", text: "unsigned" },
          { type: "text", text: "  " },
        ],
      },
      { role: "user", content: "next" },
    ] as ModelInputMessage[]),
  );
  out["assistant.emptyContent"] = texts(
    normalizeReasoningHistory(
      [
        {
          role: "assistant",
          providerId: "provider-a",
          modelId: "model-a",
          content: [
            {
              type: "reasoning",
              text: "signed",
              providerOptions: { anthropic: { signature: "s" } },
            },
          ],
        },
        { role: "user", content: "next" },
      ] as ModelInputMessage[],
      { providerId: "provider-b", modelId: "model-b" } as never,
    ),
  );
  out["context.gitStatusTruncated"] = await gitStatusTail();
  return out;
}

describe("prompt registry (platform): adapter golden texts", () => {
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
    const contains = (key: string, text: string) =>
      expect(fixture[key]).toContain(JSON.stringify(text));
    contains("user.emptyContent", defaultPromptText(PLATFORM_ADAPTER_EMPTY_USER_CONTENT_PROMPT));
    contains("user.brokenImage", defaultPromptText(PLATFORM_ADAPTER_IMAGE_UNREADABLE_PROMPT));
    contains("tool.brokenImage", defaultPromptText(PLATFORM_ADAPTER_IMAGE_UNREADABLE_PROMPT));
    contains("user.brokenVideo", defaultPromptText(PLATFORM_ADAPTER_VIDEO_UNREADABLE_PROMPT));
    contains(
      "tool.mediaIntro",
      defaultPromptText(PLATFORM_ADAPTER_TOOL_RESULT_MEDIA_INTRO_PROMPT, { toolName: "Read" }),
    );
    contains(
      "assistant.thinkingRemoved",
      defaultPromptText(PLATFORM_ADAPTER_THINKING_REMOVED_PROMPT),
    );
    contains(
      "assistant.emptyContent",
      defaultPromptText(PLATFORM_ADAPTER_EMPTY_ASSISTANT_CONTENT_PROMPT),
    );
    expect(
      defaultPromptText(PLATFORM_CONTEXT_GIT_STATUS_TRUNCATED_PROMPT, { toolName: "Bash" }),
    ).toBe(fixture["context.gitStatusTruncated"]);
  });
});
