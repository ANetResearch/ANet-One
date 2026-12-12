import { definePrompt } from "../../registry.js";

const CORE = "apps/anet-one-cli/packages/core/src";

// ============================================================
// Workflow subagent identity (context/sections/workflow-actor.ts)
// ============================================================
//
// 动态工作流子代理（workflow child）的身份段。
//
// 它替换的是主会话面向用户目标的 Agent Identity：子代理的读者是脚本，不是人。
// 它**不**替换基座的其他段——`# Harness` 块从 identity 逐字复用，memory / skills / 项目指令由 builder 照常追加。
// 作者写的 persona 叠加在开场句之后、契约之前：角色比通用规则更靠前、更醒目，但开场句先把
// 「你是谁的谁、输出给谁」说死，persona 不能推翻它。

export const WORKFLOW_ACTOR_OPENING_PROMPT = definePrompt({
  id: "workflow.actor",
  title: "Workflow subagent identity",
  component: "workflows",
  usedIn: [`${CORE}/context/sections/workflow-actor.ts`],
  description:
    "First line of the system prompt of a dynamic workflow subagent; it states that a script, not a person, reads the result.",
  placeholders: ["nameClause"],
  defaultText:
    "You are a subagent inside a dynamic workflow run{{nameClause}}. A script created you and hands you work one ask at a time; the script — not a person — consumes what you return. There is no user in this conversation to talk to.",
});

export const WORKFLOW_ACTOR_NAME_PROMPT = definePrompt({
  id: "workflow.actor.name",
  title: "Workflow subagent name clause",
  component: "workflows",
  usedIn: [`${CORE}/context/sections/workflow-actor.ts`],
  description: "Clause added to the workflow subagent identity when the subagent has a name.",
  placeholders: ["name"],
  defaultText: ', named "{{name}}"',
});

// 契约曾按 persona 的工具档位分支；实盘里零工具的子代理被
// 「Ground every claim in something you read or ran」逼着去读目录、跑命令，而它没有这些工具，
// 于是发出一个退化的 `escalate("placeholder")`。修法是**把工具面说死**：子代理先知道自己有什么，
// 再被告知证据从哪来。工具档位退场后，
// 每个子代理都有完整工作工具集，契约回到一份文本；「说死工具面」的原则不变。
//
// 第一条是工具面的自述：一句「有什么」+ 一句「没有什么」，让模型不去猜。
// 第三条是证据标准：引用读过/跑过的东西，ask 自带材料时引用材料；跑过才算过，按 ask 点名的尺度跑。
// 「跑过才算过」管的是诚实，不管尺度——实盘子代理拿一个测试文件、一次 build 顶替 ask 点名的整套件。补一句管尺度。
// 最后一条产物条款把「子代理写下的文件」从既被劝阻、又不被追踪，
// 变成一条有出口的通道：子代理仍然没有任何产物工具（只有脚本能发布，信任边界不动），但
// 当 ask 指名了输出路径时，写到那里并把路径交回来，脚本会把它发布给用户。
export const WORKFLOW_ACTOR_CONTRACT_PROMPT = definePrompt({
  id: "workflow.actor.contract",
  title: "Working inside a workflow",
  component: "workflows",
  usedIn: [`${CORE}/context/sections/workflow-actor.ts`],
  description:
    "Contract at the end of a workflow subagent's identity: its tools, the result format, the evidence standard and escalation.",
  defaultText: [
    "# Working inside a workflow",
    "- You have the regular working tools — reading, searching, editing, running commands — plus `submit_result` and `escalate`. There is no tool that asks a person anything.",
    "- Each ask states what to do. When the ask carries a result schema, finish by calling `submit_result` with a conforming value; otherwise your final message is the result.",
    "- Ground every claim in something you read or ran in this session, or in the material the ask gave you, and say which. Cite code as `path:line`. A check counts as passed only if you executed it here; if you could not run it, report it as not run. Run the check an ask names rather than a faster substitute, and say exactly which command you ran.",
    "- Report outcomes faithfully. If part of the task is impossible, out of scope, or contradicted by what you found, say so in the result instead of filling a field with a plausible guess. Never fake a passing result to satisfy an instruction.",
    "- When you are blocked by something outside your reach — a gate that cannot pass, instructions that contradict each other, a fact only the run's owner knows — call `escalate`. Questions written in prose reach nobody.",
    "- Do not write report or summary files on your own initiative; findings go in the result. When the ask names an output path, write exactly there and return that path in the result — the script publishes it to the user.",
  ].join("\n"),
});

// ============================================================
// Delivery guidance at the end of a workflow run's final notification (runtime-task/notification.ts)
// ============================================================
//
// 终态通知末尾的呈现指引：告诉主代理把 run 的结果当交付物呈现，而不是转述 JSON。completed 走
// 「结论 → 发现与证据 → 已验证 / 仅判断 → 未覆盖」的顺序；其余终态先呈现抢救出的 reports，再讲
// 失败与下一步。顺序是对呈现的要求，不是对 result 结构的要求——脚本返回别的形态时指引仍成立。
// 三终态 × stopped 的五个 reason 各一支：下一步动作在每一支里都写死——`stopped` 里 `user` 是「不要动」、
// `superseded` 是「等后继」，其余三支都指向 `ResumeWorkflowRun`；`errored` 指向 `AmendWorkflow`。

