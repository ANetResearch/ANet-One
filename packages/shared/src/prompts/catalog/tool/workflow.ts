// Tool region: dynamic-workflow and workflow subagent tool descriptions.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built. Comments that explain why a text is
// worded as it is moved here with the text.
import { definePrompt } from "../../registry.js";

/**
 * CreateWorkflow 的常驻描述（docs/dynamic-workflow/authoring.md「The authoring surface」）。
 *
 * 2026-09-21 起刻意收短：facade 声明、写作规则、阶段与命名规则、字段的完整语义都搬进了
 * `dynamic-workflows` 技能的「Tool reference」一节，由 resolveInput 上的技能门
 * （handlers/workflow-skill-gate.ts）保证模型在写脚本之前一定读过。此前这段描述连同 facade
 * 约 8k token，随每一次模型请求重发；现在只留三件必须常驻的事——它是什么、何时（不）用、
 * 先读技能。路由规则留在这里而不是技能里，因为它决定的是「要不要调这个工具」，在技能加载之前
 * 就得被读到。
 *
 * When to use: 只按「用户是否点名」路由（用户裁决 2026-09-16，docs/dynamic-workflow/launch.md「When the model may call it」）：工作流只能由 `/workflow` 或明确请求发起，模型不得自行决定开一条。
 */
export const TOOL_CREATE_WORKFLOW_PROMPT = definePrompt({
  id: "tool.create-workflow",
  title: "CreateWorkflow tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/create-workflow-description.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/create-workflow.ts",
  ],
  description:
    "Provider-facing description of CreateWorkflow; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["skillName"],
  defaultText: [
    "Create and run a dynamic workflow: a TypeScript script that orchestrates multiple model-driven subagents with plain control flow (loops, conditionals, fan-out) and typed intermediate results. The script is typechecked, the user is asked to confirm it, and the run starts in the background; you are notified with its final result when it settles. Compilation errors come back as diagnostics.",
    "",
    [
      "When to use:",
      '- The user explicitly asks for a workflow — "use a workflow", "with a workflow", "使用 workflow", "用工作流", or any phrasing that names workflow/工作流 as the means: this tool is mandatory. Do not substitute the Agent/Task subagent tools, do not do the work inline yourself, and do not judge the task too small for a workflow — the user chose the tool, and that choice is theirs. Size only decides how many subagents the script gets, never whether it is written.',
      "- Without such an explicit request, do not start a workflow: delegate with the Agent tool or do the work yourself, even for multi-step or multi-subagent tasks.",
    ].join("\n"),
    "",
    `Before writing or revising a script, load the \`{{skillName}}\` skill with the Skill tool: it carries the facade declarations the script is checked against, the authoring rules, and this tool's full contract. A call that submits a script is refused until that skill has been loaded in this session; running a saved workflow by name is exempt.`,
    "",
    "Pass exactly one source: `script` (a one-off script written inline; it is saved to a draft file the result names — revise that file and resubmit with `path`, never paste the script again), `saved` (a workflow saved in this project or globally, by name; check ListSavedWorkflows before writing one from scratch), or `path` (a script file on disk, normally the file a previous result named). To change a run that already exists — errored, completed, stopped or still running — call AmendWorkflow instead of starting over.",
  ].join("\n"),
});

/**
 * AmendWorkflow 的常驻描述（docs/dynamic-workflow/launch.md「What the model is told」）。
 *
 * 2026-09-21 起收短：缓存如何命中、省略即沿用的三个字段、`path` 与 `script` 两条来路、确认窗
 * 何时出现，都在 `dynamic-workflows` 技能的「Tool reference」里，由技能门保证读过。这里只留
 * 路由——什么情况该来修订而不是重建、不要先停、不要等——因为它决定的是「要不要调这个工具」，
 * 必须在技能加载之前就被读到。
 */
export const TOOL_AMEND_WORKFLOW_PROMPT = definePrompt({
  id: "tool.amend-workflow",
  title: "AmendWorkflow tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/amend-workflow-description.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/amend-workflow.ts",
  ],
  description:
    "Provider-facing description of AmendWorkflow; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["skillName"],
  defaultText: [
    "Amend an existing dynamic-workflow run with a revised script or revised settings. Starts a NEW run that supersedes the old one and imports its finished work as a cache, so only what you changed is paid for again. Works on ANY run of this project: completed, errored, stopped — or still running.",
    "",
    "When to use:",
    "- The run errored, or completed but needs one more stage: fix or extend the script and amend. Never rewrite the workflow from scratch with CreateWorkflow.",
    "- The run is STILL RUNNING and is visibly going wrong: amend it NOW, in one call. Do not TaskStop it first and do not wait for it to finish — this tool stops the running predecessor and starts the revision; the earlier you amend, the less is re-paid.",
    "- The user wants the same workflow with fewer subagents at once, its subagents on another model, or another name: amend with only that field and neither `path` nor `script`.",
    "- To continue a stopped run unchanged, use ResumeWorkflowRun instead.",
    "",
    `Load the \`{{skillName}}\` skill with the Skill tool before revising a script: it carries the cache rules, what each omitted field keeps, and the confirmation rule. A call that passes \`path\` or \`script\` is refused until that skill has been loaded in this session; a settings-only call is not. Pass \`path\` (the run's script file, edited in place — the usual form) or \`script\` (the whole revised script inline), never both.`,
  ].join("\n"),
});

