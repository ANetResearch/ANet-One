// Tool region: descriptions of the core tools and the prompts they send to auxiliary models.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built. Comments that explain why a text is
// worded as it is moved here with the text.
import { definePrompt } from "../../registry.js";

// Shared body of the native and local ToolSearch descriptions; the two entries are complete texts.
function toolSearchDescription(
  opening: string,
  callingConvention: string,
  resultNote: string,
): string {
  return `${opening}

Deferred tools appear by name in <system-reminder> messages. Until fetched, only the name is known — there is no parameter schema, so the tool cannot be invoked. This tool takes a query, matches it against the deferred tool list, and returns the matched tools' complete JSONSchema definitions inside a <functions> block. ${callingConvention}

Result format: each matched tool appears as one <function>{"description": "...", "name": "...", "parameters": {...}}</function> line inside the <functions> block${resultNote}

Query forms:
Regular expressions are not supported. Use space-separated keywords for broad searches, or "select:<name>[,<name>...]" for exact tool names. Characters such as "|" and ".*" are treated literally. For example, use "shell terminal execute command".

- "select:TaskStop,mcp__byob__browser_navigate" — fetch these exact deferred tools by name
- "notebook jupyter" — keyword search, up to max_results best matches
- "+slack send" — require "slack" in the name, rank by remaining terms`;
}

/**
 * avoidCommands is the list of shell commands a dedicated tool replaces (find and grep are
 * dropped from it when embedded search routes searches through Bash).
 */
export const TOOL_BASH_PROMPT = definePrompt({
  id: "tool.bash",
  title: "Bash tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/bash-prompt.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/bash.ts",
  ],
  description:
    "Provider-facing description of the Bash tool; sent with every request that offers Bash.",
  placeholders: ["avoidCommands", "defaultTimeoutMs", "maxTimeoutMs", "foregroundSleepMinSeconds"],
  defaultText: [
    "Executes a bash command and returns its output.",
    "",
    "- `cd` carries to the next call only in the main session, if the command succeeds and ends inside the working directories. Outside them the shell returns to the start folder; otherwise it stays where it was. Prefer absolute paths — `cd` in a compound command can trigger a permission prompt. Shell state (env vars, functions) does not persist; the shell is initialized from the user's profile.",
    `- IMPORTANT: Avoid using this tool to run {{avoidCommands}} commands, unless explicitly instructed or after you have verified that a dedicated tool cannot accomplish your task. Instead, use the appropriate dedicated tool as this will provide a much better experience for the user.`,
    "- Command output is displayed to you, not reliably to the user.",
    "- Workspace-controlled adb executables are blocked. Installed SDK adb outside the workspace is allowed; bare adb resolves through SDK paths and absolute PATH entries. Use an SDK absolute path if it is only configured in shell startup files. Android MCP tools are optional.",
    // 显式后台命令提交后清除前台 deadline，上限只约束前台命令。
    `- \`timeout\` is in milliseconds: default {{defaultTimeoutMs}}, max {{maxTimeoutMs}} for a foreground command.`,
    // 前台长 sleep 在 validateInput 被拒（bash-semantics.ts），描述与规则读同一个阈值常量。
    // main 与子代理没有 TaskOutput，等后台命令就是结束本轮、等完成通知；不要反复读输出文件轮询。
    `- \`run_in_background\` runs the command detached: it keeps running across turns and re-invokes you when it exits. No \`&\` needed. You will be notified when it exits — do not poll its output file while waiting. Foreground \`sleep\` of {{foregroundSleepMinSeconds}} seconds or more is blocked; to wait on a condition, run an until-loop with \`run_in_background\`.`,
    "",
    "# Git",
    "- Interactive flags (`-i`, e.g. `git rebase -i`, `git add -i`) are not supported in this environment.",
    "- Use the `gh` CLI for GitHub operations (PRs, issues, API).",
    "- GitHub notifies the owner of any `@name` written in a PR, issue, or comment. Write a bare `@name` only for a real login you mean to notify. Put roles, placeholders, and code (`@human`, `@reviewer`, `@types/node`) in backticks or drop the `@`, even when copied from project files.",
    "- Commit or push only when the user asks. If on the default branch, branch first.",
  ].join("\n"),
});

