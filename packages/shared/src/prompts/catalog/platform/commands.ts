// Platform region: built-in commands whose expansion is sent to the model as the user's message.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built. Comments that explain why a text is
// worded as it is moved here with the text.
import { definePrompt } from "../../registry.js";

export const PLATFORM_COMMAND_INIT_PROMPT = definePrompt({
  id: "command.init",
  title: "Built-in /init command",
  component: "utility",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/builtin-prompt-command.ts"],
  description:
    "Sent as the user's message when the user runs /init; it asks the agent to create or update the workspace AGENTS.md file.",
  placeholders: [
    "workingDirectory",
    "targetPath",
    "anetOneInstructionPath",
    "agentsInstructionPath",
    "additionalInstructions",
  ],
  defaultText: [
    "You are running ANet One's built-in /init command.",
    "",
    "Your task is to create or update a concise workspace instruction file for future ANet One agents.",
    "",
    "Target:",
    "- Workspace directory: {{workingDirectory}}",
    "- Instruction file: {{targetPath}}",
    "- Existing hidden instruction candidates: {{anetOneInstructionPath}} and {{agentsInstructionPath}}",
    "- File name must be exactly AGENTS.md.",
    "- This command targets the current workspace only. Do not write ~/.anet-one/AGENTS.md.",
    "{{additionalInstructions}}",
    "",
    "Process:",
    "1. First check whether .anet-one/AGENTS.md or .agents/AGENTS.md exists in the workspace. If either exists, tell the user they already have an instructions file, mention the path found, and stop without creating a new AGENTS.md.",
    "2. Inspect the repository before writing. Prefer Read, Glob, Grep, and safe Bash commands such as ls, find, git status, and package-manager script inspection.",
    "3. If AGENTS.md already exists, read it first and update it with Edit instead of replacing it wholesale.",
    "4. If AGENTS.md does not exist, create it at the workspace root.",
    "5. Keep the file practical and short enough for future agents to read quickly.",
    "6. Include only project-specific facts future ANet One agents would otherwise miss.",
    "7. Ask the user only if a repository-specific decision cannot be inferred and would materially change the file.",
    "",
    "Recommended AGENTS.md content:",
    "- Repository purpose and major directories.",
    "- Build, typecheck, lint, and focused test commands discovered from the repo.",
    "- Architecture boundaries and layer rules that matter for edits.",
    "- Coding conventions, import/path rules, logging rules, UI/design rules, and platform compatibility constraints if present.",
    "- Known gotchas for desktop app, web, remote, stdio, protocols, or agent runtime if this repo has them.",
    "- Any documentation files that agents should read before changing sensitive areas.",
    "",
    "After creating or editing AGENTS.md, summarize the main sections you wrote and mention the file path.",
  ].join("\n"),
});

export const PLATFORM_COMMAND_INIT_ADDITIONAL_PROMPT = definePrompt({
  id: "command.init.additional-instructions",
  title: "/init: additional user instructions",
  component: "utility",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/builtin-prompt-command.ts"],
  description:
    "Block inserted into the /init prompt, after a blank line, when the user typed text after /init; the text is quoted verbatim.",
  placeholders: ["instructions"],
  defaultText: [
    "Additional user instructions supplied with /init:",
    "```text",
    "{{instructions}}",
    "```",
  ].join("\n"),
});

/**
 * Built-in `/workflow` command body (docs/dynamic-workflow/authoring.md, "The `/workflow` command
 * and the skill"). It used to be the anet-one-guide plugin's `commands/workflow.md`; it is now
 * compiled into the CLI and expanded through the custom-command expansion of contracts
 * (`$ARGUMENTS` substitution plus the `skills:` preamble), so that the model sees the same words
 * as in the plugin era. `$ARGUMENTS` must stay in the text: without it the expansion appends the
 * arguments as a trailing "User arguments:" block at an uncontrolled position.
 */