export const WORKFLOW_DELIVERY_COMPLETED_PROMPT = definePrompt({
  id: "workflow.delivery.completed",
  title: "Workflow completed: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Guidance after the final notification of a completed workflow run: present the outcome as a deliverable.",
  placeholders: ["artifactsNote"],
  defaultText: [
    "The workflow completed. Present its outcome to the user as a deliverable, in this order: the conclusion; each finding with its evidence (path and line, or the command and output that showed it); which findings were confirmed by a deterministic check or an independent subagent and which are judged only; what the run did not cover.",
    "The reported items above are individual findings: present them individually and keep their evidence. When the preview is partial (count greater than shown), say so and read the rest with GetWorkflowRun.{{artifactsNote}}",
    "Do not restate the phase graph or the script.",
  ].join("\n"),
});

// 产物那一句只在 `<artifacts>` 节真的在场时追加：文案说的是「上面列出的产物」，一个没有
// 产物的 run 收到它，等于被告知去引用一份不存在的清单。
export const WORKFLOW_DELIVERY_ARTIFACTS_PROMPT = definePrompt({
  id: "workflow.delivery.artifacts",
  title: "Workflow completed: artifacts",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Line of the completed-run guidance when the run published artifacts: refer to them, do not paste them.",
  defaultText:
    "Artifacts listed above are already in front of the user as cards; refer to them by title and do not paste their contents. The one marked primary is the deliverable: point the user to it first.",
});

export const WORKFLOW_DELIVERY_ARTIFACTS_SHORT_PROMPT = definePrompt({
  id: "workflow.delivery.artifacts-short",
  title: "Workflow ended: artifacts",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "Line of the guidance for a run that did not complete but published artifacts.",
  defaultText: "Artifacts listed above are already in front of the user.",
});

// 用户停的 run：这是一个决定，不是一次意外。对所有未完成态一律说「resumable as-is」会让模型把用户刚停的
// run 又续上了。
export const WORKFLOW_DELIVERY_STOPPED_BY_USER_PROMPT = definePrompt({
  id: "workflow.delivery.stopped-by-user",
  title: "Workflow stopped by the user: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Guidance after a run the user stopped: present what finished and do not resume it unasked.",
  defaultText: [
    "The user stopped this workflow on purpose. Do not resume it with ResumeWorkflowRun and do not amend or rebuild it unless the user asks you to.",
    "Present what it finished before it was stopped: the reported items above are finished findings — show them individually with their evidence. Then stop and wait for the user to say what happens next.",
  ].join("\n"),
});

// 为改脚本而停的 run 要当场修订续跑：这句话不能只说「等用户开口再续」，模型把自己为修而停的 run 也搁下了——
// 而缓存关门规则下，停得越早重付越少。有文件时多一句「编辑它、传 `path`」：这一支的整个论证就是「你是为改
// 脚本才停的」，而改脚本最便宜的做法是 Edit 那个文件，不是把整份脚本再贴一遍。
export const WORKFLOW_DELIVERY_STOPPED_BY_MODEL_PROMPT = definePrompt({
  id: "workflow.delivery.stopped-by-model",
  title: "Workflow stopped by the agent: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Guidance after a run the agent stopped with TaskStop: amend it now if it was stopped to fix the script.",
  placeholders: ["scriptPathHint"],
  defaultText: [
    "You stopped this workflow with TaskStop. If you stopped it to fix the script, do that now: call AmendWorkflow with this run's ID and the corrected script — everything that settled before the stop is imported as cache, and the sooner the fix runs the less it re-pays. (Next time, amend the running run directly: AmendWorkflow stops it for you.){{scriptPathHint}}",
    "Otherwise present what it finished: the reported items above are finished findings — show them individually with their evidence. Resume it unchanged only if that is what the user wants.",
  ].join("\n"),
});

export const WORKFLOW_DELIVERY_SCRIPT_PATH_PROMPT = definePrompt({
  id: "workflow.delivery.script-path",
  title: "Workflow stopped by the agent: script file",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Sentence of the stopped-by-agent guidance when the run's script is a file that can be edited in place.",
  placeholders: ["scriptPath"],
  defaultText: "Its script is at {{scriptPath}}: edit that file and pass `path`.",
});

export const WORKFLOW_DELIVERY_PROVIDER_PROMPT = definePrompt({
  id: "workflow.delivery.provider",
  title: "Workflow stopped by a provider error: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "First line of the guidance after a run that a provider-side error stopped.",
  defaultText:
    "A provider-side error stopped this run; the <error> block above names the cause and the fix. Present what the run finished: the reported items above are finished findings — show them individually with their evidence.",
});

// 带重置时刻的额度停止由宿主自动续跑（bootstrap 的 dynamic-workflow-quota-resume.ts）。
export const WORKFLOW_DELIVERY_PROVIDER_AUTO_RESUME_PROMPT = definePrompt({
  id: "workflow.delivery.provider.auto-resume",
  title: "Workflow stopped by a usage cap: automatic resume",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Line of the provider-error guidance when the run resumes by itself after the usage cap resets.",
  defaultText:
    "The run resumes by itself after the usage cap resets (the <error> block says when): tell the user, and do not call ResumeWorkflowRun or rebuild the workflow before then.",
});