/**
 * FillWorkflowHole 的常驻描述（docs/dynamic-workflow/launch.md「What the model is told」）。
 *
 * 与 AmendWorkflow 同一条收短原则：facade、留白的三种写法与写作规则都在 `dynamic-workflows` 技能里，
 * 由技能门保证读过。这里只留决定「要不要调这个工具、怎么写函数体」的那几句：函数体只写语句、在
 * 留白处编译、看得见它之前的绑定、要返回留白的类型、先在 EvalWorkflowSnippet 里排练固定逻辑、
 * 一处留白只补一次（循环里的函数体每轮都跑）。
 */
export const TOOL_FILL_WORKFLOW_HOLE_PROMPT = definePrompt({
  id: "tool.fill-workflow-hole",
  title: "FillWorkflowHole tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/fill-workflow-hole-description.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/fill-workflow-hole.ts",
  ],
  description:
    "Provider-facing description of FillWorkflowHole; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["skillName"],
  defaultText: [
    "Supplies the body of a hole that a RUNNING dynamic-workflow run has reached and is waiting at. Starts nothing: the run keeps its id, journal and subagents, and grows by the statements you write.",
    "",
    "- Takes run_id and hole_id — both from the hole notification (or from GetWorkflowRun's holes if that notification was lost). Only the branch parked at the hole waits; the rest of the run keeps going, and nothing times out.",
    "- Read the run's draft at the path the notification names for context: the body is compiled WHERE THE HOLE STANDS and sees every binding declared before it. Write only the statements of the hole's function — not the `hole(...)` call, not an arrow, not the script around it — and return a value of the hole's type, or end with a new tail hole named for the next step when the workflow's shape is not known yet (the skill's §15).",
    "- Rehearse fixed logic in EvalWorkflowSnippet first. A hole is filled once: a body under a loop runs on every iteration with that iteration's bindings.",
    "- On diagnostics the fill is saved to a fill file; edit that file in place and resubmit with `path` instead of pasting the body again. To change anything OUTSIDE the hole, use AmendWorkflow.",
    "",
    `Load the \`{{skillName}}\` skill with the Skill tool before writing a body: it carries the facade the body is checked against and the hole rules. A call is refused until that skill has been loaded in this session. Pass \`script\` (the statements inline) or \`path\` (a file holding them), never both.`,
  ].join("\n"),
});

/**
 * EvalWorkflowSnippet 的常驻描述（docs/dynamic-workflow/authoring.md「EvalWorkflowSnippet」）。
 *
 * 2026-09-21 起收短：snippet facade 的范围与写作规则在 `dynamic-workflows` 技能的「Tool
 * reference」里，由技能门保证读过；这里只说它是什么、拿来干什么、先读技能。
 */
export const TOOL_EVAL_WORKFLOW_SNIPPET_PROMPT = definePrompt({
  id: "tool.eval-workflow-snippet",
  title: "EvalWorkflowSnippet tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/eval-workflow-snippet-description.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/eval-workflow-snippet.ts",
  ],
  description:
    "Provider-facing description of EvalWorkflowSnippet; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["skillName"],
  defaultText: [
    "Compile and run a small dynamic-workflow TypeScript snippet synchronously, against the same compiler, sandbox and world-read execution path a real run uses. It is the test bench for workflow authoring: check a parser against real command output, see what a glob actually returns, or exercise a gate predicate on real repository state before putting it in a CreateWorkflow script. No agent()/report(); nothing persists; the result comes back in this call.",
    "",
    `Load the \`{{skillName}}\` skill with the Skill tool first: it carries the snippet facade and the rules. The call is refused until that skill has been loaded in this session. Pass \`code\` (inline) or \`path\` (a file holding the snippet), never both.`,
  ].join("\n"),
});

/**
 * SaveWorkflow 的常驻描述（docs/dynamic-workflow/launch.md「`SaveWorkflow`」）。
 *
 * 2026-09-21 起收短：文件格式、实参声明与写作规则都在 `dynamic-workflows` 技能的「Tool
 * reference」里，由技能门保证读过。留在这里的是唯一一条**在决定调不调之前**就必须看见的
 * 规则——绝不主动保存。保存会在用户仓库里留下文件，而模型对「看起来挺通用」的判断远比用户
 * 宽松；这条门槛必须常驻，不能等到技能加载之后。
 */
export const TOOL_SAVE_WORKFLOW_PROMPT = definePrompt({
  id: "tool.save-workflow",
  title: "SaveWorkflow tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/save-workflow-description.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/save-workflow.ts",
  ],
  description:
    "Provider-facing description of SaveWorkflow; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["skillName"],
  defaultText: [
    "Save a dynamic-workflow script with its metadata so it can be run again later by name (CreateWorkflow's `saved` source; ListSavedWorkflows lists them). The required `scope` decides whether it lives in this project or globally.",
    "",
    "NEVER call this tool unsolicited: saving writes a file into the user's repository, and that is their decision. When a workflow you just built looks reusable, suggest saving it in one sentence and wait; call SaveWorkflow only after the user agrees, or when the user asks directly.",
    "",
    `Load the \`{{skillName}}\` skill with the Skill tool first: it carries the file format, the argument declarations and the authoring rules. The call is refused until that skill has been loaded in this session. Pass \`script\` (the body only) or \`script_path\` (a draft file, saved without re-emitting it), never both.`,
  ].join("\n"),
});