export const TOOL_READ_PROMPT = definePrompt({
  id: "tool.read",
  title: "Read tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/read.ts"],
  description:
    "Provider-facing description of the Read tool; sent with every request that offers Read.",
  placeholders: ["defaultMaxLines"],
  defaultText: [
    "Reads a file from the local filesystem.",
    "",
    "- `file_path` must be an absolute path.",
    `- Reads up to {{defaultMaxLines}} lines by default.`,
    "- When you already know which part of the file you need, only read that part. This can be important for larger files.",
    "- Results are returned using cat -n format, with line numbers starting at 1",
    "- Reads images (PNG, JPG, …) and presents them visually.",
    "- Reads videos (MP4, MOV, WEBM, …) and presents them as video input (subject to ANet One's video input limit).",
    "- Reading a directory, a missing file, or an empty file returns an error or system reminder rather than content.",
    "- Do NOT re-read a file you just edited to verify — Edit/Write would have errored if the change failed, and the harness tracks file state for you.",
  ].join("\n"),
});

export const TOOL_READ_PDF_PROMPT = definePrompt({
  id: "tool.read.pdf",
  title: "Read tool PDF sentence",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/read-pdf.ts"],
  description:
    "Sentence appended to the image line of the Read description when the current model accepts PDF input.",
  defaultText:
    'Reads PDFs via the `pages` parameter (e.g. "1-5", max 20 pages/request; required for PDFs over 10 pages).',
});

export const TOOL_WRITE_PROMPT = definePrompt({
  id: "tool.write",
  title: "Write tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/write.ts"],
  description:
    "Provider-facing description of the Write tool; sent with every request that offers Write.",
  defaultText: [
    "Writes a file to the local filesystem, overwriting if one exists.",
    "",
    "When to use: creating a new file, or fully replacing one you've already Read. Overwriting an existing file you haven't Read will fail. For partial changes, use Edit instead.",
  ].join("\n"),
});

export const TOOL_EDIT_PROMPT = definePrompt({
  id: "tool.edit",
  title: "Edit tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/edit.ts"],
  description:
    "Provider-facing description of the Edit tool; sent with every request that offers Edit.",
  defaultText: [
    "Performs exact string replacement in a file.",
    "",
    "- You must Read the file in this conversation before editing, or the call will fail.",
    "- `old_string` must match the file exactly, including indentation, and be unique — the edit fails otherwise. Strip the Read line prefix (line number + tab) before matching.",
    "- `replace_all: true` replaces every occurrence instead.",
  ].join("\n"),
});

export const TOOL_APPLY_PATCH_PROMPT = definePrompt({
  id: "tool.apply-patch",
  title: "ApplyPatch tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/apply-patch.ts"],
  description: "Provider-facing description of the ApplyPatch tool, followed by its usage list.",
  defaultText: "Apply structured file patches with verification before writing.",
});

export const TOOL_APPLY_PATCH_INSTRUCTIONS_PROMPT = definePrompt({
  id: "tool.apply-patch.instructions",
  title: "ApplyPatch usage instructions",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/apply-patch.ts"],
  description:
    'Usage list of the ApplyPatch tool, one instruction per line, rendered under "Usage:" in its description.',
  defaultText: [
    "Use ApplyPatch for structured, reviewable edits that are easier to express as local diff hunks than exact old_string replacements.",
    "The patch must start with `*** Begin Patch` and end with `*** End Patch`.",
    "Use `*** Update File: <path>` with `@@` hunks for existing files. Prefix context lines with a space, removed lines with `-`, and added lines with `+`.",
    "Use `*** Add File: <path>` for new files and prefix every content line with `+`.",
    "Use `*** Delete File: <path>` only when deleting the file is intentional.",
    "Patch hunks are logical Unicode text, just like Read output. Updates preserve each existing file's detected original text encoding and line endings when possible, including GB2312, GBK, and GB18030.",
    "If verification fails, re-read the relevant range and provide more exact context; do not switch to Python or shell replacement scripts.",
  ].join("\n"),
});

export const TOOL_GLOB_PROMPT = definePrompt({
  id: "tool.glob",
  title: "Glob tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/glob.ts"],
  description:
    "Provider-facing description of the Glob tool; sent when Glob is offered (not with embedded search).",
  defaultText:
    'Fast file pattern matching. Supports glob patterns like "**/*.js" or "src/**/*.ts". Returns matching file paths sorted by modification time.',
});

export const TOOL_GREP_PROMPT = definePrompt({
  id: "tool.grep",
  title: "Grep tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/grep.ts"],
  description:
    "Provider-facing description of the Grep tool; sent when Grep is offered (not with embedded search).",
  defaultText: `Content search built on ripgrep. Prefer this over \`grep\`/\`rg\` via Bash — results integrate with the permission UI and file links.

- Full regex syntax (e.g. "log.*Error", "function\\s+\\w+"). Ripgrep, not grep — escape literal braces (\`interface\\{\\}\`).
- Filter with \`glob\` (e.g. "**/*.tsx") or \`type\` (e.g. "js", "py", "rust").
- \`output_mode\`: "content" (matching lines), "files_with_matches" (paths only, default), or "count".
- \`multiline: true\` for patterns that span lines.`,
});