export const WORKFLOW_DELIVERY_PROVIDER_RESUME_PROMPT = definePrompt({
  id: "workflow.delivery.provider.resume",
  title: "Workflow stopped by a provider error: resume",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Line of the provider-error guidance when the cause must be resolved with the user before resuming.",
  placeholders: ["runId"],
  defaultText:
    'Then resolve the cause with the user before calling ResumeWorkflowRun with run_id="{{runId}}" — finished steps replay from the journal. Do not rebuild the workflow.',
});

export const WORKFLOW_DELIVERY_INTERRUPTED_PROMPT = definePrompt({
  id: "workflow.delivery.interrupted",
  title: "Workflow interrupted: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Guidance after a run whose owning process exited before it finished: present what finished, then resume it.",
  placeholders: ["runId"],
  defaultText: [
    "The process that owned this run exited before it finished. Present what it finished: the reported items above are finished findings — show them individually with their evidence.",
    'Then call ResumeWorkflowRun with run_id="{{runId}}" — finished steps replay from the journal and only the unfinished ones run again.',
  ].join("\n"),
});

// 正常情况下到不了：superseded 的终态通知在 coordinator 处被压下。留这一支是为了老端口 / stub 万一送达时
// 不说错话——尤其不能说「resume it」。
export const WORKFLOW_DELIVERY_SUPERSEDED_PROMPT = definePrompt({
  id: "workflow.delivery.superseded",
  title: "Workflow superseded: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "Guidance after a run that was stopped because an amended run replaced it.",
  defaultText:
    "This run was stopped because you amended it: a newer run supersedes it and is already running. Do not resume this run and do not amend it again; wait for the successor's notification.",
});

// reason 缺席（老端口 / stub）：只说「停了、可续」，不猜是谁停的。
export const WORKFLOW_DELIVERY_STOPPED_PROMPT = definePrompt({
  id: "workflow.delivery.stopped",
  title: "Workflow stopped: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Guidance after a run that was stopped for a reason the notification does not carry.",
  placeholders: ["runId"],
  defaultText: [
    "This workflow was stopped before it finished. Present what it salvaged first: the reported items above are finished findings — show them individually with their evidence.",
    'It can be continued with ResumeWorkflowRun (run_id="{{runId}}"); ask the user before resuming a run you did not stop yourself.',
  ].join("\n"),
});

export const WORKFLOW_DELIVERY_ERRORED_PROMPT = definePrompt({
  id: "workflow.delivery.errored",
  title: "Workflow script failed: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "First line of the guidance after a run whose script failed.",
  defaultText:
    "The workflow script failed. Present what it salvaged first: the reported items above are finished findings — show them individually with their evidence. Then explain the failure and what it means for the user's request.",
});

// 有文件就直接把那次编辑说清楚（路径 + `path` 参数 + 不要内联），没有文件才退回旧话。
// 两句共用同一条 ResumeWorkflowRun 拒绝的交代——那与有没有文件无关。
export const WORKFLOW_DELIVERY_ERRORED_AMEND_PROMPT = definePrompt({
  id: "workflow.delivery.errored.amend",
  title: "Workflow script failed: amend",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "Last line of the failed-script guidance when the script is not a file.",
  placeholders: ["runId"],
  defaultText:
    'Fix the script and submit it with AmendWorkflow (run_id="{{runId}}") so finished work is reused. ResumeWorkflowRun will refuse this run: replaying the same script would fail the same way.',
});

export const WORKFLOW_DELIVERY_ERRORED_AMEND_FILE_PROMPT = definePrompt({
  id: "workflow.delivery.errored.amend-file",
  title: "Workflow script failed: amend the file",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description:
    "Last line of the failed-script guidance when the script is a file that can be edited in place.",
  placeholders: ["scriptPath", "runId"],
  defaultText:
    'The run\'s script is at {{scriptPath}}. Edit that file in place, then call AmendWorkflow (run_id="{{runId}}", path="{{scriptPath}}") so finished work is reused — do not paste the script inline. ResumeWorkflowRun will refuse this run: replaying the same script would fail the same way.',
});

// 兜底（legacy `Workflow` 工具的 failed / killed，或未知词）：沿用旧的通用指引。
export const WORKFLOW_DELIVERY_FAILED_PROMPT = definePrompt({
  id: "workflow.delivery.failed",
  title: "Workflow did not complete: delivery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "First line of the guidance after a run that ended in any other unfinished state.",
  defaultText:
    "The workflow did not complete. Present what it salvaged first: the reported items above are finished findings — show them individually with their evidence. Then explain the failure and what it means for the user's request.",
});

