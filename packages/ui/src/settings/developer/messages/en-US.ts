/** Developer mode and Settings > Developer > Prompts (docs/anet/developer-mode.rst), English source text. Every locale file has the same keys. */
export const developerMessagesEnUS: Record<string, string> = {
  "settings.sidebar.group.developer": "Developer",
  "settings.developer.indicator": "Developer mode",

  "settings.developer.mode.heading": "Developer mode",
  "settings.developer.mode.title": "Developer mode",
  "settings.developer.mode.description":
    "Shows Settings > Developer > Prompts, where every prompt that ANet One sends to a model can be viewed and changed. A saved change applies from the next request.",
  "settings.developer.mode.off":
    "When off, the Prompts page is hidden. Saved prompt overrides stay in effect until their defaults are restored.",
  "settings.developer.mode.openPrompts": "Open Prompts",
  "settings.developer.mode.saveFailed": "Developer mode could not be changed. Try again.",

  "settings.developer.enable.title": "Turn on developer mode?",
  "settings.developer.enable.intro":
    "Developer mode allows the prompts that direct the agents to be changed. Consider the following effects before continuing.",
  "settings.developer.enable.risk.safeguards":
    "Edited prompts change what the agents do and can remove their safeguards, including the permission language and the framing of untrusted content.",
  "settings.developer.enable.risk.files":
    "Prompt overrides are stored as plain-text files in the profile of this user account. Any program running as this user can change them, and the agents follow them.",
  "settings.developer.enable.risk.providers":
    "Prompts are sent to the configured model providers with every request.",
  "settings.developer.enable.risk.audience":
    "Developer mode is intended for people who understand these effects.",
  "settings.developer.enable.confirm": "I understand these effects.",
  "settings.developer.enable.action": "Turn on developer mode",
  "settings.developer.enable.cancel": "Cancel",

  "settings.developer.disable.title": "Turn off developer mode?",
  "settings.developer.disable.description":
    "The Prompts page will be hidden. Saved prompt overrides stay in effect unless all defaults are restored.",
  "settings.developer.disable.count":
    "{count, plural, one {# prompt override is saved.} other {# prompt overrides are saved.}}",
  "settings.developer.disable.restoreAll": "Restore all defaults",
  "settings.developer.disable.restoreAllHint":
    "Deletes every saved prompt override. The agents use the default prompts from the next request.",
  "settings.developer.disable.action": "Turn off developer mode",
  "settings.developer.disable.cancel": "Cancel",
  "settings.developer.disable.restoreFailed":
    "Developer mode was turned off, but the defaults could not be restored. The overrides remain saved.",

  "settings.developer.prompts.title": "Prompts",
  "settings.developer.prompts.intro":
    "Every prompt that ANet One sends to a model or writes into a model context is listed here. A saved change is stored as an override file and applies from the next request. Sessions rebuild their stored system prompt when the set of overrides changes.",
  "settings.developer.prompts.directory": "Override files are stored in {path}.",
  "settings.developer.prompts.search": "Search prompts",
  "settings.developer.prompts.empty": "No prompt matches the search.",
  "settings.developer.prompts.loading": "Loading prompts.",
  "settings.developer.prompts.loadFailed": "The prompts could not be read.",
  "settings.developer.prompts.retry": "Retry",
  "settings.developer.prompts.select": "Select a prompt to view it.",
  "settings.developer.prompts.summary":
    "{count, plural, one {# prompt} other {# prompts}}, {overrides, plural, one {# override} other {# overrides}}",

  "settings.developer.prompts.component.system": "System prompt",
  "settings.developer.prompts.component.context": "Context announcements",
  "settings.developer.prompts.component.reminders": "Reminders and notices",
  "settings.developer.prompts.component.subagents": "Subagents",
  "settings.developer.prompts.component.workflows": "Workflows",
  "settings.developer.prompts.component.tools": "Tool descriptions",
  "settings.developer.prompts.component.compaction": "Compaction and summaries",
  "settings.developer.prompts.component.memory": "Memory",
  "settings.developer.prompts.component.utility": "Titles and generated text",
  "settings.developer.prompts.component.desktop": "Desktop and services",
  "settings.developer.prompts.component.skills": "Bundled skills",

  "settings.developer.prompts.state.default": "Default",
  "settings.developer.prompts.state.overridden": "Overridden",
  "settings.developer.prompts.state.earlier": "Based on an earlier default",
  "settings.developer.prompts.state.unknownBase": "Overridden, base not recorded",
  "settings.developer.prompts.state.notApplied": "Not applied",
  "settings.developer.prompts.state.unsaved": "Unsaved changes",
  "settings.developer.prompts.state.readOnly": "Read-only",

  "settings.developer.prompts.id": "Id",
  "settings.developer.prompts.usedIn": "Used in",
  "settings.developer.prompts.placeholders": "Placeholders",
  "settings.developer.prompts.placeholdersNone": "This prompt has no placeholders.",
  "settings.developer.prompts.placeholdersHint":
    "A placeholder is written as {example} and replaced with its value when the prompt is built. An override must contain every placeholder of the prompt and no other.",

  "settings.developer.prompts.notice.earlier":
    "This override was saved against an earlier default, and the default has changed since. Compare the versions before keeping the override.",
  "settings.developer.prompts.notice.unknownBase":
    "This override file has no header, so the default it was based on is not known.",
  "settings.developer.prompts.notice.notApplied":
    "This override is not applied because its placeholders do not match the prompt. The default text is used until the override is corrected.",

  "settings.developer.prompts.view.edit": "Edit",
  "settings.developer.prompts.view.diff": "Changes from default",
  "settings.developer.prompts.view.default": "Default text",
  "settings.developer.prompts.view.threeWay": "Three-way comparison",
  "settings.developer.prompts.threeWay.defaultChanges":
    "Default at the time of editing compared with the current default",
  "settings.developer.prompts.threeWay.overrideChanges":
    "Default at the time of editing compared with the override",
  "settings.developer.prompts.threeWay.current": "Current default compared with the override",
  "settings.developer.prompts.threeWay.unavailable":
    "The default at the time of editing was not kept, so only the current default and the override can be compared.",
  "settings.developer.prompts.noChanges": "The text is identical to the default.",
  "settings.developer.prompts.editor": "Prompt text",

  "settings.developer.prompts.missing": "Missing placeholders: {names}.",
  "settings.developer.prompts.unknown": "Unknown placeholders: {names}.",
  "settings.developer.prompts.invalid":
    "The override was not saved because its placeholders do not match the prompt.",

  "settings.developer.prompts.save": "Save",
  "settings.developer.prompts.discard": "Discard changes",
  "settings.developer.prompts.restore": "Restore default",
  "settings.developer.prompts.saved": "Saved. The change applies from the next request.",
  "settings.developer.prompts.savedDefault":
    "Saved. The text equals the default, so no override is kept.",
  "settings.developer.prompts.restored": "Default restored. It applies from the next request.",
  "settings.developer.prompts.saveFailed": "The override could not be saved.",
  "settings.developer.prompts.restoreFailed": "The default could not be restored.",
  "settings.developer.prompts.restoreConfirm.title": "Restore the default text?",
  "settings.developer.prompts.restoreConfirm.description":
    "The saved override of this prompt is deleted. The default text applies from the next request.",
  "settings.developer.prompts.restoreConfirm.action": "Restore default",
  "settings.developer.prompts.restoreConfirm.cancel": "Cancel",

  "settings.developer.prompts.exchange.export": "Export",
  "settings.developer.prompts.exchange.import": "Import",
  "settings.developer.prompts.exchange.exportNone":
    "Export is available when at least one prompt differs from its default.",
  "settings.developer.prompts.exchange.selected": "{selected} of {total} selected",
  "settings.developer.prompts.exchange.selectAll": "Select all",
  "settings.developer.prompts.exchange.selectNone": "Clear selection",
  "settings.developer.prompts.exchange.cancel": "Cancel",
  "settings.developer.prompts.exchange.close": "Close",
  "settings.developer.prompts.exchange.developerModeOff":
    "Export and import are available only while developer mode is on.",
  "settings.developer.prompts.exchange.notDesktop":
    "Export and import are available only in a desktop window of ANet One.",
  "settings.developer.prompts.exchange.invalidRequest":
    "The request could not be processed. Reopen the Prompts page and try again.",

  "settings.developer.prompts.export.title": "Export prompt overrides",
  "settings.developer.prompts.export.description":
    "Only prompts whose saved text differs from the default are listed. The file contains the text of each selected override and identifies the default it was written against. Nothing else is written.",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, one {# override is not listed because its placeholders do not match the prompt.} other {# overrides are not listed because their placeholders do not match the prompts.}}",
  "settings.developer.prompts.export.action": "Export",
  "settings.developer.prompts.export.done":
    "Exported {count, plural, one {# prompt override} other {# prompt overrides}} to {path}.",
  "settings.developer.prompts.export.nothing":
    "None of the selected prompts differs from its default any longer. Nothing was exported.",
  "settings.developer.prompts.export.failed": "The prompt overrides could not be exported.",

  "settings.developer.prompts.import.title": "Import prompt overrides",
  "settings.developer.prompts.import.description":
    "Each entry of the file is listed with its effect. Selected entries replace the saved text of their prompts and apply from the next request. Entries that cannot be applied cannot be selected.",
  "settings.developer.prompts.import.risk":
    "Imported prompts change what the agents are told and can remove their safeguards. Apply only files from a trusted source.",
  "settings.developer.prompts.import.file": "File: {name}",
  "settings.developer.prompts.import.application": "Exported by ANet One {version}.",
  "settings.developer.prompts.import.exported": "Exported on {date}.",
  "settings.developer.prompts.import.none": "No entry of this file can be applied.",
  "settings.developer.prompts.import.state.change": "Changes the current prompt",
  "settings.developer.prompts.import.state.default": "Equals the default",
  "settings.developer.prompts.import.state.earlierDefault": "Written for a different default",
  "settings.developer.prompts.import.state.same": "Same as the current text",
  "settings.developer.prompts.import.state.unknownId": "Unknown id",
  "settings.developer.prompts.import.state.duplicate": "Duplicate id",
  "settings.developer.prompts.import.state.placeholders": "Placeholders invalid",
  "settings.developer.prompts.import.detail.default":
    "Applying this entry removes the saved override, and the default text applies.",
  "settings.developer.prompts.import.detail.earlierDefault":
    "The default of this prompt has changed since this text was written. Compare the versions before applying it.",
  "settings.developer.prompts.import.detail.same":
    "The saved text already equals this entry. There is nothing to apply.",
  "settings.developer.prompts.import.detail.unknownId":
    "No prompt of this version has this id. The entry cannot be applied.",
  "settings.developer.prompts.import.detail.duplicate":
    "The file contains more than one entry with this id. None of them can be applied.",
  "settings.developer.prompts.import.compare": "Compare",
  "settings.developer.prompts.import.compareHide": "Hide comparison",
  "settings.developer.prompts.import.compare.current":
    "Current text compared with the imported text",
  "settings.developer.prompts.import.action": "Apply selected",
  "settings.developer.prompts.import.failed": "The selected entries could not be applied.",

  "settings.developer.prompts.import.summary.title": "Import result",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, one {# prompt override was saved.} other {# prompt overrides were saved.}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, one {# override was removed because the imported text equals the default.} other {# overrides were removed because the imported text equals the default.}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, one {# entry could not be applied. Its prompt was not changed.} other {# entries could not be applied. Their prompts were not changed.}}",
  "settings.developer.prompts.import.summary.next":
    "The changes apply from the next request. Prompts that were not selected were not changed.",
  "settings.developer.prompts.import.failure.unknown-prompt": "No prompt has this id.",
  "settings.developer.prompts.import.failure.duplicate":
    "The id appears more than once in the request.",
  "settings.developer.prompts.import.failure.placeholders":
    "The placeholders do not match the prompt.",
  "settings.developer.prompts.import.failure.too-large":
    "The text exceeds the size limit of an override file.",
  "settings.developer.prompts.import.failure.write-failed":
    "The override file could not be written.",

  "settings.developer.prompts.import.error.title": "The file cannot be imported",
  "settings.developer.prompts.import.error.not-a-file": "The selected item is not a regular file.",
  "settings.developer.prompts.import.error.read-failed": "The file could not be read.",
  "settings.developer.prompts.import.error.too-large": "The file is larger than {limit}.",
  "settings.developer.prompts.import.error.encoding": "The file is not UTF-8 text.",
  "settings.developer.prompts.import.error.not-json": "The file is not valid JSON.",
  "settings.developer.prompts.import.error.not-an-export":
    "The file is not an export of ANet One prompt overrides.",
  "settings.developer.prompts.import.error.unsupported-version":
    "The file uses format version {version}, which this version of ANet One does not read.",
  "settings.developer.prompts.import.error.empty": "The file contains no prompts.",
  "settings.developer.prompts.import.error.too-many-entries":
    "The file contains more than {limit} entries.",
  "settings.developer.prompts.import.error.malformed":
    "The member {member} is missing or not valid.",

  "settings.developer.prompts.skills.intro":
    "Bundled skills are instructions that agents load when a task calls for them. They are shown here read-only and are not changed by prompt overrides.",
  "settings.developer.prompts.skills.overrideNote":
    "A skill with the same name placed in {path} is found before the bundled skill when an agent requests it by name. The bundled skill remains available under its qualified name.",
  "settings.developer.prompts.skills.openFolder": "Open in folder",
  "settings.developer.prompts.skills.openFailed": "The folder could not be opened.",
  "settings.developer.prompts.skills.noWorkspace":
    "Bundled skills are listed for the current workspace. Open a workspace to list them.",
  "settings.developer.prompts.skills.empty": "No bundled skills were found.",
  "settings.developer.prompts.skills.plugin": "Plugin",
  "settings.developer.prompts.skills.path": "File",
  "settings.developer.prompts.skills.text": "Skill text",
};