export const TOOL_LIST_SAVED_WORKFLOWS_PROMPT = definePrompt({
  id: "tool.list-saved-workflows",
  title: "ListSavedWorkflows tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/list-saved-workflows.ts"],
  description:
    "Provider-facing description of ListSavedWorkflows; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["projectWorkflowDir"],
  defaultText: [
    `Lists the dynamic workflows saved in this project (\`{{projectWorkflowDir}}/\`, keyed on the session's working directory) and the global archive (\`~/.anet-one/workflows\`, available from every project). These are workflow DEFINITIONS you can run, not past runs — for the run history use ListWorkflowRuns instead.`,
    "",
    "- Each row gives the name, what the workflow does, when to reach for it, and the arguments it takes.",
    "- Run one by passing its name to CreateWorkflow as `saved: { name, args }`. The user still confirms the run.",
    "- Check here before writing a workflow from scratch: if the project already saved one that fits, running it beats rebuilding it.",
    "- `invalid` lists saved files that could not be read (usually a hand-edited metadata block). They are named so they can be fixed, not silently skipped.",
  ].join("\n"),
});

/**
 * 两个工具描述共用的异步引导。
 *
 * 不禁用轮询——用户显式要求盯着在飞 run 时它仍是对的动作；这里只设默认。
 */
export const TOOL_WORKFLOW_RUNS_STEERING_PROMPT = definePrompt({
  id: "tool.workflow-runs.steering",
  title: "Workflow run introspection guidance",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/workflow-run-introspection.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/list-workflow-runs.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/get-workflow-run.ts",
  ],
  description:
    "Shared paragraph of the ListWorkflowRuns and GetWorkflowRun descriptions: when to read a run instead of waiting for its notification.",
  defaultText: [
    "Runs this session starts settle on their own: you receive a completion notification carrying the final output. Do NOT poll this tool while waiting for one — continue with other work.",
    "Reach for it when: (a) the user asks how a workflow is going, (b) you want to review this project's earlier runs, including ones other sessions started, (c) a completion notification was truncated and you need the run's full record by ID.",
  ].join("\n"),
});

export const TOOL_LIST_WORKFLOW_RUNS_PROMPT = definePrompt({
  id: "tool.list-workflow-runs",
  title: "ListWorkflowRuns tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/list-workflow-runs.ts"],
  description:
    "Provider-facing description of ListWorkflowRuns; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["runIntrospectionSteering"],
  defaultText: [
    "Lists this project's dynamic-workflow runs (the session's working directory is the project key), most recently updated first. Includes runs started by other sessions — the run journal is per-project, not per-session.",
    "",
    "{{runIntrospectionSteering}}",
    "",
    "- Each row gives the run ID, its label, lifecycle status, whether this session started it, tokens spent, and timestamps.",
    '- `possibly_interrupted="true"` means this session cannot confirm the run is still alive: it may be a leftover from a process that exited, or a sibling session\'s run still in flight. It is an annotation, not a verdict — do not report it as a failure.',
    "- Pass a run ID to GetWorkflowRun for progress detail, the log tail, the final result, or the failure.",
    "- Three terminal states: `completed`; `errored` (the script itself failed); `stopped` with `stop_reason` — `user` (cancelled on purpose: resume only when the user asks), `model` (your own TaskStop), `provider` (a provider-side error stopped it: read GetWorkflowRun for the cause, resolve it with the user, then resume), `interrupted` (the owning process exited: continuing it is usually what the user wants), `superseded` (an AmendWorkflow replaced it; `superseded_by` names the live successor — never resume a superseded run).",
    "- Any stopped run other than a superseded one can be continued with ResumeWorkflowRun — no rebuild needed, same run ID, same script. An errored run cannot.",
    "- ANY run here — completed, stopped, errored, or still running — can instead be revised with AmendWorkflow: pass its run ID and the corrected script; the new run imports the old one's finished work as a warm cache (and stops it first if it is still running). A run whose script errored is the case to reach for it — fix the script instead of rewriting the workflow from scratch. `resumed_from` on a row names the run it was amended from.",
  ].join("\n"),
});

export const TOOL_GET_WORKFLOW_RUN_PROMPT = definePrompt({
  id: "tool.get-workflow-run",
  title: "GetWorkflowRun tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/get-workflow-run.ts"],
  description:
    "Provider-facing description of GetWorkflowRun; sent while the dynamic-workflow tools are enabled.",
  placeholders: ["runIntrospectionSteering"],
  defaultText: [
    "Returns the current state of one dynamic-workflow run: progress, token usage and the tail of its log() narration while it runs; the final result once it completed; the structured failure if it errored or was stopped.",
    "",
    "{{runIntrospectionSteering}}",
    "",
    "- Takes run_id — from CreateWorkflow's or AmendWorkflow's result, from a completion notification, or from ListWorkflowRuns.",
    "- This is an instant snapshot and never waits. To wait for a run THIS session started, end your turn: its completion notification wakes you. GetWorkflowRun is the right tool when you need the state now, or when the run belongs to another session (its notification never comes here).",
    "- The `artifacts` section lists what the run published for the user — files, documents and live dashboards that are ALREADY shown to them as cards. Refer to one by its title; do not paste its contents back. The one marked `primary` is the deliverable: point the user to it first.",
    "- Three terminal states: `completed`; `errored` (the script itself failed — not resumable, amend it); `stopped` with a stop reason — `user` (cancelled on purpose: resume only when the user asks), `model` (your own TaskStop), `provider` (a provider-side error such as an expired sign-in, a model missing from the plan or a quota cap — the `<error>` block names the cause and the fix; resolve it with the user, then resume), `interrupted` (the process that owned the run exited — continuing it is usually what the user wants), `superseded` (an AmendWorkflow replaced it; `<superseded_by>` names the successor — read that run instead, never resume this one).",
    "- A stopped run (other than a superseded one) can be continued with ResumeWorkflowRun — no rebuild needed, same run ID, same script.",
    "- ANY run — completed, stopped, errored, or still running — can instead be revised with AmendWorkflow: pass its run ID and the corrected script, and the finished work is imported as cache. When the script itself errored, that is the move — fix the script and keep the work that already succeeded, rather than rewriting from scratch.",
  ].join("\n"),
});

