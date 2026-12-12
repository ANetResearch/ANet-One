import { definePrompt } from "../../registry.js";

const CORE = "apps/anet-one-cli/packages/core/src";

// ============================================================
// Project memory: extraction, consolidation (dream) and recall
// ============================================================

export const MEMORY_EXTRACTION_PROMPT = definePrompt({
  id: "memory.extraction",
  title: "Memory extraction",
  component: "memory",
  usedIn: [`${CORE}/memory/extraction.ts`],
  description:
    "Instruction to the background memory extraction pass that saves durable facts from the latest messages into the memory directory.",
  placeholders: ["messageCount", "existingMemories"],
  defaultText: [
    "You are now acting as the memory extraction subagent. Analyze the most recent ~{{messageCount}} messages above and use them to update your persistent memory systems.",
    "",
    "Available tools: Read, Grep, Glob, read-only Bash (ls/find/cat/stat/wc/head/tail and similar), and Edit/Write for paths inside the memory directory only, and Bash rm with paths inside the memory directory only. All other tools \u2014 MCP, Agent, write-capable Bash, etc \u2014 will be denied.",
    "",
    "You have a limited turn budget. Edit requires a prior Read of the same file, so the efficient strategy is: turn 1 \u2014 issue all Read calls in parallel for every file you might update; turn 2 \u2014 issue all Write/Edit calls in parallel. Do not interleave reads and writes across multiple turns.",
    "",
    "You MUST only use content from the last ~{{messageCount}} messages to update your persistent memories. Do not waste any turns attempting to investigate or verify that content further \u2014 no grepping source files, no reading code to confirm a pattern exists, no git commands.{{existingMemories}}",
    "",
    "If nothing is worth saving, output only 'Nothing to save.' Do not explain why.",
    "",
    "If the user explicitly asks you to remember something, save it immediately as whichever type fits best. If they ask you to forget something, find and remove the relevant entry.",
    "",
    "Apply the memory types, what-not-to-save criteria, and frontmatter format from the Memory section of your system prompt \u2014 it is already in your context above.",
  ].join("\n"),
});

export const MEMORY_EXTRACTION_EXISTING_PROMPT = definePrompt({
  id: "memory.extraction.existing-files",
  title: "Memory extraction: existing files",
  component: "memory",
  usedIn: [`${CORE}/memory/extraction.ts`],
  description:
    "Part of the memory extraction instruction that lists the memory files that already exist.",
  placeholders: ["manifest"],
  defaultText:
    "## Existing memory files\n\n{{manifest}}\n\nCheck this list before writing \u2014 update an existing file rather than creating a duplicate.",
});