export const PLATFORM_COMMAND_WORKFLOW_PROMPT = definePrompt({
  id: "command.workflow",
  title: "Built-in /workflow command",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/builtin-workflow-command.ts"],
  description:
    "Body of the /workflow command, sent as the user's message with the command preamble; $ARGUMENTS is replaced by the text typed after /workflow and must stay in the text.",
  placeholders: ["skillName"],
  defaultText: [
    "Use the `{{skillName}}` skill to design and launch a dynamic workflow for this request:",
    "",
    "$ARGUMENTS",
    "",
    "Decide the subagent topology before writing any code: how many subagents, which of them",
    "share a context, what result each one returns. Then write the script and call the",
    "`CreateWorkflow` tool. (`CreateWorkflow` is the dynamic-workflow tool. Do not use the",
    "legacy `Workflow` tool, and do not substitute the `Agent` tool.)",
    "",
  ].join("\n"),
});

const SLASH_COMMANDS = "apps/anet-one-cli/packages/cli/src/command-center/slash-commands.ts";
const CUSTOM_COMMAND_EXPAND = "apps/anet-one-cli/packages/cli/src/custom-command-expand.ts";
const CUSTOM_COMMAND_CONTRACT = "apps/anet-one-cli/packages/contracts/src/commands/index.ts";

export const PLATFORM_COMMAND_SKILL_PROMPT = definePrompt({
  id: "command.skill",
  title: "/skill command",
  component: "utility",
  usedIn: [SLASH_COMMANDS],
  description:
    "Sent as the user's message when the user runs /skill in the terminal or headless CLI; request holds the user's request block or the no-request sentence.",
  placeholders: ["skillName", "request"],
  defaultText: [
    "Use the skill named `{{skillName}}` for this turn.",
    "First call the `Skill` tool with name `{{skillName}}` before doing the task.",
    "After the skill content is loaded, follow its instructions and continue.",
    "",
    "{{request}}",
  ].join("\n"),
});

export const PLATFORM_COMMAND_SKILL_REQUEST_PROMPT = definePrompt({
  id: "command.skill.request",
  title: "/skill: user request",
  component: "utility",
  usedIn: [SLASH_COMMANDS],
  description:
    "Last block of the /skill prompt when the user typed a request after the skill name.",
  placeholders: ["task"],
  defaultText: "User request:\n{{task}}",
});

export const PLATFORM_COMMAND_SKILL_NO_REQUEST_PROMPT = definePrompt({
  id: "command.skill.no-request",
  title: "/skill: no request",
  component: "utility",
  usedIn: [SLASH_COMMANDS],
  description: "Last block of the /skill prompt when the user typed only the skill name.",
  defaultText:
    "No additional user request was provided. Load the skill and respond according to its instructions.",
});

export const PLATFORM_COMMAND_CUSTOM_HEADER_PROMPT = definePrompt({
  id: "command.custom.header",
  title: "Custom command preamble",
  component: "utility",
  usedIn: [CUSTOM_COMMAND_EXPAND, CUSTOM_COMMAND_CONTRACT],
  description:
    "First lines of the message sent when the user runs a custom command, in the desktop application and in the terminal; the command body follows after a blank line.",
  placeholders: ["name", "scope", "source"],
  defaultText: "Run custom command /{{name}}.\nCommand source: {{scope}}/{{source}}.",
});

export const PLATFORM_COMMAND_CUSTOM_SKILLS_PROMPT = definePrompt({
  id: "command.custom.skills",
  title: "Custom command: required skills",
  component: "utility",
  usedIn: [CUSTOM_COMMAND_EXPAND, CUSTOM_COMMAND_CONTRACT],
  description:
    "Lines added to the custom command preamble when the command declares skills; skills is the list of skill names in backticks.",
  placeholders: ["skills"],
  defaultText:
    "Required skills: {{skills}}.\nBefore following the command body, call the Skill tool for {{skills}}.",
});

export const PLATFORM_COMMAND_CUSTOM_ARGUMENTS_PROMPT = definePrompt({
  id: "command.custom.arguments",
  title: "Custom command: user arguments",
  component: "utility",
  usedIn: [CUSTOM_COMMAND_EXPAND],
  description:
    "Block appended after a blank line to a custom command body that has no $ARGUMENTS or positional placeholder when the user typed arguments.",
  placeholders: ["arguments"],
  defaultText: "User arguments:\n{{arguments}}",
});
