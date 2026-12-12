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
