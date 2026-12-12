/** Settings > Security and control (docs/anet/control.rst), English source text. Every locale file has the same keys. */
export const securityControlMessagesEnUS: Record<string, string> = {
  "settings.securityControl.title": "Security and control",
  "settings.securityControl.intro":
    "Each protection is on by default and applies to this computer: the desktop application and the agents it starts.",
  "settings.securityControl.remoteNote":
    "Agents on SSH hosts, WSL, containers and standalone servers keep every protection on.",
  "settings.securityControl.readOnly":
    "Read-only here; these settings can be changed only in the desktop application.",
  "settings.securityControl.saveFailed": "The setting could not be saved. Try again.",
  "settings.securityControl.protections": "Protections",

  "settings.securityControl.fullControl.title": "Full control",
  "settings.securityControl.fullControl.description":
    "Turns off every protection on this page; turning it off restores each protection's previous setting.",
  "settings.securityControl.fullControl.active":
    "Full control is on: every protection is off. Individual settings are kept and apply again when it is turned off.",
  "settings.securityControl.fullControl.confirm.title": "Turn on full control?",
  "settings.securityControl.fullControl.confirm.description":
    "The following protections will be off until full control is turned off again.",
  "settings.securityControl.fullControl.confirm.action": "Turn on full control",
  "settings.securityControl.fullControl.confirm.cancel": "Cancel",

  "settings.securityControl.permissionPrompts.title": "Permission prompts",
  "settings.securityControl.permissionPrompts.description":
    "Tools request approval as the permission mode of the conversation requires.",
  "settings.securityControl.permissionPrompts.off":
    "When off, tools run without approval in every mode; Plan mode still prevents changes, and agent questions still wait for an answer.",

  "settings.securityControl.riskConfirmation.title": "Risk classification",
  "settings.securityControl.riskConfirmation.description":
    "Rates commands by risk: dangerous commands in Autonomous mode and high-risk ANet Inbox requests need extra confirmation; Git in untrusted repositories is not treated as read-only.",
  "settings.securityControl.riskConfirmation.off":
    "When off, no command is rated as high risk, and none needs an extra confirmation.",

  "settings.securityControl.configurationProtection.title": "Configuration protection",
  "settings.securityControl.configurationProtection.description":
    "Agent changes to ANet One settings, credentials, prompt overrides and agent configuration require approval in every mode; reading is unaffected.",
  "settings.securityControl.configurationProtection.off":
    "When off, these files count as ordinary files outside the workspace; an agent allowed to edit there can change them, including these protections.",

  "settings.securityControl.remoteHighRiskApproval.title": "Phone approval of high-risk requests",
  "settings.securityControl.remoteHighRiskApproval.description":
    "In mobile remote control, high-risk requests can only be denied. Allowing them requires this computer.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "When off, a phone in remote control can allow high-risk requests after a confirmation on the phone.",

  "settings.securityControl.privateNetworkGuard.title": "Private-network protection",
  "settings.securityControl.privateNetworkGuard.description":
    "Web fetch refuses loopback, link-local, private-range and cloud metadata addresses.",
  "settings.securityControl.privateNetworkGuard.off":
    "When off, web fetch can reach these addresses, and plain http to them is not upgraded to https.",

  "settings.securityControl.promptInjectionFraming.title": "Untrusted-content framing",
  "settings.securityControl.promptInjectionFraming.description":
    "Messages from other agents, background notifications and generated-page state reach the model marked as untrusted, not as instructions or approval.",
  "settings.securityControl.promptInjectionFraming.off":
    "When off, such content reaches the model without these markings.",

  "settings.securityControl.contentIsolation.title": "Generated-page and plugin isolation",
  "settings.securityControl.contentIsolation.description":
    "Generated pages and plugin views load only bundled and inline resources; network access is limited to what a plugin declares.",
  "settings.securityControl.contentIsolation.off":
    "When off, these pages can load external resources and use the network, but never access the application or Node.",

  "settings.securityControl.secretRedaction.title": "Secret redaction",
  "settings.securityControl.secretRedaction.description":
    "Masks keys, tokens, passwords and authorization headers in local logs, diagnostics, exported logs and the model input and output record.",
  "settings.securityControl.secretRedaction.off":
    "When off, these values are written as they are. Credential store files are never included in exported logs.",

  "settings.securityControl.shareConfirmation.title": "Confirmation before publishing",
  "settings.securityControl.shareConfirmation.description":
    "Publishing a shared conversation requires confirming that it has been checked for private information.",
  "settings.securityControl.shareConfirmation.off":
    "When off, a shared conversation is published without this confirmation.",

  "settings.securityControl.updateVerification.title": "Update verification",
  "settings.securityControl.updateVerification.description":
    "Updates install only with a checksum from the update feed and, on Windows, a validly signed installer.",
  "settings.securityControl.updateVerification.off":
    "When off, an update that fails these checks installs only after confirming a dialog that names the failed check.",

  "settings.securityControl.repetitionGuard.title": "Repetition guard",
  "settings.securityControl.repetitionGuard.description":
    "Stops and re-requests replies caught in a repetition loop, and reminds the agent of repeated tool calls or results.",
  "settings.securityControl.repetitionGuard.off":
    "When off, replies run to the end, and no repetition reminders are added.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Confirmation before opening executable files",
  "settings.securityControl.executableOpenConfirmation.description":
    "Opening a file that the system would run as a program or script asks for confirmation first.",
  "settings.securityControl.executableOpenConfirmation.off":
    "When off, such files open without confirmation.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "Records on this computer",
  "settings.securityControl.records.intro":
    "Each record is kept only while its switch is on, for the application, its services, its agents and the local core.",
  "settings.securityControl.records.notAffected":
    "Conversations, settings, credentials and paired devices are not affected.",
  "settings.securityControl.records.logFiles.title": "Application and agent log files",
  "settings.securityControl.records.logFiles.description":
    "Diagnostic log files of the application, its services, its agents and the local core; Help > Export logs collects them.",
  "settings.securityControl.records.logFiles.off":
    "When off, no log files are written and Export logs is unavailable; a fatal error may still write one line to standard error.",
  "settings.securityControl.records.logFiles.delete":
    "Deleting removes the application, agent and local core log files, the skill activation log and the extension activity log.",
  "settings.securityControl.records.usageRecords.title": "Usage records",
  "settings.securityControl.records.usageRecords.description":
    "Records token counts and duration of each model request, turn and tool call; the basis of the Usage page and task token totals.",
  "settings.securityControl.records.usageRecords.off":
    "When off, nothing is recorded, and the Usage page shows no data.",
  "settings.securityControl.records.usageRecords.delete":
    "Deleting removes the recorded usage of models, turns and tools. Conversations are kept.",
  "settings.securityControl.records.modelIo.title": "Model input and output record",
  "settings.securityControl.records.modelIo.description":
    "Saves model requests and responses for the trajectory view; old records expire, and secrets are masked while secret redaction is on.",
  "settings.securityControl.records.modelIo.off":
    "When off, model requests and responses are not saved.",
  "settings.securityControl.records.modelIo.delete":
    "Deleting removes the saved model requests and responses.",
  "settings.securityControl.records.debugSnapshots.title": "Session debug snapshots",
  "settings.securityControl.records.debugSnapshots.description":
    "Keeps network status, timing and cache figures of recent model requests in memory for developer tools; never written to disk.",
  "settings.securityControl.records.debugSnapshots.off":
    "When off, nothing is kept, and the snapshots held so far are discarded.",
  "settings.securityControl.records.confirm.title": "Turn off this record?",
  "settings.securityControl.records.confirm.description":
    "Recording stops. Existing records can be kept or deleted.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "Recording stops. Existing records are kept and can be deleted in the desktop application.",
  "settings.securityControl.records.confirm.cancel": "Cancel",
  "settings.securityControl.records.confirm.keep": "Turn off and keep",
  "settings.securityControl.records.confirm.turnOff": "Turn off",
  "settings.securityControl.records.confirm.delete": "Turn off and delete",
  "settings.securityControl.records.deleted": "The recorded data was deleted.",
  "settings.securityControl.records.deleteFailed":
    "The switch is off, but the recorded data could not be deleted.",
  "settings.securityControl.records.usageOff.title": "Usage records are off",
  "settings.securityControl.records.usageOff.description":
    "Usage is shown only while usage records are on; turning them on records usage from that point.",
  "settings.securityControl.records.debugOff":
    "Session debug snapshots are off. Turn them on in Settings > Security and control to see request details here.",
};