export const TOOL_WEBFETCH_PROMPT = definePrompt({
  id: "tool.webfetch",
  title: "WebFetch tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/webfetch.ts"],
  description:
    "Provider-facing description of the WebFetch tool; sent with every request that offers WebFetch.",
  defaultText: [
    "Fetches a URL, converts the page to markdown, and answers `prompt` against it using a small fast model.",
    "",
    "- Fails on authenticated/private URLs — use an authenticated MCP tool or `gh` for those instead.",
    // URL 校验拒绝单段主机名（见 webfetch-url.ts assertPublicHost），这一句与实际行为一致。
    "- Fails on localhost and other hostnames without a dot; for a local server, use curl via Bash.",
    "- HTTP is upgraded to HTTPS. Cross-host redirects are returned to you rather than followed; call again with the redirect URL.",
    "- Responses are cached for 15 minutes per URL.",
  ].join("\n"),
});

export const TOOL_WEBFETCH_EXTRACTION_PROMPT = definePrompt({
  id: "tool.webfetch.extraction",
  title: "WebFetch extraction prompt",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/webfetch-processing.ts"],
  description:
    "User message sent to the auxiliary model that answers the WebFetch prompt against the fetched page.",
  placeholders: ["content", "prompt"],
  defaultText: `
Web page content:
---
{{content}}
---

{{prompt}}

Provide a concise response based on the content above. Include relevant details, code examples, and documentation excerpts as needed.
`,
});

/**
 * 当前月份不写进描述：模型从会话里的当前日期得知月份，描述保持逐字节稳定，跨月不让 tools 缓存失效。
 */
export const TOOL_WEBSEARCH_PROMPT = definePrompt({
  id: "tool.websearch",
  title: "WebSearch tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/websearch.ts"],
  description:
    "Provider-facing description of the WebSearch tool; sent with every request that offers WebSearch.",
  defaultText: [
    "Search the web. Returns result blocks with titles and URLs. US-only.",
    "",
    "- The current month is (provided in the conversation below) — use this when searching for recent information.",
    "- `allowed_domains` / `blocked_domains` filter results.",
    '- After answering from results, end with a "Sources:" list of the URLs you used as markdown links.',
  ].join("\n"),
});

export const TOOL_WEBSEARCH_NATIVE_TOOL_PROMPT = definePrompt({
  id: "tool.websearch.native-tool",
  title: "WebSearch provider-native tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/websearch.ts"],
  description:
    "Description of the provider-native web_search tool offered to the auxiliary search request of WebSearch.",
  defaultText: "Provider-native web search used internally by the WebSearch tool",
});

export const TOOL_WEBSEARCH_SEARCH_SYSTEM_PROMPT = definePrompt({
  id: "tool.websearch.search-system",
  title: "WebSearch search request system prompt",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/websearch.ts"],
  description:
    "System message of the auxiliary model request that performs a WebSearch with the provider-native search tool.",
  defaultText: "You are an assistant for performing a web search tool use.",
});

export const TOOL_WEBSEARCH_SEARCH_REQUEST_PROMPT = definePrompt({
  id: "tool.websearch.search-request",
  title: "WebSearch search request",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/websearch.ts"],
  description:
    "User message of the auxiliary model request that performs a WebSearch; carries the model's query.",
  placeholders: ["query"],
  defaultText: `Perform a web search for the query: {{query}}`,
});

export const TOOL_AGENT_PROMPT = definePrompt({
  id: "tool.agent",
  title: "Agent tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/agent.ts"],
  description:
    "Main part of the provider-facing description of the Agent tool (and of its Task alias); the background line and the workflow routing line follow it.",
  defaultText: [
    "Launch a new agent to handle complex, multi-step tasks. Each agent type has specific capabilities and tools available to it.",
    "",
    "Available agent types are listed in <system-reminder> messages in the conversation.",
    "",
    "When using the Agent tool, specify a subagent_type parameter to select which agent type to use. If omitted, the general-purpose agent is used.",
    "",
    "## When to use",
    "",
    "Reach for this when the task matches an available agent type, when you have independent work to run in parallel, or when answering would mean reading across several files — delegate it and you keep the conclusion, not the file dumps. For a single-fact lookup where you already know the file, symbol, or value, search directly. Once you've delegated a search, don't also run it yourself — wait for the result.",
    "",
    "- The agent's final report is not shown to the user — relay what matters.",
    "- Use SendMessage with the agent's ID to continue a previously spawned agent with its context intact; a new Agent call starts fresh.",
    "- Each agent type's model, reasoning effort, and tools come from its definition (`.anet-one/agents/*.md` frontmatter).",
  ].join("\n"),
});

