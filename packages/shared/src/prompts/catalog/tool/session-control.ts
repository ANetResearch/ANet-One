// Tool region: session-control tool descriptions and instructions.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built. Comments that explain why a text is
// worded as it is moved here with the text.
import { definePrompt } from "../../registry.js";

export const TOOL_LIST_SESSIONS_CLI_PROMPT = definePrompt({
  id: "tool.session-control.list-sessions-cli",
  title: "ListSessions description (CLI)",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of ListSessions in the standalone CLI, followed by the session-control usage list.",
  defaultText:
    "List authorized sessions and their actual available actions without resuming or navigating.",
});

export const TOOL_LIST_SESSIONS_APP_PROMPT = definePrompt({
  id: "tool.session-control.list-sessions-app",
  title: "ListSessions description (App)",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of ListSessions in the App, followed by the session-control usage list.",
  defaultText:
    'List App sessions across projects by case-insensitive title substring, not full-text message search. Search unarchived sessions first: omit archived or use archived:"exclude". If the target is not found, explicitly search archived:"only"; use archived:"include" or "only" immediately only when the user asks for archived sessions. A project filter narrows the search. searchScope.scopes reports searched ranges; empty results apply only there. Empty scopes means no range was successfully searched. Non-empty unavailableSources means partial coverage. availableActions reports supported operations. Does not resume or navigate.',
});

export const TOOL_READ_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.read-session",
  title: "ReadSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred ReadSession tool, followed by the session-control usage list.",
  defaultText:
    "Read a session summary or bounded history without execution, navigation or marking it read.",
});

export const TOOL_CREATE_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.create-session",
  title: "CreateSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred CreateSession tool, followed by the session-control usage list.",
  defaultText:
    "Create a root session and submit its first prompt. Creation and input admission are reported separately. A creation above the working limits is queued and reported as such; do not create it again. Does not steal focus.",
});

export const TOOL_FORK_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.fork-session",
  title: "ForkSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred ForkSession tool, followed by the session-control usage list.",
  defaultText:
    "Fork at an explicit stable message boundary. Does not copy running tools, permission approvals, pending inputs, or change workspace files. Does not send a prompt.",
});

export const TOOL_SEND_TO_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.send-to-session",
  title: "SendToSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred SendToSession tool, followed by the session-control usage list.",
  defaultText:
    "Submit input to the target session owner. When the target is working, the result states whether the message joined its current work or waits for the current step; follow its feedback and do not send the same message again. Preserve the target model, mode and permissions.",
});

export const TOOL_WAIT_SESSIONS_PROMPT = definePrompt({
  id: "tool.session-control.wait-sessions",
  title: "WaitSessions description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred WaitSessions tool, followed by the session-control usage list.",
  defaultText:
    "Wait for the exact create/send operations, using any or all. timeoutMs=0 queries now. Cancelling this wait does not stop target execution. Never wait for your own future completion.",
});

export const TOOL_INTERRUPT_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.interrupt-session",
  title: "InterruptSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred InterruptSession tool, followed by the session-control usage list.",
  defaultText:
    "Interrupt only expectedExecutionId. A changed execution is rejected; session history is retained.",
});

export const TOOL_RENAME_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.rename-session",
  title: "RenameSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred RenameSession tool, followed by the session-control usage list.",
  defaultText: "Set the target session title through its metadata owner.",
});

export const TOOL_LIST_PROJECTS_PROMPT = definePrompt({
  id: "tool.session-control.list-projects",
  title: "ListProjects description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred ListProjects tool (App only), followed by the session-control usage list.",
  defaultText:
    "List projects in trusted discovery scopes across connected sources without starting a session. searchScope.scopes reports successfully searched ranges; empty results mean no matches only there. Empty scopes means no range was successfully searched. Non-empty unavailableSources means partial coverage. Discovery does not grant read or control access.",
});

export const TOOL_OPEN_SESSION_PROMPT = definePrompt({
  id: "tool.session-control.open-session",
  title: "OpenSession description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred OpenSession tool (App only), followed by the session-control usage list.",
  defaultText:
    "Explicitly open the session in the UI bound to this caller. Unavailable UI is reported without fallback navigation.",
});

export const TOOL_SET_SESSION_ARCHIVED_PROMPT = definePrompt({
  id: "tool.session-control.set-session-archived",
  title: "SetSessionArchived description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred SetSessionArchived tool (App only), followed by the session-control usage list.",
  defaultText: "Archive or restore a product session. Archiving does not interrupt its execution.",
});

export const TOOL_SET_SESSION_PINNED_PROMPT = definePrompt({
  id: "tool.session-control.set-session-pinned",
  title: "SetSessionPinned description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred SetSessionPinned tool (App only), followed by the session-control usage list.",
  defaultText: "Pin or unpin a product session without changing its execution.",
});

export const TOOL_LIST_COMPUTERS_PROMPT = definePrompt({
  id: "tool.session-control.list-computers",
  title: "ListComputers description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Description of the deferred ListComputers tool (App only), followed by the session-control usage list.",
  defaultText:
    "List this computer and the owner's other computers known to ANet Inbox, with whether each is available and whether a subtask can be sent to it now (`acceptsWork`). The owner's switch on the other computer for work from this one is checked only when the subtask is sent. Empty when ANet Inbox is not installed. Does not start any work.",
});

export const TOOL_SESSION_CONTROL_INSTRUCTIONS_PROMPT = definePrompt({
  id: "tool.session-control.instructions",
  title: "Session control usage instructions",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    'Usage list shared by every session-control tool, one instruction per line, rendered under "Usage:" in each description.',
  defaultText: [
    "Target an existing session by its sessionId. When you do not know the id, find it with ListSessions by title substring; never infer identity from a title or a path.",
    "Create or send work only when authorized by the user or an existing delegation. Keep the target session's permissions; this tool never approves its later permission requests.",
    "Accepted or queued means admitted, not completed. Wait for the returned operation, and surface needs_attention to the user.",
  ].join("\n"),
});

/**
 * 重试指令只给真正收 `retryOf` 的写工具（规格 0.14）。
 *
 * 过去这一条和其余三条一起发给全部 12 个工具，于是 ListSessions 这类只读工具也被告知一个它
 * 不接受的参数——模型可见文案必须与该工具的 schema 一致，否则就是在教它传会被拒的字段。
 */
export const TOOL_SESSION_CONTROL_RETRY_PROMPT = definePrompt({
  id: "tool.session-control.retry",
  title: "Session control retry instruction",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Last usage line of the session-control tools that accept retryOf: how to reconcile an inconclusive result.",
  defaultText:
    "An inconclusive result needs reconciliation, not a fresh call: take the requestId from that result and pass it as `retryOf`. Otherwise leave `retryOf` out — there is no requestId input to set.",
});

export const TOOL_SESSION_CONTROL_UNSETTLED_PROMPT = definePrompt({
  id: "tool.session-control.unsettled",
  title: "Session control unsettled request",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/session-control/index.ts"],
  description:
    "Text added to a session-control error when a write request timed out or was cancelled before its receipt: the request identity to retry with.",
  placeholders: ["requestId"],
  defaultText: `This request may already have been admitted. Its identity is requestId={{requestId}}: to retry this exact request, pass it as \`retryOf\`. Do not start a new request.`,
});
