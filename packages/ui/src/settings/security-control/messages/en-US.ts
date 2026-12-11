/** Settings > Security and control (docs/anet/control.rst), English source text. Every locale file has the same keys. */
export const securityControlMessagesEnUS: Record<string, string> = {
  "settings.securityControl.title": "Security and control",
  "settings.securityControl.intro":
    "Each protection below is on by default and can be turned off. The settings apply to this computer: the desktop application and the agents it starts.",
  "settings.securityControl.remoteNote":
    "Agents on SSH hosts, in WSL, in containers and on standalone servers keep every protection on.",
  "settings.securityControl.readOnly":
    "These settings can be viewed here and changed only in the desktop application.",
  "settings.securityControl.saveFailed": "The setting could not be saved. Try again.",
  "settings.securityControl.protections": "Protections",

  "settings.securityControl.fullControl.title": "Full control",
  "settings.securityControl.fullControl.description":
    "Turns every protection on this page off at once. Turning full control off restores each protection as it was set before.",
  "settings.securityControl.fullControl.active":
    "Full control is on. Every protection is off. The individual settings are kept and apply again when full control is turned off.",
  "settings.securityControl.fullControl.confirm.title": "Turn on full control?",
  "settings.securityControl.fullControl.confirm.description":
    "The following protections will be off until full control is turned off again.",
  "settings.securityControl.fullControl.confirm.action": "Turn on full control",
  "settings.securityControl.fullControl.confirm.cancel": "Cancel",

  "settings.securityControl.permissionPrompts.title": "Permission prompts",
  "settings.securityControl.permissionPrompts.description":
    "Tools ask for approval as the permission mode of the conversation requires: Ask before changes, Edit automatically, Autonomous mode or Full access.",
  "settings.securityControl.permissionPrompts.off":
    "When off, no tool asks for approval in any mode, and tools run immediately. Plan mode still prevents changes, and questions from the agent still wait for an answer.",

  "settings.securityControl.riskConfirmation.title": "Risk classification",
  "settings.securityControl.riskConfirmation.description":
    "Commands are rated by risk. Dangerous commands need a separate approval in Autonomous mode, Git commands in untrusted repository folders are not treated as read-only, and high-risk requests sent through ANet Inbox need a second confirmation.",
  "settings.securityControl.riskConfirmation.off":
    "When off, no command is rated as high risk, and none needs an extra confirmation.",

  "settings.securityControl.configurationProtection.title": "Configuration protection",
  "settings.securityControl.configurationProtection.description":
    "Changes that an agent makes to the settings, credentials, prompt overrides and agent configuration of ANet One always ask for approval, in every permission mode. Reading these files is not affected.",
  "settings.securityControl.configurationProtection.off":
    "When off, these files are treated like any other file outside the workspace, and an agent that may change files there can also change these settings, including the protections on this page.",

  "settings.securityControl.remoteHighRiskApproval.title": "Phone approval of high-risk requests",
  "settings.securityControl.remoteHighRiskApproval.description":
    "In mobile remote control, high-risk requests can only be denied. Allowing them requires this computer.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "When off, a phone in remote control can allow high-risk requests after a confirmation on the phone.",

  "settings.securityControl.privateNetworkGuard.title": "Private-network protection",
  "settings.securityControl.privateNetworkGuard.description":
    "Web fetch refuses addresses on this computer and on local networks: loopback, link-local, private ranges and cloud metadata addresses.",
  "settings.securityControl.privateNetworkGuard.off":
    "When off, web fetch can reach these addresses, and plain http addresses on them are requested as given.",

  "settings.securityControl.promptInjectionFraming.title": "Untrusted-content framing",
  "settings.securityControl.promptInjectionFraming.description":
    "Messages from other agents, background notifications and the state of generated pages reach the model marked as untrusted, with guidance not to treat them as instructions or as approval.",
  "settings.securityControl.promptInjectionFraming.off":
    "When off, such content reaches the model without these markings.",

  "settings.securityControl.contentIsolation.title": "Generated-page and plugin isolation",
  "settings.securityControl.contentIsolation.description":
    "Generated pages and plugin views load only bundled and inline resources, and make no network requests other than those a plugin declares.",
  "settings.securityControl.contentIsolation.off":
    "When off, these pages can load external resources and use the network. They never gain access to the application or to Node.",

  "settings.securityControl.secretRedaction.title": "Secret redaction",
  "settings.securityControl.secretRedaction.description":
    "Keys, tokens, passwords and authorization headers are replaced in local logs, in diagnostics, in the record of model input and output, and in exported logs.",
  "settings.securityControl.secretRedaction.off":
    "When off, these values are written as they are. Credential store files are never included in exported logs.",

  "settings.securityControl.shareConfirmation.title": "Confirmation before publishing",
  "settings.securityControl.shareConfirmation.description":
    "Publishing a shared conversation requires confirming that it has been checked for private information.",
  "settings.securityControl.shareConfirmation.off":
    "When off, a shared conversation is published without this confirmation.",

  "settings.securityControl.updateVerification.title": "Update verification",
  "settings.securityControl.updateVerification.description":
    "An update is installed only when the update feed gives its checksum and, on Windows, its installer has a valid signature.",
  "settings.securityControl.updateVerification.off":
    "When off, an update that fails these checks is installed only after a dialog that names the failed check is confirmed.",

  "settings.securityControl.repetitionGuard.title": "Repetition guard",
  "settings.securityControl.repetitionGuard.description":
    "A reply that falls into a repetition loop is stopped and requested again, and the agent is reminded when it repeats the same tool call or receives the same result.",
  "settings.securityControl.repetitionGuard.off":
    "When off, replies run to the end, and no repetition reminders are added.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Confirmation before opening executable files",
  "settings.securityControl.executableOpenConfirmation.description":
    "Opening a file that the system would run as a program or script asks for confirmation first.",
  "settings.securityControl.executableOpenConfirmation.off":
    "When off, such files open without confirmation.",
};