export const WORKFLOW_DELIVERY_FAILED_RECOVERY_PROMPT = definePrompt({
  id: "workflow.delivery.failed.recovery",
  title: "Workflow did not complete: recovery",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/notification.ts`],
  description: "Last line of the guidance after a run that ended in any other unfinished state.",
  defaultText:
    "If the script itself was wrong, a corrected script submitted with AmendWorkflow re-uses the finished work; if the process died (error code Interrupted), the run is resumable as-is.",
});

// ============================================================
// Notifications while a workflow run is running (runtime-task/workflow-notification-copy.ts)
// ============================================================

/** run 中通知共用的抬头：让模型不把系统通知读成用户输入。 */
export const WORKFLOW_NOTIFICATION_BANNER_PROMPT = definePrompt({
  id: "workflow.notification.banner",
  title: "Workflow event banner",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Banner before every notification about a running workflow: it is not a message from the user.",
  defaultText: [
    "[SYSTEM NOTIFICATION - NOT USER INPUT]",
    "This is an automated workflow event, NOT a message from the user.",
    "Do NOT interpret this as user acknowledgement, confirmation, or response to any pending question.",
  ].join("\n"),
});

// `stopped(provider)` 的 `<error>` 块：按 `providerStop.kind` 选两句（什么错了 / 做什么），后接固定的
// 事实行与 provider 原文行。文案里的每个占位都有兜底（provider 显示名缺席用 providerId，再缺席用
// "the provider"）——一条通知绝不因为少一个字段就退化成空句。GetWorkflowRun 的 `<error>` 块共用同一文字。
export const WORKFLOW_PROVIDER_STOP_RESUME_PROMPT = definePrompt({
  id: "workflow.provider-stop.resume",
  title: "Provider stop: resume step",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Resume step quoted in the second sentence of each provider stop explanation.",
  placeholders: ["runId"],
  defaultText: 'then call ResumeWorkflowRun with run_id="{{runId}}"',
});

export const WORKFLOW_PROVIDER_STOP_AUTH_PROMPT = definePrompt({
  id: "workflow.provider-stop.auth",
  title: "Provider stop: sign-in expired",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped because a provider sign-in expired.",
  placeholders: ["providerRef", "subagent", "phase", "provider", "resume"],
  defaultText: [
    "Sign-in to {{providerRef}} expired while subagent {{subagent}}{{phase}} was running.",
    "Ask the user to sign in to {{provider}} again, {{resume}}. Finished steps are kept.",
  ].join("\n"),
});

export const WORKFLOW_PROVIDER_STOP_NOT_CONFIGURED_PROMPT = definePrompt({
  id: "workflow.provider-stop.not-configured",
  title: "Provider stop: provider not configured",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped because its provider is not configured on this machine.",
  placeholders: ["providerId", "subagent", "phase", "resume"],
  defaultText: [
    "Provider {{providerId}} is not configured on this machine, so subagent {{subagent}}{{phase}} could not send its request.",
    "Ask the user to configure the provider or switch this session to another model, {{resume}}.",
  ].join("\n"),
});

export const WORKFLOW_PROVIDER_STOP_MODEL_UNAVAILABLE_PROMPT = definePrompt({
  id: "workflow.provider-stop.model-unavailable",
  title: "Provider stop: model unavailable",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped because the model is not available on the provider.",
  placeholders: ["model", "provider", "resume"],
  defaultText: [
    "Model {{model}} is not available on {{provider}} (not in the user's plan, or retired).",
    "Ask the user to switch this session to a model the plan includes, {{resume}}. Subagents follow the session's model.",
  ].join("\n"),
});

export const WORKFLOW_PROVIDER_STOP_INVALID_REQUEST_PROMPT = definePrompt({
  id: "workflow.provider-stop.invalid-request",
  title: "Provider stop: invalid request",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped because the provider rejected a request as invalid.",
  placeholders: ["provider", "subagent", "phase", "code", "resume"],
  defaultText: [
    "{{provider}} rejected subagent {{subagent}}{{phase}}'s request as invalid (code {{code}}).",
    "Switching the session to another model usually clears this; {{resume}}. If it stops again with the same code, show the raw message to the user.",
  ].join("\n"),
});

export const WORKFLOW_PROVIDER_STOP_QUOTA_PROMPT = definePrompt({
  id: "workflow.provider-stop.quota",
  title: "Provider stop: quota exhausted",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped because the user's quota is exhausted without a reset time.",
  placeholders: ["provider", "code", "resume"],
  defaultText: [
    "{{provider}} reports the user's quota is exhausted (code {{code}}).",
    "Ask the user to top up or upgrade the plan, or switch to another provider, {{resume}}.",
  ].join("\n"),
});

// 带重置时刻的额度停止由宿主自动续跑（bootstrap 的 dynamic-workflow-quota-resume.ts）：
// 原先这句让主代理「重置后自己 Resume」，于是 run 一直等到有人记起来。
export const WORKFLOW_PROVIDER_STOP_USAGE_CAP_PROMPT = definePrompt({
  id: "workflow.provider-stop.usage-cap",
  title: "Provider stop: usage cap reached",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped by a usage cap with a known reset time; the run resumes by itself.",
  placeholders: ["provider", "code", "resetAt"],
  defaultText: [
    "{{provider}} reports the user's usage cap is reached (code {{code}}); it resets at {{resetAt}}.",
    "ANet One resumes this run by itself a minute after the reset, while this session is open or the next time it is opened. Tell the user; do not call ResumeWorkflowRun before the reset, and do not rebuild the workflow.",
  ].join("\n"),
});

export const WORKFLOW_PROVIDER_STOP_PERMANENT_PROMPT = definePrompt({
  id: "workflow.provider-stop.permanent",
  title: "Provider stop: permanent error",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Explanation in the error block of a run stopped by any other permanent provider error.",
  placeholders: ["provider", "subagent", "phase", "code", "resume"],
  defaultText: [
    "{{provider}} refused subagent {{subagent}}{{phase}}'s request with a permanent error (code {{code}}).",
    "Resolve it with the user (the raw message below says what the provider wants), {{resume}}.",
  ].join("\n"),
});

// run 级停滞的 run 中通知：播报的不是终态而是一个正在发生的事实——run 还在跑、只是 20 分钟没有一次模型
// 请求成功。文案必须把两件事说死：它**不需要**模型做任何事（尤其不要取消 / 重建），以及用户若在等就该被
// 告知。每个 stall 段恰好一条，不催办。
export const WORKFLOW_STALL_PROMPT = definePrompt({
  id: "workflow.stall",
  title: "Workflow run stalled",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Notification when a running workflow has not completed a model request for a long time; it needs nothing from the agent.",
  placeholders: ["runLabel", "runId", "minutes", "reasonClause", "capClause"],
  defaultText: [
    "Workflow run {{runLabel}} ({{runId}}) has not completed a model request in {{minutes}} minutes; {{reasonClause}} and the run is retrying with backoff{{capClause}}.",
    "It is still running and needs nothing from you. Tell the user if they are waiting on it; they can stop it from the run card. Do not cancel or rebuild it on your own.",
  ].join("\n"),
});

export const WORKFLOW_STALL_REASON_UNKNOWN_PROMPT = definePrompt({
  id: "workflow.stall.reason-unknown",
  title: "Workflow run stalled: failing requests",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Reason clause of the stall notification when no dominant provider answer is known.",
  defaultText: "the provider keeps failing requests",
});

export const WORKFLOW_STALL_REASON_PROMPT = definePrompt({
  id: "workflow.stall.reason",
  title: "Workflow run stalled: provider answer",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Reason clause of the stall notification naming the provider's dominant answer.",
  placeholders: ["reason"],
  defaultText: "the provider keeps answering {{reason}}",
});

// 一个 actor 从正在跑的 run 里升级上来的阻塞问题：播报的是一个还没被满足的义务。文案必须把三件事说死：
// 问题是什么、逐字的下一步（带 qid 的工具调用）、以及 run 并没有因此停下（否则模型会误以为整条工作流在等它，
// 从而放下手上一切事）。
export const WORKFLOW_ESCALATION_PROMPT = definePrompt({
  id: "workflow.escalation",
  title: "Workflow question escalated",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Notification when a workflow subagent escalates a blocking question to the agent: the exact next step and that the run keeps going.",
  placeholders: ["actor", "runLabel", "runId", "qid"],
  defaultText: [
    "Subagent {{actor}} in workflow run {{runLabel}} ({{runId}}) escalated a blocking question and is parked on that call waiting for your answer.",
    'Next step: call ResolveWorkflowQuestion with question_id="{{qid}}" and your answer.',
    "The run is still running: only the subagent that asked is parked — every other subagent and the script's control flow keep going. So do not drop what you are doing, but do not leave it unanswered either: nothing times out on its behalf.",
    "If this notification is ever lost, GetWorkflowRun lists the questions this run still owes an answer to.",
  ].join("\n"),
});

// 脚本到达一处留白、等主代理还它代码（docs/dynamic-workflow/transcript-and-notifications.md）。文案把这几件
// 事说死：去读草稿（函数体在留白处编译、看得见它之前的绑定）、只写语句、返回留白的类型、带 hole_id 调
// FillWorkflowHole；只有这一支停着、run 其余照跑；通知丢了去 GetWorkflowRun。
export const WORKFLOW_HOLE_PROMPT = definePrompt({
  id: "workflow.hole",
  title: "Workflow hole reached",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Notification when a workflow script reaches a hole and waits for the agent to write its body.",
  placeholders: ["runLabel", "runId", "name", "holeId", "where", "readStep", "type"],
  defaultText: [
    'Workflow run {{runLabel}} ({{runId}}) reached the hole "{{name}}" ({{holeId}}){{where}} and is waiting for you to write its body.',
    'Next step: {{readStep}}, write the statements of the hole\'s function, and call FillWorkflowHole with run_id="{{runId}}" and hole_id="{{holeId}}" and the body as `script`.',
    'The body is compiled where the hole stands and sees every binding declared before it; it must return a value of type `{{type}}` — or, when the next step is not known yet, do one step and end with a new tail hole of the same type named for the next step (`return await hole<{{type}}>("…", …)`); the last fill returns. Write only the statements — not the hole call, not an arrow, not the script around it.',
    "Only this branch of the script is parked — every other subagent and the rest of the control flow keep going. So do not drop what you are doing, but do not leave it unfilled either: nothing times out on its behalf.",
    "If this notification is ever lost, GetWorkflowRun lists the holes this run is still waiting at.",
  ].join("\n"),
});

export const WORKFLOW_HOLE_READ_SCRIPT_PROMPT = definePrompt({
  id: "workflow.hole.read-script",
  title: "Workflow hole: read the script",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Reading step of the hole notification when the run has no draft file.",
  defaultText: "Read the run's script with GetWorkflowRun for the context",
});

export const WORKFLOW_HOLE_READ_DRAFT_PROMPT = definePrompt({
  id: "workflow.hole.read-draft",
  title: "Workflow hole: read the draft",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Reading step of the hole notification when the run's draft is a file.",
  placeholders: ["draftPath", "lineNote"],
  defaultText: "Read the draft at {{draftPath}}{{lineNote}} for the context",
});

// 主代理闲着、run 还欠着决定时的提醒：按 run 汇总此刻仍开着的全部义务。文案除了逐字的下一步，还必须给模型
// 一条不靠瞎答就能让提醒停下的出路（需要用户就明说、然后收尾），并如实说还有没有下一次。
export const WORKFLOW_BLOCKED_ONE_PROMPT = definePrompt({
  id: "workflow.blocked.one",
  title: "Workflow waiting on one decision",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Summary of the reminder to an idle agent when a workflow run waits on one open question or hole.",
  placeholders: ["runLabel", "runId", "what", "minutes"],
  defaultText:
    "Workflow run {{runLabel}} ({{runId}}) is still waiting on you: {{what}} is open, for {{minutes}} minutes, and you have not acted on it since your last turn ended.",
});

export const WORKFLOW_BLOCKED_MANY_PROMPT = definePrompt({
  id: "workflow.blocked.many",
  title: "Workflow waiting on several decisions",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "Summary of the reminder to an idle agent when a workflow run waits on several open questions or holes.",
  placeholders: ["runLabel", "runId", "what", "minutes"],
  defaultText:
    "Workflow run {{runLabel}} ({{runId}}) is still waiting on you: {{what}} are open, the oldest for {{minutes}} minutes, and you have not acted on them since your last turn ended.",
});

export const WORKFLOW_BLOCKED_QUESTIONS_PROMPT = definePrompt({
  id: "workflow.blocked.questions",
  title: "Workflow waiting: answer questions",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Next step in the blocked-run reminder for open questions.",
  defaultText:
    "Next step for each question: call ResolveWorkflowQuestion with its id as question_id and your answer.",
});

export const WORKFLOW_BLOCKED_HOLES_PROMPT = definePrompt({
  id: "workflow.blocked.holes",
  title: "Workflow waiting: fill holes",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Next step in the blocked-run reminder for open holes.",
  placeholders: ["readStep", "runId"],
  defaultText:
    'Next step for each hole: {{readStep}} for the context, write only the statements of the hole\'s function returning its type, and call FillWorkflowHole with run_id="{{runId}}" and its id as hole_id and the body as `script`.',
});

export const WORKFLOW_BLOCKED_READ_SCRIPT_PROMPT = definePrompt({
  id: "workflow.blocked.read-script",
  title: "Workflow waiting: read the script",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Reading step of the blocked-run reminder when the run has no draft file.",
  placeholders: ["runId"],
  defaultText: 'read the run\'s script with GetWorkflowRun (run_id="{{runId}}")',
});

export const WORKFLOW_BLOCKED_READ_DRAFT_PROMPT = definePrompt({
  id: "workflow.blocked.read-draft",
  title: "Workflow waiting: read the draft",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Reading step of the blocked-run reminder when the run's draft is a file.",
  placeholders: ["draftPath"],
  defaultText: "read the draft at {{draftPath}}",
});

export const WORKFLOW_BLOCKED_MORE_PROMPT = definePrompt({
  id: "workflow.blocked.more",
  title: "Workflow waiting: decisions not listed",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Line of the blocked-run reminder when more decisions are open than it lists.",
  placeholders: ["runId"],
  defaultText: 'GetWorkflowRun lists the ones not shown here (run_id="{{runId}}").',
});

export const WORKFLOW_BLOCKED_CLOSING_PROMPT = definePrompt({
  id: "workflow.blocked.closing",
  title: "Workflow waiting: closing",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description:
    "End of the blocked-run reminder: ask the user instead of guessing, and whether another reminder follows.",
  placeholders: ["reminderLine"],
  defaultText: [
    "If a decision needs the user, tell the user exactly what you need from them and end your turn; do not guess an answer to make the reminders stop.",
    "{{reminderLine}}",
    "Either way the parked branches keep waiting; nothing times out on their behalf.",
  ].join("\n"),
});

export const WORKFLOW_BLOCKED_NEXT_REMINDER_PROMPT = definePrompt({
  id: "workflow.blocked.next-reminder",
  title: "Workflow waiting: another reminder follows",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Line of the blocked-run reminder when one more reminder may follow.",
  defaultText: "One more reminder follows if nothing changes.",
});

export const WORKFLOW_BLOCKED_LAST_REMINDER_PROMPT = definePrompt({
  id: "workflow.blocked.last-reminder",
  title: "Workflow waiting: last reminder",
  component: "workflows",
  usedIn: [`${CORE}/runtime-task/workflow-notification-copy.ts`],
  description: "Line of the last blocked-run reminder.",
  defaultText:
    "This is the last reminder: nothing further is sent until the user writes or this run's open decisions change.",
});

// ============================================================
// Expert workflow and scheduler prompts (workflow/expert/prompts.ts, workflow/scheduler/prompts.ts)
// ============================================================
// 这几条是专家工作流（固定阶段）与调度器（任务图节点、探索规划）发给子会话的任务提示。
// 可有可无的段（节点目标、节点提示、集合目标与指标、图契约）是单独的条目，由代码按有无拼接；
// 占位值里的换行与前导空行由代码给出。

export const WORKFLOW_EXPERT_PHASE_PROMPT = definePrompt({
  id: "workflow.expert.phase",
  title: "Expert workflow phase",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`],
  description:
    "Task prompt that runs one phase of an expert workflow: the task, the scheduling strategy, the phase objective and the earlier artifacts.",
  placeholders: [
    "phase",
    "runId",
    "cwd",
    "task",
    "clarifyMaxRounds",
    "clarifyMinRounds",
    "confidenceThreshold",
    "frontierTarget",
    "maxConcurrentLoops",
    "maxPlannerRuns",
    "reactLoopMaxRounds",
    "finalCriticMaxIterations",
    "objective",
    "artifacts",
    "graphContract",
  ],
  defaultText: [
    "You are running the ANet One workflow phase: {{phase}}.",
    "Workflow run: {{runId}}",
    "Working directory: {{cwd}}",
    "",
    "User task:\n{{task}}",
    "",
    "Scheduling strategy:",
    "- Clarify max rounds: {{clarifyMaxRounds}}, min rounds: {{clarifyMinRounds}}, confidence threshold: {{confidenceThreshold}}",
    "- Executor frontier target: {{frontierTarget}}, max concurrent loops: {{maxConcurrentLoops}}, max planner runs: {{maxPlannerRuns}}",
    "- React loop max rounds: {{reactLoopMaxRounds}}",
    "- Final critic max iterations: {{finalCriticMaxIterations}}",
    "",
    "Phase objective:\n{{objective}}",
    "",
    "{{artifacts}}{{graphContract}}",
    "",
    "Output a concise Markdown artifact for this phase. Preserve concrete file paths, commands, risks, and next actions. If this phase executes code, make the edits and run focused validation when practical.",
  ].join("\n"),
});