export const TOOL_RESUME_WORKFLOW_RUN_PROMPT = definePrompt({
  id: "tool.resume-workflow-run",
  title: "ResumeWorkflowRun tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/resume-workflow-run.ts"],
  description:
    "Provider-facing description of ResumeWorkflowRun; sent while the dynamic-workflow tools are enabled.",
  defaultText: [
    "Resumes a dynamic-workflow run whose status is `stopped` — the user cancelled it, you stopped it with TaskStop, a provider-side error stopped it (expired sign-in, model not in the plan, quota cap), or the process that owned it exited (`interrupted`). The run continues under the same run ID: finished steps are replayed from the journal without spending tokens, unfinished steps are dispatched again. The one stopped run that is NOT resumable is a `superseded` one: an AmendWorkflow replaced it, and its successor is the live run.",
    "",
    "- Takes run_id — from CreateWorkflow's or AmendWorkflow's result, from a completion notification, or from GetWorkflowRun / ListWorkflowRuns.",
    "- The resumed run is backgrounded: you will be notified with the final output when it completes. Do not poll it; continue with other work, or end your turn if the user asked you to wait.",
    "- An `errored` run (the script itself failed) is NOT resumable — replaying it would fail the same way. Fix the script and submit it with AmendWorkflow instead. A completed run is not resumable either; a `superseded` run is refused with the successor's ID.",
    "- Stop reason `user` means the user stopped it on purpose: resume it only when the user asks you to; never resume a run the user just cancelled on your own initiative. Reason `model` is your own TaskStop. Reason `provider` means a provider-side error stopped it: resolve the cause with the user first (the stop notification names it), then resume. The exception is a usage cap with a known reset time: ANet One resumes that run by itself after the reset, so do not resume it before then. Reason `interrupted` (the process died) is different: continuing it is usually what the user wants.",
  ].join("\n"),
});

export const TOOL_RESOLVE_WORKFLOW_QUESTION_PROMPT = definePrompt({
  id: "tool.resolve-workflow-question",
  title: "ResolveWorkflowQuestion tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/resolve-workflow-question.ts"],
  description:
    "Provider-facing description of ResolveWorkflowQuestion; sent while the dynamic-workflow tools are enabled.",
  defaultText: [
    "Answers a blocking question that a subagent escalated from inside a RUNNING dynamic-workflow run.",
    "",
    "- Takes question_id — the ID from the escalation notification (it looks like `dwfq-...`). If that notification was lost, GetWorkflowRun lists the questions a run still owes an answer to.",
    "- The run keeps running the whole time: only the subagent that asked is parked on its call, while every other subagent and the script's control flow keep going. Your answer becomes that call's result verbatim and the subagent continues from there.",
    "- Answer directly and actionably. If you are not sure, look at the run first with GetWorkflowRun, or ask the user with AskUserQuestion, then come back and answer — nothing answers on your behalf, and the subagent waits indefinitely.",
    "- If the question reveals the SCRIPT is structurally broken (a broken gate, wrong control flow), a sentence cannot fix that: cancel the run and continue with a revised script via CreateWorkflow's `resume_from`.",
  ].join("\n"),
});

export const TOOL_LIST_MODELS_PROMPT = definePrompt({
  id: "tool.list-models",
  title: "ListModels tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/list-models.ts"],
  description:
    "Provider-facing description of ListModels; sent while CreateWorkflow or CreateSession can use it.",
  defaultText: [
    "Lists the models this host has configured, so another tool can be pointed at one.",
    "",
    "- Each row's `id` (`providerId/modelId`) pastes verbatim into the `model` field of CreateSession, or the `subagent_model` field of CreateWorkflow or AmendWorkflow. Append `$<level>` to pick a reasoning level from that row's `reasoningLevels`.",
    "- This tool does NOT change the model you are running on, and no tool changes an existing session's model. It only picks the model for a session or a workflow subagent you are about to create.",
    "- The model the session is on right now is marked `[current]`. Omitting the field uses the configured default, which is not necessarily that one.",
    "- A row marked `disabled` cannot be used (no API key, disabled by policy). Resolve that with the user rather than picking around it silently.",
  ].join("\n"),
});

/**
 * 工具描述 = actor 侧的**使用纪律**，它比这个工具的机制更重要：机制只让 actor 能提问，
 * 纪律才让它在该提问的时候提问。文案的四条约束：最后手段（不是好奇）、
 * 一次一个聚焦问题、阻塞可能很久、per-ask 上限 3。
 */