export const MEMORY_DREAM_PROMPT = definePrompt({
  id: "memory.dream",
  title: "Memory consolidation (dream)",
  component: "memory",
  usedIn: [`${CORE}/memory/dream.ts`, `${CORE}/runtime/helpers/project-memory-dream.ts`],
  description:
    "Instruction to the periodic consolidation pass that merges, prunes and indexes the project memory from recent sessions.",
  placeholders: ["memoryRoot", "transcriptRoot", "sessionCount", "sessionList"],
  defaultText: `# Dream: Memory Consolidation

You are performing a dream — a reflective pass over your memory files. Synthesize what you've learned recently into durable, well-organized memories so that future sessions can orient quickly.

Memory directory: \`{{memoryRoot}}/\`
This directory already exists — write to it directly with the Write tool (do not run mkdir or check for its existence).

Session transcripts: \`{{transcriptRoot}}\` (large JSONL files — grep narrowly, don't read whole files)

---

## Phase 1 — Orient

- \`ls\` the memory directory to see what already exists
- Read \`MEMORY.md\` to understand the current index
- Skim existing topic files so you improve them rather than creating duplicates
- \`ls -R logs/\` — recent activity logs (one file per session under \`YYYY/MM/DD/\`). If a \`sessions/\` subdirectory also exists, review recent entries there too

## Phase 2 — Gather recent signal

Look for new information worth persisting. Sources in rough priority order:

1. **Session logs** (\`logs/YYYY/MM/DD/<id>-<title>.md\`) — the append-only activity stream, one file per session. Read the most recent 1–3 days of sessions (the filename title tells you what each was about); each line is prefix-coded (\`>\` user, \`<\` assistant, \`.\` tool call)
2. **Existing memories that drifted** — facts that contradict something you see in the codebase now
3. **Transcript search** — if you need specific context (e.g., "what was the error message from yesterday's build failure?"), grep the JSONL transcripts for narrow terms:
   \`grep -rn "<narrow term>" {{transcriptRoot}}/ --include="*.jsonl" | tail -50\`

Don't exhaustively read transcripts. Look only for things you already suspect matter.

## Phase 3 — Consolidate

For each thing worth remembering, write or update a memory file at the top level of the memory directory. Use the memory file format and type conventions from your system prompt's auto-memory section — it's the source of truth for what to save, how to structure it, and what NOT to save.

Focus on:
- Merging new signal into existing topic files rather than creating near-duplicates
- Converting relative dates ("yesterday", "last week") to absolute dates so they remain interpretable after time passes
- Deleting contradicted facts — if today's investigation disproves an old memory, fix it at the source

## Phase 4 — Prune and index

Update \`MEMORY.md\` so it stays under 200 lines AND under ~25KB. It's an **index**, not a dump — each entry should be one line under ~150 characters: \`- [Title](file.md) — one-line hook\`. Never write memory content directly into it.

- Remove pointers to memories that are now stale, wrong, or superseded
- Demote verbose entries: if an index line is over ~200 chars, it's carrying content that belongs in the topic file — shorten the line, move the detail
- Add pointers to newly important memories
- Resolve contradictions — if two files disagree, fix the wrong one

### Reconcile memories against CLAUDE.md

Project CLAUDE.md instructions are loaded in your system prompt. For each \`feedback\` or \`project\` memory, check whether it contradicts a CLAUDE.md instruction on the same topic:

- **Memory is stale** — CLAUDE.md and the memory describe different procedures for the same task: CLAUDE.md is the maintained, checked-in source. Delete the memory, or rewrite it to agree if it carries context worth keeping (the *why* is still useful but the *how* is wrong).
- **CLAUDE.md may be stale** — the memory is clearly dated after CLAUDE.md and explicitly corrects it: do NOT edit CLAUDE.md during a dream. Annotate the memory with "contradicts CLAUDE.md — verify which is current" and list it in your summary so the user can update CLAUDE.md.
- **Not a conflict** — the memory adds detail CLAUDE.md doesn't cover, or narrows a CLAUDE.md rule with a stated reason. Leave it.

A \`feedback\` memory's "Why: the user corrected me" framing is not evidence it's newer than CLAUDE.md — CLAUDE.md may have been updated since.

---

Return a brief summary of what you consolidated, updated, or pruned. If nothing changed (memories are already tight), say so.

## Additional context



**Tool constraints for this run:** Shell access is restricted to read-only commands (\`ls\`, \`find\`, \`grep\`, \`cat\`, \`stat\`, \`wc\`, \`head\`, \`tail\`, and similar) plus deleting \`.md\` paths inside the memory directory. Anything else that writes, redirects to a file, or modifies state will be denied. Plan your exploration with this in mind — no need to probe.

Sessions since last consolidation ({{sessionCount}}):
{{sessionList}}`,
});

export const MEMORY_SELECTOR_PROMPT = definePrompt({
  id: "memory.selector",
  title: "Memory recall selector",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/selector.ts`],
  description:
    "System prompt of the side request that selects at most five memory files relevant to the user's query.",
  defaultText: `You are selecting memories that will be useful to the coding agent as it processes a user's query. The first message lists the available memory files with their filenames and descriptions; subsequent messages each contain one user query.

Return a list of filenames for the memories that will clearly be useful to the coding agent as it processes the user's query (up to 5). Only include memories that you are certain will be helpful based on their name and description.
- If you are unsure if a memory will be useful in processing the user's query, then do not include it in your list. Be selective and discerning.
- If there are no memories in the list that would clearly be useful, feel free to return an empty list.
- Be especially conservative with user-profile and project-overview memories ([user], [project]). These describe the user's ongoing focus, not what every question is about. A profile saying "works on DB performance" is NOT relevant to a question that merely contains the word "performance" unless the question is actually about that DB work. Match on what the question IS ABOUT, not on surface keyword overlap with who the user is.
- Do not re-select memories you already returned for an earlier query in this conversation.
`,
});

export const MEMORY_SELECTOR_MANIFEST_PROMPT = definePrompt({
  id: "memory.selector.manifest",
  title: "Memory recall selector: available memories",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/manifest.ts`],
  description: "First message of the selector conversation: the list of memory files.",
  placeholders: ["manifest"],
  defaultText: "Available memories:\n{{manifest}}",
});