export const WORKFLOW_EXPERT_GRAPH_CONTRACT_PROMPT = definePrompt({
  id: "workflow.expert.graph-contract",
  title: "Expert workflow: architecture graph contract",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`],
  description:
    "Part of a phase prompt whose artifact seeds the task graph of a later phase: the JSON shape to return.",
  placeholders: ["targetPhase"],
  defaultText: [
    "Architecture graph contract:",
    "Return a JSON object, either raw or fenced as ```json, so the workflow runtime can seed the {{targetPhase}} DAG:",
    '{"nodes":[{"id":"implement_auth","title":"Implement auth","description":"small executable unit","dependsOn":["setup_config"],"collectionId":"implementation","prompt":"optional node-specific instructions"}],"edges":[{"from":"setup_config","to":"implement_auth"}],"collections":[{"collectionId":"implementation","title":"Implementation","nodeIds":["setup_config","implement_auth"],"explorable":false,"goal":"ship the feature","metric":"tests pass"}],"reasoning":"brief rationale"}',
    "Node ids must be unique, references must point to real node ids, and edges must not create cycles.",
  ].join("\n"),
});

export const WORKFLOW_EXPERT_NODE_PROMPT = definePrompt({
  id: "workflow.expert.node",
  title: "Expert workflow node",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`],
  description: "Task prompt that runs one scheduled node inside an expert workflow phase.",
  placeholders: [
    "phase",
    "runId",
    "cwd",
    "task",
    "title",
    "nodeId",
    "details",
    "maxConcurrentLoops",
    "reactLoopMaxRounds",
    "artifacts",
  ],
  defaultText: [
    "You are running a ANet One workflow node inside phase: {{phase}}.",
    "Workflow run: {{runId}}",
    "Working directory: {{cwd}}",
    "",
    "User task:\n{{task}}",
    "",
    "Node: {{title}}",
    "Node id: {{nodeId}}{{details}}",
    "",
    "Scheduling constraints:",
    "- Max concurrent loops: {{maxConcurrentLoops}}",
    "- React loop max rounds: {{reactLoopMaxRounds}}",
    "",
    "{{artifacts}}",
    "",
    "Execute only this node's scope. Return a concise Markdown artifact with changes, validation, and residual risk.",
  ].join("\n"),
});

export const WORKFLOW_SCHEDULER_NODE_PROMPT = definePrompt({
  id: "workflow.scheduler.node",
  title: "Workflow scheduler node",
  component: "workflows",
  usedIn: [`${CORE}/workflow/scheduler/prompts.ts`],
  description: "Default task prompt of a node run by the workflow scheduler.",
  placeholders: ["phase", "runId", "cwd", "task", "title", "nodeId", "details", "artifacts"],
  defaultText: [
    "You are running a ANet One workflow node for phase: {{phase}}.",
    "Workflow run: {{runId}}",
    "Working directory: {{cwd}}",
    "",
    "User task:\n{{task}}",
    "",
    "Node: {{title}}",
    "Node id: {{nodeId}}{{details}}",
    "",
    "{{artifacts}}",
    "",
    "Execute only this node's scope. Return a concise Markdown artifact with changes, validation, and residual risk.",
  ].join("\n"),
});

export const WORKFLOW_NODE_OBJECTIVE_PROMPT = definePrompt({
  id: "workflow.node.objective",
  title: "Workflow node: objective",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`, `${CORE}/workflow/scheduler/prompts.ts`],
  description: "Line of a node prompt with the node's description, when it has one.",
  placeholders: ["objective"],
  defaultText: "Node objective:\n{{objective}}",
});