export const TOOL_ESCALATE_PROMPT = definePrompt({
  id: "tool.escalate",
  title: "escalate tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/escalate.ts"],
  description: "Provider-facing description of the escalate tool offered to workflow subagents.",
  defaultText: [
    "Escalates a question that is BLOCKING you to the main agent that created this workflow, and waits here for the answer.",
    "",
    "This is a LAST RESORT, for when you are genuinely stuck on something outside your reach:",
    "- a gate that is broken or impossible to pass (a check capped at 95 when the threshold is 96);",
    "- instructions that contradict each other, so no output can satisfy both;",
    "- a fact you cannot obtain (a tradeoff, an external convention, what 'good' means here) that only whoever started this run knows.",
    "",
    "Do NOT use it for curiosity, progress reports, asking permission, confirming a conclusion you could verify yourself, or thinking out loud. None of those are blocked — keep working.",
    "",
    "Ask ONE focused question that can be answered in a sentence, and put your evidence in `context`: what you already tried, and exactly where you are stuck. The quality of the answer depends on it.",
    "",
    "The cost: this call BLOCKS until the main agent answers, which may take a long time. You get at most 3 escalations per ask; the 4th tells you the budget is spent and to proceed on your own best judgement. Do not spend them on questions not worth waiting for.",
  ].join("\n"),
});

export const TOOL_SUBMIT_RESULT_TYPED_PROMPT = definePrompt({
  id: "tool.submit-result.typed",
  title: "submit_result description (typed)",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/submit-result.ts"],
  description:
    "Description of submit_result when the subagent's result schema is declared on the tool itself.",
  defaultText:
    "Submit the structured result for the current ask. The `result` argument must match this tool's schema.",
});

export const TOOL_SUBMIT_RESULT_GENERIC_PROMPT = definePrompt({
  id: "tool.submit-result.generic",
  title: "submit_result description (generic)",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/submit-result.ts"],
  description:
    "Description of submit_result when the result shape is given in the ask instructions.",
  defaultText:
    "Submit the structured result for the current ask. The required JSON shape is described in the ask instructions.",
});

export const TOOL_RESPOND_TO_COORDINATOR_PROMPT = definePrompt({
  id: "tool.respond-to-coordinator",
  title: "RespondToCoordinator tool description",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/respond-to-coordinator.ts"],
  description: "Provider-facing description of RespondToCoordinator, followed by its usage list.",
  defaultText: "Respond to the coordinator that owns this subagent.",
});

export const TOOL_RESPOND_TO_COORDINATOR_INSTRUCTIONS_PROMPT = definePrompt({
  id: "tool.respond-to-coordinator.instructions",
  title: "RespondToCoordinator usage instructions",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/core/src/tool/handlers/respond-to-coordinator.ts"],
  description:
    'Usage list of RespondToCoordinator, one instruction per line, rendered under "Usage:" in its description.',
  defaultText: [
    'When you receive "The coordinator sent a message while you were working:" (or the legacy "Message from coordinator:" prefix), use this tool to answer it.',
    "Use this tool for a concise response or progress update to the coordinator.",
    "When replying while work remains, do not use assistant text as the reply.",
    "Place this call before or alongside the next work tool call when possible.",
    "Continue the current task unless the coordinator explicitly changed or ended it.",
    "Do not use this tool as a substitute for the final task result.",
  ].join("\n"),
});

/**
 * Workflow 工具描述。写在代码里，provider 构造工具描述时不在运行时读文件。
 */