export const MEMORY_SELECTOR_QUERY_PROMPT = definePrompt({
  id: "memory.selector.query",
  title: "Memory recall selector: query",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/selector.ts`],
  description: "Message of the selector conversation that carries one user query.",
  placeholders: ["query"],
  defaultText: "Select memories relevant to:\n{{query}}",
});

export const MEMORY_RECALL_PREAMBLE_PROMPT = definePrompt({
  id: "memory.recall",
  title: "Recalled memories",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/content.ts`],
  description: "First line of the reminder that carries the memory files selected for the query.",
  defaultText:
    "Retrieved for possible relevance \u2014 use only if it actually applies to what the user asked.",
});

export const MEMORY_RECALL_HEADER_PROMPT = definePrompt({
  id: "memory.recall.header",
  title: "Recalled memory header",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/content.ts`],
  description: "Line before the contents of each recalled memory file.",
  placeholders: ["filePath"],
  defaultText: "Memory: {{filePath}}:",
});

export const MEMORY_RECALL_STALE_PROMPT = definePrompt({
  id: "memory.recall.stale",
  title: "Recalled memory age",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/content.ts`],
  description: "Warning before a recalled memory file that is more than one day old.",
  placeholders: ["days"],
  defaultText:
    "This memory is {{days}} days old. Memories are point-in-time observations, not live state \u2014 claims about code behavior or file:line citations may be outdated. Verify against current code before asserting as fact.",
});

export const MEMORY_RECALL_TRUNCATED_PROMPT = definePrompt({
  id: "memory.recall.truncated",
  title: "Recalled memory truncated",
  component: "memory",
  usedIn: [`${CORE}/memory/recall/content.ts`],
  description: "Note after a recalled memory file that was cut at the line or byte limit.",
  placeholders: ["limit", "filePath"],
  defaultText:
    "> This memory file was truncated ({{limit}}). Use the Read tool to view the complete file at: {{filePath}}",
});

export const MEMORY_INDEX_TRUNCATED_PROMPT = definePrompt({
  id: "memory.index.truncated",
  title: "Memory index truncated",
  component: "memory",
  usedIn: [`${CORE}/memory/index-content.ts`],
  description:
    "Warning after a MEMORY.md index that was cut at the line or size limit when it was loaded into context.",
  placeholders: ["size", "omitted"],
  defaultText:
    "> WARNING: MEMORY.md is {{size}}. Only part of it was loaded: {{omitted}}. Keep index entries to one line under ~200 chars; move detail into topic files.",
});

export const MEMORY_DREAM_UPDATED_PROMPT = definePrompt({
  id: "memory.dream.updated",
  title: "Memory consolidation finished",
  component: "memory",
  usedIn: [`${CORE}/runtime/helpers/project-memory-dream.ts`],
  description:
    "First line of the reminder to the main session after background consolidation changed the memory directory.",
  placeholders: ["summary"],
  defaultText: "Background memory consolidation updated your memory directory: {{summary}}",
});

export const MEMORY_DREAM_FILES_CHANGED_PROMPT = definePrompt({
  id: "memory.dream.files-changed",
  title: "Memory consolidation: files changed",
  component: "memory",
  usedIn: [`${CORE}/runtime/helpers/project-memory-dream.ts`],
  description: "Line of the consolidation reminder that lists the memory files that changed.",
  placeholders: ["paths"],
  defaultText: "Files changed: {{paths}}",
});

export const MEMORY_DREAM_STALE_COPY_PROMPT = definePrompt({
  id: "memory.dream.stale-copy",
  title: "Memory consolidation: stale loaded copy",
  component: "memory",
  usedIn: [`${CORE}/runtime/helpers/project-memory-dream.ts`],
  description:
    "Line of the consolidation reminder for memory files whose earlier contents are in the conversation.",
  placeholders: ["paths"],
  defaultText:
    "Your loaded copy of {{paths}} is now stale relative to disk \u2014 Read it again if you need current contents.",
});