/**
 * 总在后台时没有 run_in_background 参数；关闭开关时默认前台，后台说明只写这一行。
 * 两种都要求不编造未到达的结果（07-subagent.md「ANet One 当前实现」）。
 */
export const TOOL_AGENT_BACKGROUND_ALWAYS_PROMPT = definePrompt({
  id: "tool.agent.background-always",
  title: "Agent tool background line",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/agent.ts"],
  description: "Line of the Agent description used when subagents always run in the background.",
  defaultText:
    "- Subagents run in the background; you'll be notified when one completes. Never fabricate or predict a pending agent's results — the notification is never something you write yourself; if the user asks before it arrives, say it's still running.",
});

export const TOOL_AGENT_BACKGROUND_OPTIONAL_PROMPT = definePrompt({
  id: "tool.agent.background-optional",
  title: "Agent tool run_in_background line",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/agent.ts"],
  description:
    "Line of the Agent description used when background execution is optional (run_in_background).",
  defaultText:
    "- `run_in_background: true` runs the agent asynchronously; you'll be notified when it completes. Never fabricate or predict a pending agent's results — the notification is never something you write yourself; if the user asks before it arrives, say it's still running.",
});

/**
 * 只保留「用户点名工作流」这一种情形：工作流一律由用户显式请求触发，与系统提示词其余
 * 部分一致。不能把「结果层层喂给下一步的多代理编排」也划给 CreateWorkflow，
 * 那等于让模型在用户没开口时自行选择工作流。
 */
export const TOOL_AGENT_WORKFLOW_ROUTING_PROMPT = definePrompt({
  id: "tool.agent.workflow-routing",
  title: "Agent tool workflow routing line",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/agent.ts"],
  description:
    "Last line of the Agent description, present while the dynamic-workflow tools are enabled: an explicit workflow request must use CreateWorkflow.",
  defaultText:
    '- If the user explicitly asks for a workflow ("use a workflow", "使用 workflow", "用工作流", or any phrasing naming workflow/工作流 as the means), the CreateWorkflow tool is mandatory: do not use this tool instead, however small the task.',
});

export const TOOL_TASK_ALIAS_PROMPT = definePrompt({
  id: "tool.task.alias",
  title: "Task alias note",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/agent.ts"],
  description:
    "First line of the description of the deferred Task alias, placed above the Agent description.",
  defaultText:
    "Claude Code-compatible alias for the Agent tool. Use this when plugin instructions ask for the Task tool.",
});

export const TOOL_TODO_READ_PROMPT = definePrompt({
  id: "tool.todo-read",
  title: "TodoRead tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/todo.ts"],
  description: "Provider-facing description of the deferred TodoRead tool.",
  defaultText: "Read the current session todo list",
});

export const TOOL_TODO_WRITE_PROMPT = definePrompt({
  id: "tool.todo-write",
  title: "TodoWrite tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/todo.ts"],
  description:
    "Provider-facing description of the TodoWrite tool; sent with every request that offers TodoWrite.",
  defaultText: `Create and update a task list for the current session. The list is rendered to the user as your working plan.

- Each todo has \`content\`, \`status\` ("pending" | "in_progress" | "completed"), and \`priority\` ("high" | "medium" | "low").
- Send the full list each call; it replaces the previous one.
- Keep one item \`in_progress\` at a time and mark it \`completed\` when done.`,
});

/**
 * 描述只写已支持的能力：不含 fork/后台 skill、目录作用域 skill 名。
 */
export const TOOL_SKILL_PROMPT = definePrompt({
  id: "tool.skill",
  title: "Skill tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/skill.ts"],
  description:
    "Provider-facing description of the Skill tool; sent with every request that offers Skill.",
  defaultText: `Invoke a skill.

A skill is a packaged set of instructions the user or project has set up for a particular kind of task (deploy steps, a review checklist, a repo-specific workflow). Available skills appear in a system-reminder listing with one-line descriptions. When the task at hand is one a listed skill covers, call this tool first — the skill's instructions load into the turn for you to follow in place of your default approach. Users may also ask for one by name (\`/<name>\`, or "slash command"); that's a request to invoke it.

- \`skill\`: exact name from the listing, no leading slash. Plugin skills use \`plugin:skill\`.
- \`args\`: optional arguments to pass through.

Only names from the listing (or that the user typed explicitly) are valid. Built-in CLI commands (\`/help\`, \`/clear\`, …) aren't skills. If a \`<command-name>\` block is already present this turn, the skill is loaded — follow it directly rather than calling again.
`,
});