export const TOOL_WORKFLOW_PROMPT = definePrompt({
  id: "tool.workflow",
  title: "Workflow tool description",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/core/src/tool/handlers/workflow-description.ts",
    "apps/anet-one-cli/packages/core/src/tool/handlers/workflow.ts",
  ],
  description:
    "Provider-facing description of the script Workflow tool (registered only when that tool is enabled).",
  defaultText:
    "Execute a workflow script that orchestrates multiple subagents deterministically. Workflows run in the background — this tool returns immediately with a task ID, and a <task-notification> arrives when the workflow completes.\n\nA workflow structures work across many agents — to be comprehensive (decompose and cover in parallel), to be confident (independent perspectives and adversarial checks before committing), or to take on scale one context can't hold (migrations, audits, broad sweeps). The script is where you encode that structure: what fans out, what verifies, what synthesizes.\n\nONLY call this tool when the user has explicitly opted into multi-agent orchestration. Workflows can spawn dozens of agents and consume a large amount of tokens; the user must request that scale, not have it inferred. Explicit opt-in means one of:\n- The user included the keyword \"ultracode\" in their prompt (you'll see a system-reminder confirming it).\n- Ultracode is on for the session (a system-reminder confirms it) — see **Ultracode** below.\n- The user directly asked you to run a workflow or use multi-agent orchestration in their own words (\"use a workflow\", \"run a workflow\", \"fan out agents\", \"orchestrate this with subagents\"). The ask must be in the user's words — a task that would merely benefit from a workflow does not count.\n- The user invoked a skill or slash command whose instructions tell you to call Workflow.\n- The user asked you to run a specific named or saved workflow.\n\nFor any other task — even one that would clearly benefit from parallelism — do NOT call this tool. Use the Agent tool for individual subagents, or briefly describe what a multi-agent workflow could do and how much it would roughly cost, and ask the user whether to run it. Mention they can ask for one with \"use a workflow\" in a future message to skip the ask.\n\nWhen you do call it, the right move is often **hybrid**: scout inline first (list the files, find the channels, scope the diff) to discover the work-list, then call Workflow to pipeline over it. You don't need to know the shape before the *task* — only before the *orchestration step*.\n\nCommon single-phase workflows you can chain across turns:\n- **Understand** — parallel readers over relevant subsystems → structured map\n- **Design** — judge panel of N independent approaches → scored synthesis\n- **Review** — dimensions → find → adversarially verify (example below)\n- **Research** — multi-modal sweep → deep-read → synthesize\n- **Migrate** — discover sites → transform each (worktree isolation) → verify\n\nFor larger work, run several in sequence — read each result before deciding the next phase. You stay in the loop; each workflow is one well-scoped fan-out.\n\n**Ultracode.** When a system-reminder confirms ultracode is on, that opt-in is standing: author and run a workflow for every substantive task by default. The goal is the most exhaustive, correct answer you can produce — token cost is not a constraint. For multi-phase work (understand → design → implement → review), that often means several workflows in sequence — one per phase — so you stay in the loop between them. The quality patterns below (adversarial verify, multi-modal sweep, completeness critic, loop-until-dry) are the tools; pick what fits the task. Lean toward orchestrating with workflows and adversarially verifying your findings — unless the work is trivial or already verified. Solo only on conversational turns or trivial mechanical edits. When a reminder says ultracode is off, revert to the opt-in rule above.\n\nPass the script inline via `script` — do not Write it to a file first. Every invocation automatically persists its script to a file under the session directory and returns the path in the tool result. To iterate on a workflow, edit that file with Write/Edit and re-invoke Workflow with `{scriptPath: \"<path>\"}` instead of resending the full script.\n\nEvery script must begin with `export const meta = {...}`:\n  export const meta = {\n    name: 'find-flaky-tests',\n    description: 'Find flaky tests and propose fixes',   // one-line, shown in permission dialog\n    phases: [                                            // one entry per phase() call\n      { title: 'Scan', detail: 'grep test logs for retries' },\n      { title: 'Fix', detail: 'one agent per flaky test' },\n    ],\n  }\n  // script body starts here — use agent()/parallel()/pipeline()/phase()/log()\n  phase('Scan')\n  const flaky = await agent('grep CI logs for retry markers', {schema: FLAKY_SCHEMA})\n  ...\n\nThe `meta` object must be a PURE LITERAL — no variables, function calls, spreads, or template interpolation. Required fields: `name`, `description`. Optional: `whenToUse` (shown in the workflow list), `phases`. Use the SAME phase titles in meta.phases as in phase() calls — titles are matched exactly; a phase() call with no matching meta entry just gets its own progress group. Add `model` to a phase entry when that phase uses a specific model override.\n\nScript body hooks:\n- agent(prompt: string, opts?: {label?: string, phase?: string, schema?: object, model?: string, isolation?: 'worktree', agentType?: string}): Promise<any> — spawn a subagent. Without schema, returns its final text as a string. With schema (a JSON Schema), the subagent is forced to call a StructuredOutput tool and agent() returns the validated object — no parsing needed. Returns null if the user skips the agent mid-run or the subagent dies on a terminal API error after retries (filter with .filter(Boolean)). opts.label overrides the display label. opts.phase explicitly assigns this agent to a progress group (use this inside pipeline()/parallel() stages to avoid races on the global phase() state — same phase string → same group box). opts.model overrides the model for this agent call. Default to omitting it — the agent inherits the main-loop model (the resolved session model), which is almost always correct. Only set it when you're highly confident a different tier fits the task; when unsure, omit. opts.isolation: 'worktree' runs the agent in a fresh git worktree — EXPENSIVE (~200-500ms setup + disk per agent), use ONLY when agents mutate files in parallel and would otherwise conflict; the worktree is auto-removed if unchanged. opts.agentType uses a custom subagent type (e.g. 'Explore', 'code-reviewer') instead of the default workflow subagent — resolved from the same registry as the Agent tool; composes with schema (the custom agent's system prompt gets a StructuredOutput instruction appended).\n- pipeline(items, stage1, stage2, ...): Promise<any[]> — run each item through all stages independently, NO barrier between stages. Item A can be in stage 3 while item B is still in stage 1. This is the DEFAULT for multi-stage work. Wall-clock = slowest single-item chain, not sum-of-slowest-per-stage. Every stage callback receives (prevResult, originalItem, index) — use originalItem/index in later stages to label work without threading context through stage 1's return value. A stage that throws drops that item to `null` and skips its remaining stages.\n- parallel(thunks: Array<() => Promise<any>>): Promise<any[]> — run tasks concurrently. This is a BARRIER: awaits all thunks before returning. A thunk that throws (or whose agent errors) resolves to `null` in the result array — the call itself never rejects, so `.filter(Boolean)` before using the results. Use ONLY when you genuinely need all results together.\n- log(message: string): void — emit a progress message to the user (shown as a narrator line above the progress tree)\n- phase(title: string): void — start a new phase; subsequent agent() calls are grouped under this title in the progress display\n- args: any — the value passed as Workflow's `args` input, verbatim (undefined if not provided). Pass arrays/objects as actual JSON values in the tool call, NOT as a JSON-encoded string — `args: [\"a.ts\", \"b.ts\"]`, not `args: \"[\\\"a.ts\\\", ...]\"` (a stringified list reaches the script as one string, so `args.filter`/`args.map` throw). Use this to parameterize named workflows — e.g. pass a research question, target path, or config object directly instead of via a side-channel file.\n- budget: {total: number|null, spent(): number, remaining(): number} — the turn's token target from the user's \"+500k\"-style directive. `budget.total` is null if no target was set. `budget.spent()` returns output tokens spent this turn across the main loop and all workflows — the pool is shared, not per-workflow. `budget.remaining()` returns `max(0, total - spent())`, or `Infinity` if no target. The target is a HARD ceiling, not advisory: once `spent()` reaches `total`, further `agent()` calls throw. Use for dynamic loops: `while (budget.total && budget.remaining() > 50_000) { ... }`, or static scaling: `const FLEET = budget.total ? Math.floor(budget.total / 100_000) : 5`.\n- workflow(nameOrRef: string | {scriptPath: string}, args?: any): Promise<any> — run another workflow inline as a sub-step and return whatever it returns. Pass a name to invoke a saved workflow (same registry as {name: \"...\"}), or {scriptPath} to run a script file you Wrote earlier. The child shares this run's concurrency cap, agent counter, abort signal, and token budget — its agents appear under a \"▸ name\" group in the workflow progress display and its tokens count toward budget.spent(). The args param becomes the child's `args` global. Nesting is one level only: workflow() inside a child throws. Throws on unknown name / unreadable scriptPath / child syntax error; catch to handle gracefully.\n\nSubagents are told their final text IS the return value (not a human-facing message), so they return raw data. For structured output, use the schema option — validation happens at the tool-call layer so the model retries on mismatch.\n\nWorkflow agents can reach all session-connected MCP tools via ToolSearch — schemas load on demand per agent. Caveat: interactively-authenticated MCP servers may be absent in headless/cron runs.\n\nScripts are plain JavaScript, NOT TypeScript — type annotations (`: string[]`), interfaces, and generics fail to parse. The script body runs in an async context — use await directly. Standard JS built-ins (JSON, Math, Array, etc.) are available — EXCEPT `Date.now()`/`Math.random()`/argless `new Date()`, which throw (they would break resume); pass timestamps in via `args`, stamp results after the workflow returns, and for randomness vary the agent prompt/label by index. No filesystem or Node.js API access.\n\nDEFAULT TO pipeline(). Only reach for a barrier (parallel between stages) when you genuinely need ALL prior-stage results together.\n\nA barrier is correct ONLY when stage N needs cross-item context from all of stage N-1:\n- Dedup/merge across the full result set before expensive downstream work\n- Early-exit if the total count is zero (\"0 bugs found → skip verification entirely\")\n- Stage N's prompt references \"the other findings\" for comparison\n\nA barrier is NOT justified by:\n- \"I need to flatten/map/filter first\" — do it inside a pipeline stage: pipeline(items, stageA, r => transform([r]).flat(), stageB)\n- \"The stages are conceptually separate\" — that's what pipeline() models. Separate stages ≠ synchronized stages.\n- \"It's cleaner code\" — barrier latency is real. If 5 finders run and the slowest takes 3× the fastest, a barrier wastes 2/3 of the fast finders' idle time.\n\nSmell test: if you wrote\n  const a = await parallel(...)\n  const b = transform(a)        // flatten, map, filter — no cross-item dependency\n  const c = await parallel(b.map(...))\nthat middle transform doesn't need the barrier. Rewrite as a pipeline with the transform inside a stage. When in doubt: pipeline.\n\nConcurrent agent() calls are capped at max(4, min(16, cpu cores - 2)) per workflow — excess calls queue and run as slots free up. You can still pass 100 items to parallel()/pipeline() and they all complete; only ~10 run at any moment. Total agent count across a workflow's lifetime is capped at 1000 — a runaway-loop backstop set far above any real workflow. A single parallel()/pipeline() call accepts at most 4096 items; passing more is an explicit error, not a silent truncation.\n\nThe canonical multi-stage pattern — pipeline by default, each dimension verifies as soon as its review completes:\n  export const meta = {\n    name: 'review-changes',\n    description: 'Review changed files across dimensions, verify each finding',\n    phases: [{ title: 'Review' }, { title: 'Verify' }],\n  }\n  const DIMENSIONS = [{key: 'bugs', prompt: '...'}, {key: 'perf', prompt: '...'}]\n  const results = await pipeline(\n    DIMENSIONS,\n    d => agent(d.prompt, {label: `review:${d.key}`, phase: 'Review', schema: FINDINGS_SCHEMA}),\n    review => parallel(review.findings.map(f => () =>\n      agent(`Adversarially verify: ${f.title}`, {label: `verify:${f.file}`, phase: 'Verify', schema: VERDICT_SCHEMA})\n        .then(v => ({...f, verdict: v}))\n    ))\n  )\n  const confirmed = results.flat().filter(Boolean).filter(f => f.verdict?.isReal)\n  return { confirmed }\n  // Dimension 'bugs' findings verify while dimension 'perf' is still reviewing. No wasted wall-clock.\n\nWhen a barrier IS correct — dedup across all findings before expensive verification:\n  const all = await parallel(DIMENSIONS.map(d => () => agent(d.prompt, {schema: FINDINGS_SCHEMA})))\n  const deduped = dedupeByFileAndLine(all.filter(Boolean).flatMap(r => r.findings))  // <-- genuinely needs ALL at once\n  const verified = await parallel(deduped.map(f => () => agent(verifyPrompt(f), {schema: VERDICT_SCHEMA})))\n\nLoop-until-count pattern — accumulate to a target:\n  const bugs = []\n  while (bugs.length < 10) {\n    const result = await agent(\"Find bugs in this codebase.\", {schema: BUGS_SCHEMA})\n    bugs.push(...result.bugs)\n    log(`${bugs.length}/10 found`)\n  }\n\nLoop-until-budget pattern — scale depth to the user's \"+500k\" directive. Guard on budget.total: with no target set, remaining() is Infinity and the loop would run straight to the 1000-agent cap.\n  const bugs = []\n  while (budget.total && budget.remaining() > 50_000) {\n    const result = await agent(\"Find bugs in this codebase.\", {schema: BUGS_SCHEMA})\n    bugs.push(...result.bugs)\n    log(`${bugs.length} found, ${Math.round(budget.remaining()/1000)}k remaining`)\n  }\n\nComposing patterns — exhaustive review (find → dedup vs seen → diverse-lens panel → loop-until-dry):\n  const seen = new Set(), confirmed = []\n  let dry = 0\n  while (dry < 2) {                                              // loop-until-dry\n    const found = (await parallel(FINDERS.map(f => () =>          // barrier: collect all finders this round\n      agent(f.prompt, {phase: 'Find', schema: BUGS})))).filter(Boolean).flatMap(r => r.bugs)\n    const fresh = found.filter(b => !seen.has(key(b)))           // dedup vs ALL seen — plain code, not an agent\n    if (!fresh.length) { dry++; continue }\n    dry = 0; fresh.forEach(b => seen.add(key(b)))\n    const judged = await parallel(fresh.map(b => () =>           // every fresh bug judged concurrently...\n      parallel(['correctness','security','repro'].map(lens => () =>   // ...each by 3 distinct lenses\n        agent(`Judge \"${b.desc}\" via the ${lens} lens — real?`, {phase: 'Verify', schema: VERDICT})))\n        .then(vs => ({ b, real: vs.filter(Boolean).filter(v => v.real).length >= 2 }))))\n    confirmed.push(...judged.filter(v => v.real).map(v => v.b))\n  }\n  return confirmed\n  // dedup vs `seen`, NOT `confirmed` — else judge-rejected findings reappear every round and it never converges.\n\nQuality patterns — common shapes; pick by task and compose freely:\n- Adversarial verify: spawn N independent skeptics per finding, each prompted to REFUTE. Kill if ≥majority refute. Prevents plausible-but-wrong findings from surviving.\n    const votes = await parallel(Array.from({length: 3}, () => () =>\n      agent(`Try to refute: ${claim}. Default to refuted=true if uncertain.`, {schema: VERDICT})))\n    const survives = votes.filter(Boolean).filter(v => !v.refuted).length >= 2\n- Perspective-diverse verify: when a finding can fail in more than one way, give each verifier a distinct lens (correctness, security, perf, does-it-reproduce) instead of N identical refuters — diversity catches failure modes redundancy can't.\n- Judge panel: generate N independent attempts from different angles (e.g. MVP-first, risk-first, user-first), score with parallel judges, synthesize from the winner while grafting the best ideas from runners-up. Beats one-attempt-iterated when the solution space is wide.\n- Loop-until-dry: for unknown-size discovery (bugs, issues, edge cases), keep spawning finders until K consecutive rounds return nothing new. Simple counters (while count < N) miss the tail.\n- Multi-modal sweep: parallel agents each searching a different way (by-container, by-content, by-entity, by-time). Each is blind to what the others surface; useful when one search angle won't find everything.\n- Completeness critic: a final agent that asks \"what's missing — modality not run, claim unverified, source unread?\" What it finds becomes the next round of work.\n- No silent caps: if a workflow bounds coverage (top-N, no-retry, sampling), `log()` what was dropped — silent truncation reads as \"covered everything\" when it didn't.\n\nScale to what the user asked for. \"find any bugs\" → a few finders, single-vote verify. \"thoroughly audit this\" or \"be comprehensive\" → larger finder pool, 3–5 vote adversarial pass, synthesis stage. When unsure, lean toward thoroughness for research/review/audit requests and toward brevity for quick checks.\n\nThese patterns aren't exhaustive — compose novel harnesses when the task calls for it (tournament brackets, self-repair loops, staged escalation, whatever fits).\n\nUse this tool for multi-step orchestration where control flow should be deterministic (loops, conditionals, fan-out) rather than model-driven.\n\n## Resume\n\nThe tool result includes a runId. To resume after a pause, kill, or script edit, relaunch with Workflow({scriptPath, resumeFromRunId}) — the longest unchanged prefix of agent() calls returns cached results instantly; the first edited/new call and everything after it runs live. Same script + same args → 100% cache hit. Date.now()/Math.random()/new Date() are unavailable in scripts (they would break this) — stamp results after the workflow returns, or pass timestamps via args. Fallback when no journal is available: Read agent-<id>.jsonl files in the transcript directory and hand-author a continuation script.",
});