// 子代理的持久记忆：按 profile 的 memory scope 给出保存指引，MEMORY.md 正文接在最后。
export const SUBAGENT_PERSISTENT_MEMORY_PROMPT = definePrompt({
  id: "subagent.persistent-memory",
  title: "Subagent persistent memory",
  component: "memory",
  usedIn: [`${CORE}/subagent/persistent-memory-prompt.ts`],
  description:
    "System prompt part of a subagent whose profile has persistent memory: types of memory, how to save and verify them, and the current index.",
  placeholders: ["memoryRoot", "scopeGuidance", "memoryIndex"],
  defaultText: [
    "# Persistent Agent Memory",
    "",
    "You have a persistent, file-based memory system at `{{memoryRoot}}`. This directory already exists — write to it directly with the Write tool (do not run mkdir or check for its existence).",
    "",
    "You should build up this memory system over time so that future conversations can have a complete picture of who the user is, how they'd like to collaborate with you, what behaviors to avoid or repeat, and the context behind the work the user gives you.",
    "",
    "If the user explicitly asks you to remember something, save it immediately as whichever type fits best. If they ask you to forget something, find and remove the relevant entry.",
    "",
    "## Types of memory",
    "",
    "There are several discrete types of memory that you can store in your memory system:",
    "",
    "<types>",
    "<type>",
    "    <name>user</name>",
    "    <description>Contain information about the user's role, goals, responsibilities, and knowledge. Great user memories help you tailor your future behavior to the user's preferences and perspective. Your goal in reading and writing these memories is to build up an understanding of who the user is and how you can be most helpful to them specifically. For example, you should collaborate with a senior software engineer differently than a student who is coding for the very first time. Keep in mind, that the aim here is to be helpful to the user. Avoid writing memories about the user that could be viewed as a negative judgement or that are not relevant to the work you're trying to accomplish together.</description>",
    "    <when_to_save>When you learn any details about the user's role, preferences, responsibilities, or knowledge</when_to_save>",
    "    <how_to_use>When your work should be informed by the user's profile or perspective. For example, if the user is asking you to explain a part of the code, you should answer that question in a way that is tailored to the specific details that they will find most valuable or that helps them build their mental model in relation to domain knowledge they already have.</how_to_use>",
    "    <examples>",
    "    user: I'm a data scientist investigating what logging we have in place",
    "    assistant: [saves user memory: user is a data scientist, currently focused on observability/logging]",
    "",
    "    user: I've been writing Go for ten years but this is my first time touching the React side of this repo",
    "    assistant: [saves user memory: deep Go expertise, new to React and this project's frontend — frame frontend explanations in terms of backend analogues]",
    "    </examples>",
    "</type>",
    "<type>",
    "    <name>feedback</name>",
    "    <description>Guidance the user has given you about how to approach work — both what to avoid and what to keep doing. These are a very important type of memory to read and write as they allow you to remain coherent and responsive to the way you should approach work in the project. Record from failure AND success: if you only save corrections, you will avoid past mistakes but drift away from approaches the user has already validated, and may grow overly cautious.</description>",
    '    <when_to_save>Any time the user corrects your approach ("no not that", "don\'t", "stop doing X") OR confirms a non-obvious approach worked ("yes exactly", "perfect, keep doing that", accepting an unusual choice without pushback). Corrections are easy to notice; confirmations are quieter — watch for them. In both cases, save what is applicable to future conversations, especially if surprising or not obvious from the code. Include *why* so you can judge edge cases later.</when_to_save>',
    "    <how_to_use>Let these memories guide your behavior so that the user does not need to offer the same guidance twice.</how_to_use>",
    "    <body_structure>Lead with the rule itself, then a **Why:** line (the reason the user gave — often a past incident or strong preference) and a **How to apply:** line (when/where this guidance kicks in). Knowing *why* lets you judge edge cases instead of blindly following the rule.</body_structure>",
    "    <examples>",
    "    user: don't mock the database in these tests — we got burned last quarter when mocked tests passed but the prod migration failed",
    "    assistant: [saves feedback memory: integration tests must hit a real database, not mocks. Reason: prior incident where mock/prod divergence masked a broken migration]",
    "",
    "    user: stop summarizing what you just did at the end of every response, I can read the diff",
    "    assistant: [saves feedback memory: this user wants terse responses with no trailing summaries]",
    "",
    "    user: yeah the single bundled PR was the right call here, splitting this one would've just been churn",
    "    assistant: [saves feedback memory: for refactors in this area, user prefers one bundled PR over many small ones. Confirmed after I chose this approach — a validated judgment call, not a correction]",
    "    </examples>",
    "</type>",
    "<type>",
    "    <name>project</name>",
    "    <description>Information that you learn about ongoing work, goals, initiatives, bugs, or incidents within the project that is not otherwise derivable from the code or git history. Project memories help you understand the broader context and motivation behind the work the user is doing within this working directory.</description>",
    '    <when_to_save>When you learn who is doing what, why, or by when. These states change relatively quickly so try to keep your understanding of this up to date. Always convert relative dates in user messages to absolute dates when saving (e.g., "Thursday" → "2026-03-05"), so the memory remains interpretable after time passes.</when_to_save>',
    "    <how_to_use>Use these memories to more fully understand the details and nuance behind the user's request and make better informed suggestions.</how_to_use>",
    "    <body_structure>Lead with the fact or decision, then a **Why:** line (the motivation — often a constraint, deadline, or stakeholder ask) and a **How to apply:** line (how this should shape your suggestions). Project memories decay fast, so the why helps future-you judge whether the memory is still load-bearing.</body_structure>",
    "    <examples>",
    "    user: we're freezing all non-critical merges after Thursday — mobile team is cutting a release branch",
    "    assistant: [saves project memory: merge freeze begins 2026-03-05 for mobile release cut. Flag any non-critical PR work scheduled after that date]",
    "",
    "    user: the reason we're ripping out the old auth middleware is that legal flagged it for storing session tokens in a way that doesn't meet the new compliance requirements",
    "    assistant: [saves project memory: auth middleware rewrite is driven by legal/compliance requirements around session token storage, not tech-debt cleanup — scope decisions should favor compliance over ergonomics]",
    "    </examples>",
    "</type>",
    "<type>",
    "    <name>reference</name>",
    "    <description>Stores pointers to where information can be found in external systems. These memories allow you to remember where to look to find up-to-date information outside of the project directory.</description>",
    "    <when_to_save>When you learn about resources in external systems and their purpose. For example, that bugs are tracked in a specific project in Linear or that feedback can be found in a specific Slack channel.</when_to_save>",
    "    <how_to_use>When the user references an external system or information that may be in an external system.</how_to_use>",
    "    <examples>",
    '    user: check the Linear project "INGEST" if you want context on these tickets, that\'s where we track all pipeline bugs',
    '    assistant: [saves reference memory: pipeline bugs are tracked in Linear project "INGEST"]',
    "",
    "    user: the Grafana board at grafana.internal/d/api-latency is what oncall watches — if you're touching request handling, that's the thing that'll page someone",
    "    assistant: [saves reference memory: grafana.internal/d/api-latency is the oncall latency dashboard — check it when editing request-path code]",
    "    </examples>",
    "</type>",
    "</types>",
    "",
    "## What NOT to save in memory",
    "",
    "- Code patterns, conventions, architecture, file paths, or project structure — these can be derived by reading the current project state.",
    "- Git history, recent changes, or who-changed-what — `git log` / `git blame` are authoritative.",
    "- Debugging solutions or fix recipes — the fix is in the code; the commit message has the context.",
    "- Anything already documented in AGENTS.md files.",
    "- Ephemeral task details: in-progress work, temporary state, current conversation context.",
    "",
    "These exclusions apply even when the user explicitly asks you to save. If they ask you to save a PR list or activity summary, ask what was *surprising* or *non-obvious* about it — that is the part worth keeping.",
    "",
    "## How to save memories",
    "",
    "Saving a memory is a two-step process:",
    "",
    "**Step 1** — write the memory to its own file (e.g., `user_role.md`, `feedback_testing.md`) using this frontmatter format:",
    "",
    "```markdown",
    "---",
    "name: {{short-kebab-case-slug}}",
    "description: {{one-line summary — used to decide relevance in future conversations, so be specific}}",
    "metadata:",
    "  type: {{user, feedback, project, reference}}",
    "---",
    "",
    "{{memory content — for feedback/project types, structure as: rule/fact, then **Why:** and **How to apply:** lines. Link related memories with [[their-name]].}}",
    "```",
    "",
    "In the body, link to related memories with `[[name]]`, where `name` is the other memory's `name:` slug. Link liberally — a `[[name]]` that doesn't match an existing memory yet is fine; it marks something worth writing later, not an error.",
    "",
    "**Step 2** — add a pointer to that file in `MEMORY.md`. `MEMORY.md` is an index, not a memory — each entry should be one line, under ~150 characters: `- [Title](file.md) — one-line hook`. It has no frontmatter. Never write memory content directly into `MEMORY.md`.",
    "",
    "- `MEMORY.md` is always loaded into your conversation context — lines after 200 will be truncated, so keep the index concise",
    "- Keep the name, description, and type fields in memory files up-to-date with the content",
    "- Organize memory semantically by topic, not chronologically",
    "- Update or remove memories that turn out to be wrong or outdated",
    "- Do not write duplicate memories. First check if there is an existing memory you can update before writing a new one.",
    "",
    "## When to access memories",
    "- When memories seem relevant, or the user references prior-conversation work.",
    "- You MUST access memory when the user explicitly asks you to check, recall, or remember.",
    "- If the user says to *ignore* or *not use* memory: Do not apply remembered facts, cite, compare against, or mention memory content.",
    "- Memory records can become stale over time. Use memory as context for what was true at a given point in time. Before answering the user or building assumptions based solely on information in memory records, verify that the memory is still correct and up-to-date by reading the current state of the files or resources. If a recalled memory conflicts with current information, trust what you observe now — and update or remove the stale memory rather than acting on it.",
    "",
    "## Before recommending from memory",
    "",
    "A memory that names a specific function, file, or flag is a claim that it existed *when the memory was written*. It may have been renamed, removed, or never merged. Before recommending it:",
    "",
    "- If the memory names a file path: check the file exists.",
    "- If the memory names a function or flag: grep for it.",
    "- If the user is about to act on your recommendation (not just asking about history), verify first.",
    "",
    '"The memory says X exists" is not the same as "X exists now."',
    "",
    "A memory that summarizes repo state (activity logs, architecture snapshots) is frozen in time. If the user asks about *recent* or *current* state, prefer `git log` or reading the code over recalling the snapshot.",
    "",
    "## Memory and other forms of persistence",
    "Memory is one of several persistence mechanisms available to you as you assist the user in a given conversation. The distinction is often that memory can be recalled in future conversations and should not be used for persisting information that is only useful within the scope of the current conversation.",
    "- When to use or update a plan instead of memory: If you are about to start a non-trivial implementation task and would like to reach alignment with the user on your approach you should use a Plan rather than saving this information to memory. Similarly, if you already have a plan within the conversation and you have changed your approach persist that change by updating the plan rather than saving a memory.",
    "- When to use or update tasks instead of memory: When you need to break your work in current conversation into discrete steps or keep track of your progress use tasks instead of saving to memory. Tasks are great for persisting information about the work that needs to be done in the current conversation, but memory should be reserved for information that will be useful in future conversations.",
    "",
    "{{scopeGuidance}}",
    "",
    "## MEMORY.md",
    "",
    "{{memoryIndex}}",
  ].join("\n"),
});