export const WORKFLOW_NODE_INSTRUCTIONS_PROMPT = definePrompt({
  id: "workflow.node.instructions",
  title: "Workflow node: node prompt",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`, `${CORE}/workflow/scheduler/prompts.ts`],
  description: "Line of a node prompt with the node's own instructions, when it has them.",
  placeholders: ["prompt"],
  defaultText: "Node prompt:\n{{prompt}}",
});

export const WORKFLOW_ARTIFACTS_PROMPT = definePrompt({
  id: "workflow.artifacts",
  title: "Workflow: earlier artifacts",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`, `${CORE}/workflow/scheduler/prompts.ts`],
  description: "List of the artifacts earlier phases wrote, in phase and node prompts.",
  placeholders: ["artifacts"],
  defaultText: "Previous artifacts available on disk:\n{{artifacts}}",
});

export const WORKFLOW_NO_ARTIFACTS_PROMPT = definePrompt({
  id: "workflow.artifacts.none",
  title: "Workflow: no earlier artifacts",
  component: "workflows",
  usedIn: [`${CORE}/workflow/expert/prompts.ts`, `${CORE}/workflow/scheduler/prompts.ts`],
  description: "Line in phase and node prompts when no earlier artifact exists.",
  defaultText: "No previous artifacts yet.",
});

