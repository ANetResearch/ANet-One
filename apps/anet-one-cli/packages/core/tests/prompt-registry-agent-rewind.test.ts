import { describe, it } from "vitest";
import { createMessageId, createSessionId } from "@anet-one/contracts";
import {
  formatConversationForkNoticeBody,
  formatConversationRewindNoticeBody,
  formatWorkspaceForkAtMessageNoticeBody,
  formatWorkspaceForkNoticeBody,
  formatWorkspaceRewindNoticeBody,
} from "../src/runtime/helpers/rewind.js";
import { expectPromptGolden } from "./prompt-registry-agent-golden.js";

const FIXTURE = "agent-rewind";

const checkpoint = {
  checkpointId: "cp_1",
  messageId: createMessageId("msg_1"),
  snapshotRef: "snap_1",
};
const restoredFiles = [
  { action: "restored", path: "src/a.ts" },
  { action: "deleted", path: "src/b.ts" },
];

export function collectRewindPrompts(): Record<string, string> {
  const out: Record<string, string> = {};
  out["conversation.preview"] = formatConversationRewindNoticeBody({
    keptMessageCount: 3,
    preview: "fix it",
    rewindId: "rw_1",
    targetMessageId: createMessageId("msg_1"),
  });
  out["conversation.noPreview"] = formatConversationRewindNoticeBody({
    keptMessageCount: 0,
    rewindId: "rw_2",
    targetMessageId: createMessageId("msg_2"),
  });
  out["workspace.files"] = formatWorkspaceRewindNoticeBody({
    checkpoint: checkpoint as never,
    evaluation: { strategy: "checkpoint" } as never,
    restoredFiles: restoredFiles as never,
    rewindId: "rw_3",
  });
  out["workspace.noFiles"] = formatWorkspaceRewindNoticeBody({
    checkpoint: checkpoint as never,
    evaluation: { strategy: "checkpoint" } as never,
    restoredFiles: [],
    rewindId: "rw_4",
  });
  out["fork.checkpoint"] = formatWorkspaceForkNoticeBody({
    checkpoint: checkpoint as never,
    parentSessionId: createSessionId("sess_parent"),
    restoredFiles: restoredFiles as never,
  });
  out["fork.checkpoint.noFiles"] = formatWorkspaceForkNoticeBody({
    checkpoint: checkpoint as never,
    parentSessionId: createSessionId("sess_parent"),
    restoredFiles: [],
  });
  out["fork.message"] = formatWorkspaceForkAtMessageNoticeBody({
    parentSessionId: createSessionId("sess_parent"),
    restoredFiles: restoredFiles as never,
    targetMessageId: createMessageId("msg_1"),
    undoneCheckpointCount: 2,
  });
  out["fork.message.noFiles"] = formatWorkspaceForkAtMessageNoticeBody({
    parentSessionId: createSessionId("sess_parent"),
    restoredFiles: [],
    targetMessageId: createMessageId("msg_1"),
    undoneCheckpointCount: 0,
  });
  out["fork.conversation"] = formatConversationForkNoticeBody({
    parentSessionId: createSessionId("sess_parent"),
    targetMessageId: createMessageId("msg_1"),
  });
  return out;
}

describe("prompt registry golden: agent rewind and fork notices", () => {
  it("keeps the rewind and fork notices byte-identical", () => {
    expectPromptGolden(FIXTURE, collectRewindPrompts());
  });
});