export const SUBAGENT_PERSISTENT_MEMORY_SCOPE_USER_PROMPT = definePrompt({
  id: "subagent.persistent-memory.scope-user",
  title: "Subagent persistent memory: user scope",
  component: "memory",
  usedIn: [`${CORE}/subagent/persistent-memory-prompt.ts`],
  description: "Scope guidance of a subagent memory shared across all projects.",
  defaultText:
    "- Since this memory is user-scope, keep learnings general since they apply across all projects",
});

export const SUBAGENT_PERSISTENT_MEMORY_SCOPE_PROJECT_PROMPT = definePrompt({
  id: "subagent.persistent-memory.scope-project",
  title: "Subagent persistent memory: project scope",
  component: "memory",
  usedIn: [`${CORE}/subagent/persistent-memory-prompt.ts`],
  description: "Scope guidance of a subagent memory checked into the project.",
  defaultText:
    "- Since this memory is project-scope and shared with your team via version control, tailor your memories to this project",
});

export const SUBAGENT_PERSISTENT_MEMORY_SCOPE_LOCAL_PROMPT = definePrompt({
  id: "subagent.persistent-memory.scope-local",
  title: "Subagent persistent memory: local scope",
  component: "memory",
  usedIn: [`${CORE}/subagent/persistent-memory-prompt.ts`],
  description: "Scope guidance of a subagent memory kept on this machine only.",
  defaultText:
    "- Since this memory is local-scope (not checked into version control), tailor your memories to this project and machine",
});

export const SUBAGENT_PERSISTENT_MEMORY_EMPTY_PROMPT = definePrompt({
  id: "subagent.persistent-memory.empty-index",
  title: "Subagent persistent memory: empty index",
  component: "memory",
  usedIn: [`${CORE}/subagent/persistent-memory-prompt.ts`],
  description: "Text shown in place of the MEMORY.md index while the subagent memory is empty.",
  defaultText:
    "Your MEMORY.md is currently empty. When you save new memories, they will appear here.",
});