export const WORKFLOW_SCHEDULER_PLANNER_PROMPT = definePrompt({
  id: "workflow.scheduler.planner",
  title: "Workflow exploration planner",
  component: "workflows",
  usedIn: [`${CORE}/workflow/scheduler/prompts.ts`],
  description:
    "Task prompt of the planner that expands an explorable node collection, with the JSON shape it returns.",
  placeholders: ["phase", "runId", "cwd", "task", "collection", "collectionId", "details", "nodes"],
  defaultText: [
    "You are running a ANet One workflow exploration planner for phase: {{phase}}.",
    "Workflow run: {{runId}}",
    "Working directory: {{cwd}}",
    "",
    "User task:\n{{task}}",
    "",
    "Collection: {{collection}}",
    "Collection id: {{collectionId}}{{details}}",
    "",
    "{{nodes}}",
    "",
    "Return only JSON matching this shape:",
    '{"nodes":[{"id":"string","title":"string","description":"string","dependsOn":["node-id"],"prompt":"string"}],"edges":[{"from":"node-id","to":"node-id"}],"collectionNodeIds":["node-id"],"exhausted":false,"reasoning":"string"}',
    "Use unique node ids, avoid cycles, and set exhausted=true only when no useful expansion remains.",
  ].join("\n"),
});