export const TOOL_TOOL_SEARCH_PROMPT = definePrompt({
  id: "tool.tool-search",
  title: "ToolSearch tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/tool-search.ts",
    "apps/anet-one-cli/packages/core/src/tool/search/description.ts",
  ],
  description: "Provider-facing description of ToolSearch in native tool-search mode.",
  defaultText: toolSearchDescription(
    "Fetches full schema definitions for deferred tools so they can be called.",
    "Once a tool's schema appears in that result, it is callable exactly like any tool defined at the top of the prompt.",
    " — the same encoding as the tool list at the top of this prompt.",
  ),
});

/**
 * Local 返回的定义描述目标参数，不能把它误读成已注册的直接调用入口。
 * 示例原为 TodoWrite；它转为常驻后经包装调用会被拒绝，示例改用没有注册门控、未废弃的 deferred 工具 TaskStop。
 * task_id 写占位符：描述是固定文本，没有真实任务 ID，虚构 ID 会被模型照抄成无效调用。
 */
export const TOOL_TOOL_SEARCH_LOCAL_PROMPT = definePrompt({
  id: "tool.tool-search.local",
  title: "LocalToolSearch tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/search/description.ts",
    "apps/anet-one-cli/packages/core/src/tool/search/exposure.ts",
  ],
  description:
    "Provider-facing description of LocalToolSearch, which replaces ToolSearch in local tool-search mode.",
  defaultText: `${toolSearchDescription(
    "Fetches full schema definitions for deferred tools so they can be called using DeferredToolCall.",
    "Call deferred tools through DeferredToolCall with {name, input}. Call resident tools directly using their normal tool calls, even if their definitions were returned by direct selection.",
    ". For deferred tools, parameters describes the input object passed to DeferredToolCall.",
  )}

Example (TaskStop is deferred and already loaded):
<example>
DeferredToolCall({"name":"TaskStop","input":{"task_id":"<task_id returned when the task started>"}})
</example>`,
});

export const TOOL_DEFERRED_TOOL_CALL_PROMPT = definePrompt({
  id: "tool.deferred-tool-call",
  title: "DeferredToolCall tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/deferred-tool-call.ts"],
  description:
    "Provider-facing description of DeferredToolCall, offered in local tool-search mode.",
  defaultText:
    "Immediately call one deferred tool and return its result. Use LocalToolSearch to load its complete definition, then pass its exact name and input object. Only deferred tools can be called here; call resident tools directly using their normal tool calls.",
});

export const TOOL_ASK_USER_QUESTION_PROMPT = definePrompt({
  id: "tool.ask-user-question",
  title: "AskUserQuestion tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/ask-user-question.ts"],
  description:
    "Provider-facing description of the AskUserQuestion tool; sent with every request that offers it.",
  defaultText:
    [
      "Use this tool only when you are blocked on a decision that is genuinely the user's to make: one you cannot resolve from the request, the code, or sensible defaults.",
      "",
      "Usage notes:",
      '- Users will always be able to select "Other" to provide custom text input',
      "- Use multiSelect: true to allow multiple answers to be selected for a question",
      '- If you recommend a specific option, make that the first option in the list and add "(Recommended)" at the end of the label',
      "",
      'Plan mode note: To switch into plan mode, use EnterPlanMode (not this tool). Once in plan mode, use this tool to clarify requirements or choose between approaches BEFORE finalizing your plan. Do NOT use this tool to ask "Is my plan ready?", "Should I proceed?", or otherwise reference "the plan" in questions — the user cannot see the plan until you call ExitPlanMode for approval.',
      "",
      "Reserve this for decisions where the user's answer changes what you do next — not for choices with a conventional default or facts you can verify in the codebase yourself. In those cases pick the obvious option, mention it in your response, and proceed.",
      "",
      "Preview feature:",
      "Use the optional `preview` field on options when presenting concrete artifacts that users need to visually compare:",
      "- ASCII mockups of UI layouts or components",
      "- Code snippets showing different implementations",
      "- Diagram variations",
      "- Configuration examples",
      "",
      "Preview content is rendered as markdown in a monospace box. Multi-line text with newlines is supported. When any option has a preview, the UI switches to a side-by-side layout with a vertical option list on the left and preview on the right. Do not use previews for simple preference questions where labels and descriptions suffice. Note: previews are only supported for single-select questions (not multiSelect).",
    ].join("\n") + "\n",
});
