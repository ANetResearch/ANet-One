/** Agent connections card (specs/anet-components.md, "Agent connections"). English is the source. */
export const anetAgentConnectionsMessagesEnUS: Record<string, string> = {
  "anetComponents.agents.title": "Agent connections",
  "anetComponents.agents.description":
    "Connects Claude Code on this computer to ANet Inbox. Nothing is installed automatically: each change is shown in full and made only after confirmation.",
  "anetComponents.agents.loading": "Reading the agent connections",
  "anetComponents.agents.planning": "Preparing the change",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox is not installed. Install it in ANet components to connect agents.",
  "anetComponents.agents.availability.inbox-too-old":
    "The installed ANet Inbox does not offer agent connections. Update ANet Inbox to version 0.2.0 or later.",
  "anetComponents.agents.availability.failed": "The agent connections could not be read. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, at {path}.",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, at {path}.",
  "anetComponents.agents.claude.missing":
    "Claude Code was not found on this computer. The settings can still be prepared for it.",
  "anetComponents.agents.settings.error": "The settings file {path} could not be read: {detail}",
  "anetComponents.agents.binaryMissing":
    "The installed hooks call a program that no longer exists. Update the hooks to repair them.",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox is not running. Until it runs, Claude Code asks at the terminal.",
  "anetComponents.agents.switch.decisions": "Decisions on the paired devices",
  "anetComponents.agents.switch.decisions.description":
    "Permission requests, questions and plan approvals of Claude Code go to the paired devices. Without an answer, Claude Code asks at the terminal.",
  "anetComponents.agents.switch.progress": "Progress and messages",
  "anetComponents.agents.switch.progress.description":
    "Each turn of a Claude Code session becomes a task with its milestones and result, and the owner's messages reach the session.",
  "anetComponents.agents.switch.tools": "Tools for the agent",
  "anetComponents.agents.switch.tools.description":
    "Registers the ANet Inbox MCP server for Claude Code, so that the agent can send notices, ask questions and report its tasks itself.",
  "anetComponents.agents.partial": "Partly installed",
  "anetComponents.agents.update.description":
    "The installed connections differ from those of this ANet Inbox version.",
  "anetComponents.agents.update.hooks": "Update hooks",
  "anetComponents.agents.update.mcp": "Update MCP registration",
  "anetComponents.agents.confirm.title.hooksInstall": "Install the ANet Inbox hooks",
  "anetComponents.agents.confirm.title.hooksUninstall": "Remove the ANet Inbox hooks",
  "anetComponents.agents.confirm.title.hooksUpdate": "Update the ANet Inbox hooks",
  "anetComponents.agents.confirm.title.mcpInstall": "Register the ANet Inbox MCP server",
  "anetComponents.agents.confirm.title.mcpUninstall": "Remove the ANet Inbox MCP server",
  "anetComponents.agents.confirm.title.mcpUpdate": "Update the ANet Inbox MCP server",
  "anetComponents.agents.confirm.description":
    "ANet Inbox reports exactly the following change. All other entries and settings are kept.",
  "anetComponents.agents.confirm.replanned":
    "The files changed after the change was prepared, and nothing was applied. This is the new change.",
  "anetComponents.agents.confirm.apply": "Apply change",
  "anetComponents.agents.change.file": "File",
  "anetComponents.agents.change.profiles": "Profiles",
  "anetComponents.agents.change.scope": "Scope",
  "anetComponents.agents.change.backup": "A copy of the current file is kept beside it.",
  "anetComponents.agents.change.nothing":
    "Nothing changes: the configuration is already as requested.",
  "anetComponents.agents.change.remove": "Entries to remove: {count}",
  "anetComponents.agents.change.add": "Entries to add: {count}",
  "anetComponents.agents.change.run": "Commands to run: {count}",
  "anetComponents.agents.change.entry": "profile {profile}, time limit {timeout} s",
  "anetComponents.agents.change.async": "runs in the background",
  "anetComponents.agents.outcome.done": "The change was applied.",
  "anetComponents.agents.outcome.failed": "The change was not applied. {detail}",
  "anetComponents.agents.outcome.unavailable": "ANet Inbox cannot make this change. {detail}",
  "anetComponents.agents.outcome.busy": "Another change is in progress. Try again when it ends.",
};