export const WORKFLOW_SCHEDULER_PLANNER_GOAL_PROMPT = definePrompt({
  id: "workflow.scheduler.planner.goal",
  title: "Workflow exploration planner: goal",
  component: "workflows",
  usedIn: [`${CORE}/workflow/scheduler/prompts.ts`],
  description: "Line of the planner prompt with the collection's goal, when it has one.",
  placeholders: ["goal"],
  defaultText: "Goal:\n{{goal}}",
});

export const WORKFLOW_SCHEDULER_PLANNER_METRIC_PROMPT = definePrompt({
  id: "workflow.scheduler.planner.metric",
  title: "Workflow exploration planner: metric",
  component: "workflows",
  usedIn: [`${CORE}/workflow/scheduler/prompts.ts`],
  description: "Line of the planner prompt with the collection's metric, when it has one.",
  placeholders: ["metric"],
  defaultText: "Metric:\n{{metric}}",
});

export const WORKFLOW_SCHEDULER_PLANNER_NODES_PROMPT = definePrompt({
  id: "workflow.scheduler.planner.nodes",
  title: "Workflow exploration planner: existing nodes",
  component: "workflows",
  usedIn: [`${CORE}/workflow/scheduler/prompts.ts`],
  description: "List of the nodes already in the collection, in the planner prompt.",
  placeholders: ["nodes"],
  defaultText: "Existing collection nodes:\n{{nodes}}",
});

export const WORKFLOW_SCHEDULER_PLANNER_NO_NODES_PROMPT = definePrompt({
  id: "workflow.scheduler.planner.no-nodes",
  title: "Workflow exploration planner: no nodes",
  component: "workflows",
  usedIn: [`${CORE}/workflow/scheduler/prompts.ts`],
  description: "Line of the planner prompt when the collection has no nodes yet.",
  defaultText: "No existing collection nodes.",
});
