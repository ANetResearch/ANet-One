/**
 * English copy (source language) of the ANet page's sessions of contract 1.2: session rows, the
 * session view, the compact transcript, continuing a session and "Allow for this session"
 * (specs/anet-inbox-link.md, "Sessions"). The keys of every locale file must match these.
 */
export const anetLinkSessionsMessagesEnUS: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "Allow for this session",
  "anetLink.answer.form.sessionScopeHint":
    "ANet Inbox then allows this tool for the rest of the session without asking again; for a shell command, only the same command.",
  "anetLink.sessions.status.working": "Working",
  "anetLink.sessions.status.waiting": "Waiting for you",
  "anetLink.sessions.status.idle": "Idle",
  "anetLink.sessions.status.ended": "Ended",
  "anetLink.sessions.status.unreachable": "{computer} not reachable since {time}",
  "anetLink.sessions.status.unreachableNever": "{computer} not reachable",
  "anetLink.sessions.thisComputer": "This computer",
  "anetLink.sessions.currentTool": "Tool now running",
  "anetLink.sessions.lastReply": "Last reply",
  "anetLink.sessions.loading": "Loading the session",
  "anetLink.sessions.missing": "ANet Inbox no longer holds this session.",
  "anetLink.sessions.offline": "ANet Inbox is not available. The session cannot be read.",
  "anetLink.sessions.unreachable":
    "{computer} cannot be reached at present. The session cannot be read.",
  "anetLink.sessions.unsupported": "ANet Inbox on {computer} does not provide session details.",
  "anetLink.sessions.asOf": "As of {time}",
  "anetLink.sessions.turnCount": "Turns: {count}",
  "anetLink.sessions.turn": "Turn {n}",
  "anetLink.sessions.turn.system": "Started by the agent environment",
  "anetLink.sessions.turn.prompt": "Prompt",
  "anetLink.sessions.turn.details": "Details",
  "anetLink.sessions.turns.empty": "No turns are recorded for this session.",
  "anetLink.sessions.turns.older": "Show earlier turns",
  "anetLink.sessions.ask.forSession": "for this session",
  "anetLink.sessions.transcript.loading": "Loading the conversation",
  "anetLink.sessions.transcript.empty": "The conversation has no entries yet.",
  "anetLink.sessions.transcript.older": "Show earlier entries",
  "anetLink.sessions.transcript.off":
    "The compact transcript is off in ANet Inbox on {computer}. To turn it on, run {command} on that computer.",
  "anetLink.sessions.transcript.offHint":
    "The compact transcript shows the prompts, replies and tool calls of a session. ANet Inbox reads it from the agent's own transcript file on request, masks secrets and keeps no copy.",
  "anetLink.sessions.transcript.gone":
    "The transcript file of this session no longer exists on {computer}.",
  "anetLink.sessions.transcript.missing": "ANet Inbox on {computer} no longer holds this session.",
  "anetLink.sessions.transcript.unsupported":
    "ANet Inbox on {computer} does not provide transcripts.",
  "anetLink.sessions.transcript.cut": "Shortened",
  "anetLink.sessions.transcript.subagent": "Subagent work ({count} entries)",
  "anetLink.sessions.transcript.tool.running": "Running",
  "anetLink.sessions.transcript.tool.done": "Done",
  "anetLink.sessions.transcript.tool.error": "Failed",
  "anetLink.sessions.transcript.tool.denied": "Declined",
  "anetLink.sessions.transcript.entry.loading": "Loading the details",
  "anetLink.sessions.transcript.entry.failed": "The details could not be read.",
  "anetLink.sessions.transcript.entry.input": "Input",
  "anetLink.sessions.transcript.entry.inputCut": "The input is shortened.",
  "anetLink.sessions.transcript.entry.diff": "Changes",
  "anetLink.sessions.transcript.entry.output": "Output",
  "anetLink.sessions.transcript.entry.outputHidden": "Output not shared",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "ANet Inbox shares tool output only when its switch transcripts_tool_output is on.",
  "anetLink.sessions.message.label": "Message to the session",
  "anetLink.sessions.message.placeholderIdle": "Write a message to the session",
  "anetLink.sessions.message.placeholderResume": "Write the next prompt",
  "anetLink.sessions.message.idleNote": "The session is not running a turn.",
  "anetLink.sessions.message.idleHint":
    "ANet Inbox delivers the message when the session runs its next turn on {computer}. Continuing the session from this computer requires the resume switch of ANet Inbox on {computer}.",
  "anetLink.sessions.resume.action": "Continue on {computer}",
  "anetLink.sessions.resume.note": "The prompt starts the next turn of this session.",
  "anetLink.sessions.resume.hint":
    "ANet Inbox on {computer} continues the session in the background with this prompt. Requests of that run are routed to the owner's devices.",
  "anetLink.sessions.resume.resumed": "The session continues on {computer}.",
  "anetLink.sessions.resume.input": "The text was delivered to the running turn.",
  "anetLink.sessions.resume.sent":
    "The prompt has been queued for {computer}. The session continues there once ANet Inbox accepts it.",
  "anetLink.sessions.resume.off":
    "ANet Inbox on {computer} does not continue sessions on request. The resume switch of its routing policy enables this.",
  "anetLink.sessions.resume.busy":
    "The session is in use in a terminal on {computer}. Continue it there.",
  "anetLink.sessions.resume.unknown": "ANet Inbox on {computer} no longer holds this session.",
  "anetLink.sessions.resume.refused": "ANet Inbox did not accept the prompt ({reason}).",
  "anetLink.tasks.nav": "Tasks",
  "anetLink.tasksPage.description":
    "Sessions, tasks and requests of the agents on this computer and on the owner's other computers, as reported by ANet Inbox. Selecting an entry shows its conversation; its open requests can be answered there.",
  "anetLink.tasksPage.linkDescription":
    "Sessions, tasks and requests of every agent are listed under Tasks in the navigation, together with the conversation of the selected session.",
  "anetLink.tasksPage.open": "Open Tasks",
  "anetLink.tasksPage.waitingBadge": "Requests waiting: {count}",
  "anetLink.tasksPage.offline": "ANet Inbox is not available. Stored conversation logs are shown.",
  "anetLink.tasksPage.listLabel": "Sessions and tasks",
  "anetLink.tasksPage.group.waiting": "Waiting for you",
  "anetLink.tasksPage.group.working": "Working",
  "anetLink.tasksPage.group.recent": "Recent",
  "anetLink.tasksPage.back": "All tasks",
  "anetLink.tasksPage.backToSession": "Back to the session",
  "anetLink.tasksPage.noSelection": "No session, task or request is selected.",
  "anetLink.tasksPage.askClosed": "This request has been answered or is no longer open.",
  "anetLink.logStore.title": "Conversation log storage",
  "anetLink.logStore.hint":
    "ANet One keeps a local copy of the conversation logs of this computer and of the owner's other computers: sessions, turns, compact transcripts and the tool details already viewed. Sessions therefore open at once and remain readable while a computer cannot be reached. The copy is synchronised in the background, is kept in ANet One's data directory and never leaves this computer. The transcript switch of each ANet Inbox still applies: the logs of a computer that does not share transcripts are neither stored nor kept. When the limit is reached, the sessions updated longest ago are removed first. Off stops storage and synchronisation and deletes the stored logs.",
  "anetLink.logStore.file": "File: {path}",
  "anetLink.logStore.limit": "Storage limit",
  "anetLink.logStore.limitOff": "Off",
  "anetLink.logStore.off": "Storage and background synchronisation are off.",
  "anetLink.logStore.unavailable":
    "The conversation log store is not available on this connection.",
  "anetLink.logStore.failed": "The conversation log store could not be opened.",
  "anetLink.logStore.usage": "Stored: {used} of {limit} · Sessions: {sessions}",
  "anetLink.logStore.clear": "Clear stored logs",
  "anetLink.logStore.clearTitle": "Clear stored conversation logs",
  "anetLink.logStore.clearDescription":
    "All conversation logs stored on this computer are deleted. While storage remains on, they are synchronised again from ANet Inbox.",
  "anetLink.logStore.clearConfirm": "Clear",
  "anetLink.logStore.cancel": "Cancel",
  "anetLink.logStore.cleared": "The stored conversation logs have been cleared.",
  "anetLink.logStore.clearRefused":
    "Stored logs can be cleared only on the computer that holds them.",
  "anetLink.logStore.clearFailed": "The stored logs could not be cleared.",
  "anetLink.logStore.readOnly":
    "The storage limit can be changed, and stored logs cleared, only on the computer that holds them.",
  "anetLink.approvals.invisibleCharacters":
    "The command contains invisible or direction-changing characters, shown as framed codes. Review it before answering.",
};
