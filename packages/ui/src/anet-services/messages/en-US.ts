/** ANet 页「服务」与「模型」分区的英文文案（源语言）。各语言文件的键必须与此一致。 */
export const anetServicesMessagesEnUS: Record<string, string> = {
  "anetLink.section.overview": "Overview",
  "anetServices.section.services": "Services",
  "anetServices.section.models": "Models",
  "anetServices.checking": "Connecting to ANet Local",
  "anetServices.loading": "Loading",
  "anetServices.change.failed": "The change could not be sent to ANet Local. Try again.",

  "anetServices.offline.notInstalled.title": "ANet Local is not available",
  "anetServices.offline.notInstalled.description":
    "ANet Local was not found on this computer, or its local interface is turned off. ANet Local provides the services and local models shown here; from version 0.2.0 its local interface is on by default.",
  "anetServices.offline.unsupported.title": "ANet Local is not available on this system",
  "anetServices.offline.unsupported.description":
    "ANet Local runs on macOS. Services and local models are managed on a Mac that runs ANet Local.",
  "anetServices.offline.unavailable.title": "ANet Local does not answer",
  "anetServices.offline.unavailable.description":
    "The local interface of ANet Local exists but did not answer. ANet Local may have quit or may still be starting.",
  "anetServices.offline.reason": "Reason: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "connection failed",
  "anetServices.offline.failure.timeout": "no reply in time",
  "anetServices.offline.failure.bad-response": "unexpected reply",
  "anetServices.offline.failure.core-error": "ANet Local reported an error",
  "anetServices.offline.recheck": "Check again",

  "anetServices.older.notice":
    "The installed ANet Local ({version}) predates local core interface 1.0. Named users, limits, usage by caller and node setup become available after ANet Local is updated.",
  "anetServices.older.unknownVersion": "version unknown",
  "anetServices.readOnly": "ANet Local settings can be changed only on the computer itself.",
  "anetServices.older.action":
    "The installed ANet Local does not support this change. It becomes available after ANet Local is updated.",

  "anetServices.confirm.cancel": "Cancel",
  "anetServices.confirm.public.title": "Offer {service} to everyone",
  "anetServices.confirm.public.consequence":
    "Any ANet user will be able to call this service on this computer, within the limits for other ANet users.",
  "anetServices.confirm.public.action": "Offer to everyone",
  "anetServices.confirm.revoke.title": "Revoke access for {name}",
  "anetServices.confirm.revoke.consequence":
    "{name} will no longer be able to call {service} on this computer.",
  "anetServices.confirm.revoke.action": "Revoke",
  "anetServices.confirm.select.title": "Switch to {model}",
  "anetServices.confirm.select.consequence":
    "The running local model stops; calls that use it wait until the new model has started.",
  "anetServices.confirm.select.action": "Switch model",

  "anetServices.inference.title": "Local inference",
  "anetServices.inference.description":
    "The large language model that ANet Local runs on this computer. Model choice and downloads are under Models.",
  "anetServices.inference.state.absent": "Not installed",
  "anetServices.inference.state.installing": "Installing",
  "anetServices.inference.state.installed": "Stopped",
  "anetServices.inference.state.starting": "Starting",
  "anetServices.inference.state.running": "Running",
  "anetServices.inference.state.failed": "Failed",
  "anetServices.inference.phase.environment": "Creating the runtime environment",
  "anetServices.inference.phase.runtime": "Installing the MLX runtime",
  "anetServices.inference.phase.download": "Downloading the model",
  "anetServices.inference.phase.loading": "Loading the model",
  "anetServices.inference.model": "Model: {model} ({size})",
  "anetServices.inference.noModel": "No model selected",
  "anetServices.inference.start": "Start",
  "anetServices.inference.stop": "Stop",
  "anetServices.inference.install": "Install",
  "anetServices.inference.failure": "Reason reported by ANet Local: {detail}",
  "anetServices.inference.startAtLogin": "Start at login",
  "anetServices.inference.startAtLogin.description":
    "Loads the selected model when ANet Local starts. Turning this on also sets ANet Local to open at login.",
  "anetServices.inference.startAtLogin.headless":
    "Loads the selected model when ANet Local starts.",
  "anetServices.inference.chatUsesLocal": "Use the local model for the chat service",
  "anetServices.inference.chatUsesLocal.description":
    "Sets the engine of the chat service. Turning this off selects the first other engine that is ready.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "The chat service of this ANet Local does not offer the local model.",

  "anetServices.node.title": "Offer on ANet",
  "anetServices.node.description":
    "The anet node of this computer. Services shared with named users or with everyone are offered through it.",
  "anetServices.node.state": "Node",
  "anetServices.node.state.online": "Running, registered",
  "anetServices.node.state.connecting": "Running, connecting to the hub",
  "anetServices.node.state.running": "Running, not registered",
  "anetServices.node.state.stopped": "Not running",
  "anetServices.node.aid": "Node AID",
  "anetServices.node.noAid": "No identity yet",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "Registered",
  "anetServices.node.hub.connecting": "Connecting",
  "anetServices.node.hub.unregistered": "Not registered",
  "anetServices.node.hub.none": "No hub configured",
  "anetServices.node.offered": "Offered capabilities",
  "anetServices.node.setup": "Set up and go online",
  "anetServices.node.setupRunning": "Setting up",
  "anetServices.node.setupAgain": "Run setup again",
  "anetServices.node.setupComplete": "All steps are complete. The node is online on ANet.",
  "anetServices.node.setupIncomplete":
    "Some steps are not complete. Each step below states what it needs.",
  "anetServices.node.copyCommand": "Copy command",
  "anetServices.node.commandCopied": "Command copied",
  "anetServices.node.setupOlder":
    "Setting up the node from ANet One requires a newer ANet Local. The node can be set up in ANet Local.",
  "anetServices.node.outcome.ok": "already in place",
  "anetServices.node.outcome.done": "done",
  "anetServices.node.outcome.needs_action": "action needed",
  "anetServices.node.outcome.failed": "failed",
  "anetServices.node.outcome.skipped": "skipped",
  "anetServices.node.step.installed": "anet installed",
  "anetServices.node.step.identity": "Identity",
  "anetServices.node.step.hub": "Hub registration",
  "anetServices.node.step.running": "Node running",
  "anetServices.node.step.capabilities": "Capabilities declared",
  "anetServices.node.reason.anet_not_installed":
    "The anet command is not installed on this computer.",
  "anetServices.node.reason.hub_required":
    "This node has not joined a hub. Enter a name for the node and the hub address below.",
  "anetServices.node.reason.name_required": "Enter a name for this node below to join the hub.",
  "anetServices.node.reason.bad_hub": "The hub address must be an https address.",
  "anetServices.node.reason.bad_name": "The node name must have 1 to 64 characters.",
  "anetServices.node.reason.hub_pending":
    "The node has joined the hub and waits to be admitted. Joining finishes on its own.",
  "anetServices.node.reason.hub_admission_pending":
    "The hub admits nodes by AID. Send the line below to the hub's operator; joining then finishes on its own.",
  "anetServices.node.reason.node_not_running": "The anet node could not be started.",
  "anetServices.node.hubForm.description":
    "Joining a hub makes this node reachable on ANet. Enter a name for this node and the hub address.",
  "anetServices.node.hubForm.name": "Node name",
  "anetServices.node.hubForm.hub": "Hub address",
  "anetServices.node.hubForm.hint":
    "The name has 1 to 64 characters; the hub address is an https address.",
  "anetServices.node.hubForm.nameInvalid":
    "The node name must have 1 to 64 characters and no control characters.",
  "anetServices.node.hubForm.hubInvalid": "The hub address must be an https address.",
  "anetServices.node.hubForm.submit": "Join the hub and continue",

  "anetServices.list.title": "Services",
  "anetServices.list.description":
    "Each service runs in ANet Local. Changes are sent to ANet Local, and the values shown are read back from it.",
  "anetServices.list.empty": "ANet Local reports no services.",
  "anetServices.service.off": "Off",
  "anetServices.service.ready": "Ready",
  "anetServices.service.notReady": "Not ready",
  "anetServices.service.enable": "Offer {service}",
  "anetServices.service.expand": "Show the settings of {service}",
  "anetServices.service.collapse": "Hide the settings of {service}",
  "anetServices.service.note": "ANet Local reports: {note}",
  "anetServices.service.engine": "Engine",
  "anetServices.service.engineNotReady": "{engine} (not ready)",
  "anetServices.service.scope": "Sharing",
  "anetServices.service.voice.title": "Voice conversation",
  "anetServices.service.voice.summary":
    "One spoken turn: recognition, intent, answer and sentence-by-sentence speech.",
  "anetServices.service.chat.title": "Chat model",
  "anetServices.service.chat.summary":
    "Answers questions and holds conversations with the configured large language model.",
  "anetServices.service.summarize.title": "Summaries and to-dos",
  "anetServices.service.summarize.summary":
    "Turns transcripts or long text into a title, a summary and to-dos.",
  "anetServices.service.vision.title": "Image understanding",
  "anetServices.service.vision.summary":
    "A multimodal model describes images and answers questions about them.",
  "anetServices.service.asr.title": "Speech recognition",
  "anetServices.service.asr.summary":
    "Converts audio to text. Recognition on this computer does not use the network.",
  "anetServices.service.tts.title": "Speech synthesis",
  "anetServices.service.tts.summary":
    "Converts text to 16 kHz speech. Synthesis on this computer does not use the network.",
  "anetServices.service.intent.title": "Intent recognition",
  "anetServices.service.intent.summary":
    "Classifies a sentence as a note, reminder, recall, chat, task, reply or command.",
  "anetServices.service.embed.title": "Text embeddings",
  "anetServices.service.embed.summary":
    "Sentence vectors computed on this computer, for search and clustering.",
  "anetServices.service.memory.title": "Personal memory",
  "anetServices.service.memory.summary":
    "Stores notes and events and retrieves them by question. The data stays on this computer.",
  "anetServices.service.recordings.title": "Recording storage",
  "anetServices.service.recordings.summary":
    "Stores card recordings and attachments by content address. The data stays on this computer.",
  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "Local model (MLX)",
  "anetServices.engine.openai": "OpenAI-compatible interface",
  "anetServices.engine.apple": "On this computer (Apple)",
  "anetServices.engine.local": "Local model",
  "anetServices.engine.network": "ANet network",
  "anetServices.engine.pipeline": "Local pipeline",
  "anetServices.scope.mine": "My cards only",
  "anetServices.scope.mine.description":
    "Only the owner's paired ANet Cards may call this service.",
  "anetServices.scope.people": "Named users",
  "anetServices.scope.people.description":
    "The owner's cards and the ANet users listed under Named users.",
  "anetServices.scope.public": "Everyone",
  "anetServices.scope.public.description": "Any ANet user, within the limits for other ANet users.",
  "anetServices.scope.personalData":
    "This service holds personal data. ANet Local does not offer it to everyone.",

  "anetServices.grants.title": "Named users",
  "anetServices.grants.older": "Managing named users requires a newer ANet Local.",
  "anetServices.grants.scopeHint":
    "Named users can call this service only while sharing is set to Named users.",
  "anetServices.grants.empty": "No named users.",
  "anetServices.grants.status.active": "Active",
  "anetServices.grants.status.disabled": "Disabled",
  "anetServices.grants.status.expired": "Expired on {date}",
  "anetServices.grants.status.active.short": "grant active",
  "anetServices.grants.status.disabled.short": "grant disabled",
  "anetServices.grants.status.expired.short": "grant expired",
  "anetServices.grants.noExpiry": "{state}, no expiry",
  "anetServices.grants.expires": "{state}, expires on {date}",
  "anetServices.grants.ownLimits": "own limits",
  "anetServices.grants.enable": "Allow {name}",
  "anetServices.grants.limits": "Limits",
  "anetServices.grants.revoke": "Revoke",
  "anetServices.grants.ownLimits.on": "This user has its own limits.",
  "anetServices.grants.ownLimits.off":
    "This user follows the limits for other ANet users. Saving sets its own limits.",
  "anetServices.grants.ownLimits.save": "Save own limits",
  "anetServices.grants.ownLimits.clear": "Use the limits for other ANet users",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "Label",
  "anetServices.grants.expiry": "Expiry",
  "anetServices.grants.expiry.never": "No expiry",
  "anetServices.grants.expiry.day": "1 day",
  "anetServices.grants.expiry.days": "{days} days",
  "anetServices.grants.add": "Add",
  "anetServices.grants.invalidAid": "An AID starts with bafy and has 41 to 128 letters and digits.",
  "anetServices.grants.duplicate": "This user is already listed.",
  "anetServices.grants.labelTooLong": "The label is longer than 60 characters.",

  "anetServices.limits.title": "Limits",
  "anetServices.limits.older": "Limits require a newer ANet Local.",
  "anetServices.limits.class.card": "My cards",
  "anetServices.limits.class.peer": "Other ANet users",
  "anetServices.limits.perCallerPerMinute": "Per caller, last 60 seconds",
  "anetServices.limits.perCallerPerDay": "Per caller, last 24 hours",
  "anetServices.limits.totalPerMinute": "All callers together, last 60 seconds",
  "anetServices.limits.concurrent": "Concurrent calls, all callers together",
  "anetServices.limits.hint":
    "0 means no limit. Each window is rolling: it counts the calls of the last 60 seconds or the last 24 hours.",
  "anetServices.limits.invalid": "Each limit is a whole number from 0 to 1,000,000.",
  "anetServices.limits.save": "Save",
  "anetServices.limits.reset": "Restore defaults",

  "anetServices.usage.title": "Last 24 hours",
  "anetServices.usage.older": "Usage by caller requires a newer ANet Local.",
  "anetServices.usage.calls24h": "Calls: {count}",
  "anetServices.usage.empty": "No calls in the last 24 hours.",
  "anetServices.usage.totals":
    "Calls: {calls} · Failed: {failures} · Refused: {refused} · Limited: {limited}",
  "anetServices.usage.caller": "Caller",
  "anetServices.usage.calls": "Calls",
  "anetServices.usage.failures": "Failed",
  "anetServices.usage.refused": "Refused",
  "anetServices.usage.limited": "Limited",
  "anetServices.usage.avgMs": "Average ms",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "ANet user",
  "anetServices.usage.kind.local": "This computer",

  "anetServices.try.title": "Try on this computer",
  "anetServices.try.input": "Text to send",
  "anetServices.try.placeholder": "Enter text",
  "anetServices.try.run": "Run",
  "anetServices.try.hint": "Runs once as this computer. The result is not saved.",
  "anetServices.try.tooLong": "The text is longer than {max} characters.",
  "anetServices.try.duration": "{ms} ms",
  "anetServices.try.intent": "Intent: {mode} (confidence {confidence})",
  "anetServices.try.embedding": "Vectors: {count}, dimension {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "ANet Local does not offer services with personal data to everyone.",
  "anetServices.refusal.bad_scope": "ANet Local did not accept this sharing setting.",
  "anetServices.refusal.bad_engine": "This engine is not available for the service.",
  "anetServices.refusal.bad_limits":
    "ANet Local did not accept these limits. Each limit is a whole number from 0 to 1,000,000.",
  "anetServices.refusal.bad_model": "ANet Local does not know this model.",
  "anetServices.refusal.not_installed": "The local model is not installed.",
  "anetServices.refusal.no_such_grant":
    "This user is no longer listed. The list has been read again.",
  "anetServices.refusal.bad_grants": "ANet Local did not accept the list of named users.",
  "anetServices.refusal.duplicate_grant": "This user is already listed.",
  "anetServices.refusal.too_many_grants": "A service can have at most 500 named users.",
  "anetServices.refusal.aid_required": "An AID is required.",
  "anetServices.refusal.bad_aid":
    "ANet Local did not accept this AID. An AID starts with bafy and has 41 to 128 letters and digits.",
  "anetServices.refusal.bad_label":
    "ANet Local did not accept this label. A label has at most 60 characters.",
  "anetServices.refusal.bad_expires_at": "ANet Local did not accept this expiry date.",
  "anetServices.refusal.bad_enabled": "ANet Local did not accept this change of the user's status.",
  "anetServices.refusal.no_such_service": "ANet Local no longer offers this service.",
  "anetServices.refusal.provider_not_configured":
    "The model provider of this engine is not configured in ANet Local.",
  "anetServices.refusal.engine_unavailable": "The engine is not available at the moment.",
  "anetServices.refusal.engine_failed": "The engine reported an error.",
  "anetServices.refusal.no_such_action":
    "ANet Local does not support this action in its current mode.",
  "anetServices.refusal.node_not_running": "The anet node is not running.",
  "anetServices.refusal.not_allowed":
    "The sharing setting of this service does not allow the call.",
  "anetServices.refusal.grant_expired": "The grant for this caller has expired.",
  "anetServices.refusal.rate_limited":
    "The limit for this service has been reached. The service can be called again in {seconds} s.",
  "anetServices.refusal.rate_limited.later":
    "The limit for this service has been reached. The service can be called again later.",
  "anetServices.refusal.unexpected_result": "ANet Local returned a result in an unexpected form.",
  "anetServices.refusal.other": "ANet Local did not accept the change ({code}).",

  "anetServices.models.title": "Local model",
  "anetServices.models.description":
    "Models that ANet Local can run on this computer. Downloads and selection are carried out by ANet Local.",
  "anetServices.models.source": "Download source",
  "anetServices.models.sourceUnknown": "Not set",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Hugging Face mirror",
  "anetServices.models.verify":
    "Each downloaded file is checked against the SHA-256 checksum published by the source, where the source provides one. ModelScope provides checksums.",
  "anetServices.models.empty": "ANet Local lists no models.",
  "anetServices.models.selected": "Selected",
  "anetServices.models.meta": "Download {size} · about {memory} GB of memory",
  "anetServices.models.state.installed": "Installed",
  "anetServices.models.state.notInstalled": "Not installed",
  "anetServices.models.state.downloading": "Downloading",
  "anetServices.models.download": "Download",
  "anetServices.models.select": "Select",

  "anetServices.providers.title": "Model providers of ANet Local",
  "anetServices.providers.description":
    "ANet One shows only whether a provider is configured. ANet One does not read, show or send provider keys; they are managed in ANet Local.",
  "anetServices.providers.empty": "ANet Local reports no providers.",
  "anetServices.providers.configured": "Configured",
  "anetServices.providers.notConfigured": "Not configured",
  "anetServices.providers.open": "Open Models in ANet Local",
  "anetServices.providers.openUnavailable":
    "ANet Local could not open its window. It may be running without a window.",
};
