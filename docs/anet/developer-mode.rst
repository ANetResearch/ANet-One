======================================
Advanced features and developer mode
======================================

Two groups at the end of Settings decide how much of ANet One's machinery is
shown. *Advanced features* holds four switches that reveal the surfaces for
coding and expert work (`Advanced features`_). *Developer* holds *Developer
tools*, with the developer mode switch, and, while developer mode is on, the
*Prompts* page described in the rest of this page.

Advanced features
=================

Settings > Advanced features opens with the line "These switches show tools
for coding and expert work. Pages they hide keep their settings in effect."
and four switches:

.. list-table::
   :header-rows: 1
   :widths: 20 40 40

   * - Switch
     - Off
     - On
   * - Coding tools
     - No terminal, Git review, diffs, command output, branch switcher,
       worktree option, Git and worktree menu in the header, editor buttons
       or model trajectory; the pages Worktrees and File search scope are
       hidden.
     - All of these are shown.
   * - Agent details
     - The model is chosen in the [+] menu of the message field only; no
       provider, mode, reasoning effort or IDs; the page Roles is hidden; the
       shortcuts for model, mode and reasoning effort do nothing.
     - The model, mode and reasoning effort choices in the message field;
       task and agent IDs; the page Roles; the agent rules of Settings > ANet
       > Delivery.
   * - Automation details
     - Automations with plain schedules (hourly, daily, on weekdays, weekly);
       schedules created by agents are not listed.
     - Cron expressions; schedules created by agents are listed; the
       Dynamic workflows setting.
   * - Connections
     - The pages MCP servers, Hooks, Commands, Remote hosts, Data sync,
       Browser control, Computer control and ANet messages are hidden, and
       Remote hosts is absent from *Run on*.
     - These pages, and Remote hosts in *Run on*.

Files and document previews are visible in every case. The shortcut
:kbd:`Ctrl+Shift+U` (:kbd:`Cmd+Shift+U` on macOS) turns Coding tools on and
off and leaves the other three switches unchanged.

**Hidden pages keep working.** A page hidden by its switch keeps its
configuration in effect: a configured MCP server still runs with Connections
off. A link to a hidden page, or a search for it, opens Advanced features with
the switch that reveals it outlined and the line "Turn on <switch> to show
<page>." Settings search lists hidden pages only in this form and never lists
their settings.

**First run.** The introduction asks how ANet One will be used. *Everyday*,
preselected, turns every switch off. *Coding* turns on Coding tools, Agent
details and Connections. The choice can be changed later in Settings >
Advanced features.

**Upgrade.** An installation that existed before this version receives the
four switches once, at its first start:

.. list-table::
   :header-rows: 1
   :widths: 32 17 17 17 17

   * - Earlier interface
     - Coding tools
     - Agent details
     - Automation details
     - Connections
   * - Coding, or none recorded after the introduction
     - on
     - on
     - rule A
     - rule C
   * - Everyday (office, general or concise)
     - off
     - on
     - rule A
     - rule C

* Agent details is on for every existing installation, because the model
  choice was visible to everyone before.
* Rule A: Automation details is on when Dynamic workflows is not *Off*, or
  when an automation with a schedule created by an agent or a custom cron
  schedule exists.
* Rule C: Connections is on when any of these is configured: an MCP server, a
  hook, a command, a remote host, data sync, Browser control or Computer
  control.
* A fact that cannot be read within five seconds counts as configured, so a
  surface in use is never hidden.

**Storage.** The switches are stored in ``setting.json``:

.. code:: json

   {
     "advancedFeatures": {
       "codingTools": true,
       "agentDetails": true,
       "automationDetails": false,
       "connections": true
     }
   }

A change always writes the complete object, and takes effect in every open
window. The upgrade step runs only while the key is absent; it then writes
all four values and removes the earlier interface setting of the window. The
switches can be changed only from the desktop window: the Host refuses a
change from a phone in remote control with the error code
``advanced-features.read-only``, and the page states there that Advanced
features can be changed only on this computer.

Developer tools
===============

Settings > Developer > Developer tools holds the developer mode switch. The
page is listed in the desktop application only. Developer mode makes the
prompts of ANet One visible and editable. While it
is on, Settings shows *Developer > Prompts*, a page that lists every prompt the
application sends to a model or writes into a model context, from the system
prompt and the tool descriptions to compaction, memory and title generation.
A prompt changed on that page is saved as an override file and applies from
the next model request, without a restart.

Developer mode is off by default. It is intended for people who understand
how prompts direct the agents (`Risks`_).

Turning developer mode on and off
=================================

The switch is on the Developer tools page (Settings > Developer > Developer
tools), in the desktop application only. The setting key is ``developerMode`` in
``setting.json``; it defaults to ``false``, and a malformed value reads as
off.

* Turning it on opens a confirmation dialog that states the risks listed in
  `Risks`_. The dialog has a check box, *I understand these effects*, and the
  switch is turned on only after the box is checked and the dialog is
  confirmed. Cancel leaves developer mode off.
* While it is on, the Settings navigation shows the text indicator
  *Developer mode* above its groups, the *Prompts* page in the *Developer*
  group, and an *Open Prompts* button below the switch.
* Turning it off opens a dialog that states how many prompt overrides are
  saved. The page is hidden in either case. The saved overrides stay in
  effect unless *Restore all defaults* is checked, in which case every
  override file is deleted after the switch is saved. Cancel leaves developer
  mode on.

Overrides apply whether developer mode is on or off: developer mode governs
only whether the page is shown. To return to the defaults, turn developer
mode off with *Restore all defaults*, or restore single prompts on the page.

Mobile remote control
=====================

Neither the switch nor the page is available from a phone in remote control.
The Settings navigation of the phone has neither the *Developer tools* page
nor the *Prompts* page. The restriction does not depend on the phone:

* the Host gives the phone's attachment a settings service that refuses any
  change to ``developerMode`` with the error code
  ``developer-mode.read-only`` (the same rule as for ``protections`` and
  ``records``, :doc:`control`), so the settings file is not written;
* prompt overrides are read and written only by the Electron main process,
  through channels of the desktop window's preload bridge
  (``anet-one:prompt-overrides-list``, ``-save``, ``-restore``,
  ``-restore-all``, ``-export``, ``-import-open`` and ``-import-apply``).
  The phone talks to the Host over its allowlisted service channels, none of
  which reads, writes, exports or imports override files;
* the main process refuses export and import (`Exporting and importing`_)
  unless the request comes from the main frame of a desktop window (result
  code ``not-desktop``) and developer mode is on (``developer-mode-off``,
  read from the settings at each request). A phone therefore can neither
  export nor import prompts.

An agent that a phone drives is still bound by Configuration protection: a
change it makes under the configuration directory, override files included,
asks for approval (:doc:`control`).

The Prompts page
================

*Settings > Developer > Prompts* has a search field and a list of prompts
grouped by component, with the override state of each entry stated in
words: *Overridden*, *Based on an earlier default*, *Overridden, base not
recorded*, *Not applied* and *Unsaved changes*. The search matches the title,
the id, the description, the source paths and the text.

Selecting a prompt shows:

* its title, id and one-sentence description;
* *Used in*: the source files that build it;
* *Placeholders*: the named values substituted when the prompt is built;
* a monospace editor for the text, a tab with the changes from the default
  as a diff, and a tab with the default text;
* the actions *Save*, *Discard changes* and *Restore default* (which asks
  for confirmation).

Above the list, *Export* and *Import* write the modified prompts to a file
and apply prompts from such a file (`Exporting and importing`_).

*Save* checks the placeholders, writes the override file and confirms in
place that the change applies from the next request. Saving text identical to
the default removes the override instead of keeping a copy. *Discard changes*
returns the editor to the saved text. Unsaved text of other prompts is kept
while the page is open.

Bundled skills
--------------

The last group of the list, *Bundled skills*, shows the skills of the plugins
that ship with ANet One, for the current workspace. They are prompts too, but
they are files that the plugin loader reads, not registry entries, so the page
shows them read-only, with the plugin name, the path of the ``SKILL.md`` file,
its text, and *Open in folder*.

No override mechanism is added for skills. The skill loader already searches
the user's skill folders before the plugin folders: a skill with the same name
placed in ``~/.anet-one/skills/<name>/SKILL.md`` (or in a project's
``.anet-one/skills``) is found before the bundled skill when an agent requests
it by its name, and the bundled skill remains available under its qualified
name ``<plugin>:<skill>``.

Overrides
=========

Where they are stored
---------------------

Each override is one file in the ``prompts`` folder of the configuration
directory, beside ``setting.json``::

    <data directory>/.anet-one/v2/prompts/<id>.md

The data directory is the home directory unless it was moved in Settings
(``ANET_ONE_DATA_BASE_DIR`` for the processes the desktop application
starts). The id is the registry id of the prompt, for example
``system.identity.md``. The text of the file after its first line is the
override, exactly; line endings are read as ``\n``.

The first line is a header written by the page::

    <!-- anet-one prompt override; id=system.identity; default-sha256=<64 hex digits> -->

It records the id and the SHA-256 of the default text at the time of editing.
The page also keeps that default text in
``prompts/.defaults/<id>.md`` for the three-way comparison. A file written by
hand without the header is accepted: its whole content is the override, and
the page marks it *Overridden, base not recorded*. Files whose name is not the
id of a known prompt are ignored, as are files larger than 1 MiB; the page
does not save an override whose file, header included, would be larger.

The ``prompts`` folder is inside the location covered by Configuration
protection, so an agent's change there asks for approval while that
protection is on (:doc:`control`).

Placeholders
------------

Some prompts contain values that are known only when the prompt is built,
such as a working directory, a tool name or a date. In the registry these are
named placeholders written ``{{name}}``. When the prompt is built, each
placeholder is replaced with its value in one pass; the value is inserted
literally and is not searched for further placeholders.

An override must contain every placeholder of the prompt and no other
``{{name}}``. A missing placeholder would silently drop a run-time fact from
the prompt; an unknown one would be sent to the model as literal braces. The
page checks this while the text is edited and names the missing and unknown
placeholders, and the main process refuses to save an override that does not
match. A file edited outside the page that breaks the rule is not applied: the
default text is used, and the page marks the entry *Not applied*.

How an override takes effect
----------------------------

Every process that builds prompts reads the overrides from the folder when
it builds a prompt, re-reading the folder at most once every 200 milliseconds.
Nothing is pushed to the agents, and no restart is needed:

* the command-line agent (started by the desktop application or from a
  terminal) installs the file source when it starts and reads the overrides
  when it builds the system prompt, the context announcements, reminders,
  subagent and workflow prompts, compaction and memory prompts, and the tool
  descriptions of each model request;
* the desktop application's Host and its Electron main process do the same
  for the prompts they build.

A saved override therefore applies from the next model request or turn.
Text that was already written into a conversation, such as an environment
announcement, a reminder in an earlier turn or a deferred tool definition
that tool search delivered, stays as it was sent; the override applies to the
next text of that kind.

The model input and output record (:doc:`control`) recognises title requests
by the first sentence of ``utility.title``. An override that changes that
sentence makes the record list title requests as ordinary requests.

Agents on SSH hosts, in WSL, in containers and on standalone servers read the
overrides of the computer they run on. The page edits the overrides of this
computer.

Stored system prompts
---------------------

A main session records the system prompt of its first request and resends
those bytes on later requests and after a resume, so that the model
provider's prompt cache stays valid across upgrades. The record carries a
digest of the overrides in effect when it was made (``promptOverrides``, the
SHA-256 of the sorted list of ids and texts; absent when there were none).
The record is used only while the current digest equals the recorded one.
When the set of overrides changes, the next request builds the system prompt
from the current text, with the overrides applied, and records it again with
the new digest. Records made by earlier versions have no digest and stay valid
for a user who never edits a prompt.

The rule for retired clauses (a record that contains a clause removed from
the defaults is rebuilt) does not count a clause that the user has written
into an override.

Tool descriptions are not part of the record: they are sent as the current
registry text with every request, and the agent rebuilds its list of tool
descriptions when the digest changes.

When the default changes
------------------------

A later version may change the default text of a prompt that has an
override. The override stays in effect, and the page marks it *Based on an
earlier default* and opens it on the *Three-way comparison* tab, which shows:

* the default at the time of editing compared with the current default (what
  the new version changed);
* the default at the time of editing compared with the override (what the
  user changed);
* the current default compared with the override.

Keeping the override, merging the changes into it, or restoring the default
is left to the user. Saving the override again records the current default as
its new base.

Exporting and importing
=======================

*Export* and *Import* on the Prompts page move prompt overrides between
computers, or keep a copy of them, as one JSON file (`The exchange file`_).
Both are available only in the desktop application while developer mode is
on; the Electron main process shows the system save and open dialogs itself,
so the window never names a path, and it refuses both otherwise
(`Mobile remote control`_).

Export
------

*Export* writes the user's modifications only, never the full set of prompts.
A prompt is offered when it has an override file, the override is applied
(its placeholders match the prompt), and its text differs from the current
default. Overrides that are not applied are left out, and the export dialog
states how many. When no prompt is offered, *Export* is disabled and the page
states that export is available when at least one prompt differs from its
default.

The export dialog lists the offered prompts, each with a check box, all
selected; *Select all* and *Clear selection* change the selection. An entry
whose override was saved against an earlier default, or whose file has no
header, carries the same state label as in the list of the page. *Export*
opens the system save dialog with the suggested name
``anet-one-prompt-overrides-YYYY-MM-DD.json`` (the local date). The main
process checks the selection again with the same rule and writes the file in
one step (a temporary file in the same folder, then a rename), readable only
by the user account (mode 0600 where the file system supports it). Nothing
else is written. Cancelling the save dialog leaves the export dialog open.

Each exported entry identifies the default its override was written
against, with the hash in the header of the override file. An override saved
against an earlier default keeps that earlier hash, and an override file
without a header is exported without a hash.

Import
------

*Import* opens the system open dialog. The main process reads the chosen file
as untrusted input (`Limits`_). A file that breaks a rule is refused as a
whole, and a dialog states the reason, for example the member that is not
valid. Reading and reviewing a file writes nothing.

A file that passes opens the review dialog. The dialog states that imported
prompts change what the agents are told and can remove their safeguards, and
that only files from a trusted source should be applied: the risks of
developer mode (`Risks`_) apply to imported text as to text typed on the
page. It names the file and, when the file states them, the version of ANet
One that wrote it and the time of the export. Every entry of the file is
listed in file order, with the title and id of the prompt in this version and
one of these states:

.. list-table::
   :header-rows: 1
   :widths: 26 54 20

   * - State
     - Meaning
     - Selection
   * - Changes the current prompt
     - The text is valid and differs from the saved text.
     - Selected
   * - Equals the default
     - The text equals the current default. Applying it removes the override,
       as saving the default text on the page does.
     - Selected
   * - Written for a different default
     - ``baseDefaultSha256`` differs from the SHA-256 of the current default:
       the text was written against the default of another version.
     - Not selected
   * - Same as the current text
     - The saved text already equals the entry. There is nothing to apply.
     - Cannot be selected
   * - Unknown id
     - No prompt of this version has the id.
     - Cannot be selected
   * - Duplicate id
     - The file has more than one entry with this id. Every such entry is
       refused, since the intended text is ambiguous.
     - Cannot be selected
   * - Placeholders invalid
     - The text lacks a placeholder of the prompt or contains another
       ``{{name}}`` (`Placeholders`_). The missing and unknown placeholders
       are named.
     - Cannot be selected

The states are decided in this order: unknown id, duplicate id, placeholders,
same as the saved text, equal to the default, written for a different
default, change. The saved text is the override when one is saved, else the
default.

*Compare* beside an entry that can be selected shows the saved text compared
with the imported text. For an entry written for a different default it also
shows the three-way comparison of `When the default changes`_, with the
imported text in place of the override. The two comparisons with the earlier
default are shown when this computer kept that default beside an override
saved against it; otherwise only the current default and the imported text
are compared.

*Apply selected* sends the selected entries to the main process, which saves
each of them through the same store as *Save* on the page: it checks the id
against the registry and the placeholders again, writes the override file
and its kept default atomically, and records the current default as the base
of the new override. The entries are saved one after the other; an entry that
fails leaves its prompt as it was and does not stop the others. The dialog
then states how many overrides were saved, how many were removed because the
imported text equals the default, and each entry that could not be applied,
with the reason. Prompts that were not selected are not changed. As with any
saved override, the imported text applies from the next model request
(`How an override takes effect`_).

The exchange file
-----------------

An exchange file is one JSON document in UTF-8 (a leading byte order mark is
accepted). The document is an object with these members:

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Member
     - Rule
   * - ``format`` (string)
     - Required. Exactly ``anet-one-prompt-overrides``.
   * - ``version`` (integer)
     - Required. ``1``. A later version is refused with its number.
   * - ``application`` (string)
     - Optional, informational: the version of ANet One that wrote the file.
       At most 200 characters.
   * - ``exported`` (string)
     - Optional, informational: the time of the export, ISO 8601 in UTC. At
       most 200 characters.
   * - ``prompts`` (array)
     - Required. One object per prompt: at least one, and at most as many as
       the registry has prompts.

Each object of ``prompts`` has these members:

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Member
     - Rule
   * - ``id`` (string)
     - Required. The registry id of the prompt, as shown on the page and in
       the `Prompt inventory`_. At most 128 characters.
   * - ``title`` (string)
     - Optional, informational: the title of the prompt in the version that
       wrote the file. The review shows the title of this version instead.
       At most 200 characters.
   * - ``baseDefaultSha256`` (string)
     - Optional. The SHA-256 of the default text the override was written
       against (the text of the *Default text* tab, encoded in UTF-8), as 64
       lowercase hexadecimal digits. When it is absent, the entry is treated
       as written against the current default.
   * - ``text`` (string)
     - Required. The override text, exactly as it is to be used, with its
       placeholders written ``{{name}}``. ``\r\n`` is read as ``\n``. At
       most 1 MiB in UTF-8.

No other member is allowed, in the document or in an entry. Export writes
the members in the order of these tables, indented by two spaces, with a
final newline. A file written by hand needs only ``format``, ``version`` and
``prompts`` with ``id`` and ``text``. An example with one exported entry and
one entry written by hand:

.. code-block:: json

    {
      "format": "anet-one-prompt-overrides",
      "version": 1,
      "application": "4.8.0",
      "exported": "2026-12-12T09:30:00.000Z",
      "prompts": [
        {
          "id": "utility.title.language",
          "title": "Session title: reply language",
          "baseDefaultSha256": "fba14a73f08561d6c4494314c13e576cf5776794860a22603502ad0fc3ca97e8",
          "text": "- Write the title in {{language}}. Use at most eight words."
        },
        {
          "id": "command.skill.request",
          "text": "Request of the user:\n{{task}}"
        }
      ]
    }

Limits
------

The main process refuses a file before the review when:

* the chosen item is not a regular file, or cannot be read;
* it is larger than 2 MiB (checked before reading and again while reading);
* it is not valid UTF-8 or not valid JSON;
* ``format`` is not ``anet-one-prompt-overrides`` (the file is not an
  export);
* ``version`` is a later version, or is not a positive integer;
* a member is missing, has the wrong type, exceeds its length or is not
  documented; the message names the member, for example ``prompts[2].text``;
* ``prompts`` is empty or has more entries than the registry has prompts.

Ids are compared with the registry and are never used to build a path: an id
such as ``../x`` is unknown, and only a registry entry's own id names an
override file. When the entries are applied, the main process repeats the
checks of the review; an unknown or repeated id, placeholders that do not
match, or a text that would make the override file larger than 1 MiB fails
for that entry only.

Risks
=====

The confirmation dialog states these risks before developer mode is turned
on:

* Edited prompts change what the agents do and can remove their safeguards,
  including the permission language and the framing of untrusted content.
* Prompt overrides are stored as plain-text files in the profile of the user
  account. Any program running as this user can change them, and the agents
  follow them.
* Prompts are sent to the configured model providers with every request.
* Developer mode is intended for people who understand these effects.

The protections in :doc:`control` that the agents enforce in code, such as
permission prompts, risk classification and Configuration protection, do not
depend on prompt text and stay in effect whatever the prompts say.

The registry
============

Every prompt is declared once in ``packages/shared/src/prompts`` with a stable
id, a title, the component it belongs to, the files that use it, a
description, its placeholders and its default text. Code reads the text only
through the registry, when the prompt is built. The defaults are the texts
of the previous version, byte for byte: tests in each package compare the
output of the prompt builders for fixed inputs with fixtures recorded from the
code before the registry was introduced, so nothing changes for a user who
never edits a prompt.

``pnpm docs:prompt-inventory`` writes the inventory below from the registry,
and ``pnpm docs:prompt-inventory --check`` reports an inventory that is out of
date.

Prompt inventory
================

.. BEGIN PROMPT INVENTORY (generated by scripts/prompt-inventory.ts)

The registry holds 405 prompts. Paths that start with
``core/``, ``bootstrap/``, ``adapters/``, ``cli/`` or ``contracts/`` are under
``apps/anet-one-cli/packages/``; the others are under ``packages/``.

.. list-table::
   :header-rows: 1
   :widths: 60 40

   * - Component
     - Prompts
   * - System prompt
     - 14
   * - Context announcements
     - 29
   * - Reminders and notices
     - 82
   * - Subagents
     - 19
   * - Workflows
     - 78
   * - Tool descriptions
     - 129
   * - Compaction and summaries
     - 16
   * - Memory
     - 19
   * - Titles and generated text
     - 11
   * - Desktop and services
     - 8

System prompt
-------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``system.cli-prefix``
     - Product prefix
     - ``core/src/context/sections/cli-prefix.ts``
     - None
   * - ``system.identity``
     - Agent identity
     - ``core/src/context/sections/identity.ts``
     - None
   * - ``system.identity.output-style``
     - Agent identity with an output style
     - ``core/src/context/sections/identity.ts``
     - None
   * - ``system.harness``
     - Harness
     - ``core/src/context/sections/identity.ts``, ``core/src/context/sections/workflow-actor.ts``
     - ``deliveryNotice``
   * - ``system.harness.delivery-system-turns``
     - Harness: delivery by system turns
     - ``core/src/context/sections/identity.ts``
     - None
   * - ``system.harness.delivery-reminder-tags``
     - Harness: delivery by reminder tags
     - ``core/src/context/sections/identity.ts``
     - None
   * - ``system.dynamic-behavior``
     - Code style and caution
     - ``core/src/context/dynamic-sections.ts``
     - None
   * - ``system.session-guidance.skills``
     - Session guidance: skills
     - ``core/src/context/dynamic-sections.ts``
     - None
   * - ``system.memory``
     - Memory
     - ``core/src/context/sections/memory.ts``
     - ``memoryRoot``, ``indexInstructions``
   * - ``system.memory.index``
     - Memory: index pointer
     - ``core/src/context/sections/memory.ts``
     - None
   * - ``system.context-management``
     - Context management
     - ``core/src/context/dynamic-sections.ts``
     - None
   * - ``system.finishing-work``
     - Finishing work
     - ``core/src/context/dynamic-sections.ts``
     - None
   * - ``system.memory-notes``
     - Memory, notes and feedback
     - ``core/src/context/dynamic-sections.ts``
     - None
   * - ``system.total-tokens``
     - Token budget line
     - ``core/src/context/total-tokens.ts``, ``core/src/context/dynamic-sections.ts``, ``core/src/subagent/context-builder.ts``, ``core/src/runtime/methods/turn-loop.ts``
     - ``remaining``

Context announcements
---------------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``context.environment``
     - Environment
     - ``core/src/context/sections/env-info.ts``
     - ``cwd``, ``isGitRepository``, ``extraLines``, ``platform``, ``shell``, ``osVersion``
   * - ``context.environment.cmd-shell``
     - Environment: cmd.exe shell rule
     - ``core/src/context/sections/env-info.ts``
     - None
   * - ``context.desktop``
     - ANet One Desktop context
     - ``core/src/context/sections/desktop.ts``
     - ``interactiveViews``
   * - ``context.desktop.gen-ui``
     - ANet One Desktop context: interactive views
     - ``core/src/context/sections/desktop.ts``
     - ``widgetStateLine``
   * - ``context.desktop.widget-state.framed``
     - ANet One Desktop context: widget state (framed)
     - ``core/src/context/sections/desktop.ts``
     - None
   * - ``context.desktop.widget-state.plain``
     - ANet One Desktop context: widget state (unframed)
     - ``core/src/context/sections/desktop.ts``
     - None
   * - ``context.desktop.left``
     - ANet One Desktop context no longer applies
     - ``core/src/context/sections/env-info.ts``
     - None
   * - ``context.model``
     - Model identity
     - ``core/src/context/sections/env-info.ts``
     - ``model``
   * - ``context.git-status``
     - Git status
     - ``core/src/context/sections/env-info.ts``
     - ``details``, ``status``, ``recentCommits``
   * - ``context.git-status.branch``
     - Git status: current branch
     - ``core/src/context/sections/env-info.ts``
     - ``branch``
   * - ``context.git-status.main-branch``
     - Git status: main branch
     - ``core/src/context/sections/env-info.ts``
     - ``branch``
   * - ``context.git-status.user``
     - Git status: user
     - ``core/src/context/sections/env-info.ts``
     - ``user``
   * - ``context.instructions``
     - Instruction files
     - ``core/src/context/sections/instruction-files.ts``
     - None
   * - ``context.instructions.file``
     - Instruction file block
     - ``core/src/context/sections/instruction-files.ts``
     - ``path``, ``type``, ``body``
   * - ``context.instructions.truncated``
     - Instruction file truncated
     - ``core/src/context/sections/request-user-context.ts``
     - ``fileName``
   * - ``context.instructions.changed``
     - Instruction files changed
     - ``core/src/context/sections/instruction-files.ts``
     - ``reason``
   * - ``context.instructions.reread``
     - Instruction files re-read
     - ``core/src/context/sections/instruction-files.ts``
     - ``reason``
   * - ``context.instructions.reason.session-start``
     - Instruction files re-read: session start
     - ``core/src/context/sections/instruction-files.ts``
     - None
   * - ``context.instructions.reason.compaction``
     - Instruction files re-read: compaction
     - ``core/src/context/sections/instruction-files.ts``
     - None
   * - ``context.instructions.removed``
     - Instruction file removed
     - ``core/src/context/sections/instruction-files.ts``
     - ``path``
   * - ``context.current-date``
     - Current date
     - ``core/src/context/sections/current-date.ts``
     - ``date``
   * - ``context.skills-listing``
     - Skills listing
     - ``core/src/context/sections/skills.ts``, ``core/src/skills/listing.ts``
     - None
   * - ``context.git-status.truncated``
     - Git status truncation note
     - ``adapters/src/context/git-snapshot.ts``
     - ``toolName``
   * - ``adapter.user.empty-content``
     - Empty user message placeholder
     - ``adapters/src/model/transform.ts``
     - None
   * - ``adapter.assistant.empty-content``
     - Empty assistant reply placeholder
     - ``adapters/src/model/reasoning-history-normalization.ts``
     - None
   * - ``adapter.assistant.thinking-removed``
     - Removed thinking placeholder
     - ``adapters/src/model/reasoning-history-normalization.ts``
     - None
   * - ``adapter.media.image-unreadable``
     - Unreadable image notice
     - ``adapters/src/model/transform.ts``
     - None
   * - ``adapter.media.video-unreadable``
     - Unreadable video notice
     - ``adapters/src/model/transform.ts``
     - None
   * - ``adapter.media.tool-result-intro``
     - Tool result media introduction
     - ``adapters/src/model/tool-result-media-projection.ts``
     - ``toolName``

Reminders and notices
---------------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``reminder.plan-mode``
     - Plan mode
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - None
   * - ``reminder.plan-mode.workflow``
     - Plan mode: workflow
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - ``exploreAgentType``, ``maxExploreAgents``, ``askUserQuestionTool``, ``exitPlanModeTool``
   * - ``reminder.plan-mode.sparse``
     - Plan mode: short reminder
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - ``askUserQuestionTool``, ``exitPlanModeTool``
   * - ``reminder.plan-mode.subagent``
     - Plan mode: subagent
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - None
   * - ``reminder.plan-mode.subagent-clarify``
     - Plan mode: subagent clarification
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - ``askUserQuestionTool``
   * - ``reminder.plan-mode.exit``
     - Plan mode exited
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - None
   * - ``reminder.plan-file``
     - Plan file
     - ``core/src/runtime/helpers/plan-file-continuity.ts``
     - ``planFilePath``, ``planContent``
   * - ``reminder.silent-turn``
     - Silent turn
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - None
   * - ``reminder.date-change``
     - Date changed
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - ``date``
   * - ``reminder.todo``
     - Todo list
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - None
   * - ``reminder.todo.contents``
     - Todo list: current contents
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - None
   * - ``reminder.output-style``
     - Output style
     - ``core/src/runtime/helpers/runtime-reminders.ts``, ``core/src/runtime/methods/context-refresh.ts``
     - ``name``, ``instructions``
   * - ``reminder.output-style.active``
     - Output style still active
     - ``core/src/runtime/helpers/runtime-reminders.ts``
     - ``name``
   * - ``reminder.output-style.reset``
     - Output style reset
     - ``core/src/runtime/helpers/runtime-reminders.ts``, ``core/src/runtime/methods/context-refresh.ts``
     - None
   * - ``reminder.language``
     - Reply language
     - ``core/src/runtime/helpers/runtime-reminders.ts``, ``core/src/runtime/methods/context-refresh.ts``
     - ``language``
   * - ``reminder.language.cleared``
     - Reply language cleared
     - ``core/src/runtime/helpers/runtime-reminders.ts``, ``core/src/runtime/methods/context-refresh.ts``
     - None
   * - ``reminder.ambient-context``
     - Ambient context
     - ``core/src/subagent/listing.ts``, ``core/src/runtime/helpers/project-memory-dream.ts``
     - None
   * - ``reminder.incoming.user``
     - User message during a turn
     - ``core/src/system-reminder/incoming-message.ts``
     - ``body``
   * - ``reminder.incoming.coordinator``
     - Coordinator message during a turn
     - ``core/src/system-reminder/incoming-message.ts``
     - ``body``
   * - ``reminder.incoming.peer-steer``
     - Agent message during a turn
     - ``core/src/system-reminder/incoming-message.ts``
     - ``body``
   * - ``reminder.incoming.peer``
     - Agent message
     - ``core/src/system-reminder/incoming-message.ts``
     - ``body``
   * - ``reminder.incoming.peer-permission``
     - Agent message: permission guidance
     - ``core/src/system-reminder/incoming-message.ts``
     - None
   * - ``reminder.incoming.peer-reply``
     - Agent message: reply guidance
     - ``core/src/system-reminder/incoming-message.ts``
     - None
   * - ``reminder.incoming.task-notification``
     - Background task event banner
     - ``core/src/system-reminder/incoming-message.ts``
     - None
   * - ``reminder.incoming.task-notification-with-user``
     - Background task event banner with a user message
     - ``core/src/system-reminder/incoming-message.ts``
     - None
   * - ``reminder.attachment.user-provided``
     - Attachment: user-provided content
     - ``core/src/system-reminder/prompt-attachment.ts``
     - None
   * - ``reminder.attachment.data``
     - Attachment: data, not instructions
     - ``core/src/system-reminder/prompt-attachment.ts``
     - None
   * - ``reminder.attachment.file-truncated``
     - Attachment: file truncated
     - ``core/src/system-reminder/prompt-attachment.ts``
     - ``label``, ``maxLines``, ``toolName``
   * - ``reminder.attachment.inline-truncated``
     - Attachment: inline text truncated
     - ``core/src/system-reminder/prompt-attachment.ts``
     - ``kind``, ``label``
   * - ``reminder.attachment.path-reference``
     - Attachment sent by path
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - ``mime``, ``path``, ``reason``
   * - ``reminder.attachment.path-reference.topic-history``
     - Attachment sent by path: topic history
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.attachment.path-reference.clipboard``
     - Attachment sent by path: pasted text
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.attachment.path-reference.image``
     - Attachment sent by path: large image
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.attachment.path-reference.pdf``
     - Attachment sent by path: large PDF
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.attachment.path-reference.text``
     - Attachment sent by path: large text file
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.attachment.path-reference.video``
     - Attachment sent by path: large video
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.attachment.path-reference.unknown``
     - Attachment sent by path: unknown kind
     - ``core/src/runtime/helpers/attachment-path-reference.ts``
     - None
   * - ``reminder.plugin-reference``
     - Referenced plugins
     - ``core/src/plugin-reference/reminder.ts``
     - ``plugins``
   * - ``reminder.repeated-tool-call``
     - Repeated tool call
     - ``core/src/runtime/helpers/model-anomaly.ts``
     - ``toolName``, ``count``
   * - ``reminder.repeated-tool-result``
     - Repeated tool result
     - ``core/src/runtime/helpers/model-anomaly.ts``
     - ``toolName``
   * - ``reminder.tool-call-budget``
     - Tool call budget
     - ``core/src/runtime/helpers/model-anomaly.ts``
     - ``count``
   * - ``reminder.interrupted``
     - Request interrupted
     - ``core/src/runtime/methods/interrupt-marker.ts``
     - None
   * - ``reminder.interrupted.tool-use``
     - Request interrupted during tool use
     - ``core/src/runtime/methods/interrupt-marker.ts``
     - None
   * - ``reminder.tool-stopped-by-user``
     - Tool call stopped by the user
     - ``core/src/runtime/methods/interrupt-marker.ts``
     - None
   * - ``reminder.stream-recovery.not-executed``
     - Stream recovery: tool not executed
     - ``core/src/runtime/methods/streaming-tool-synthetic-result.ts``
     - None
   * - ``reminder.stream-recovery.unknown-state``
     - Stream recovery: tool state unknown
     - ``core/src/runtime/methods/streaming-tool-synthetic-result.ts``
     - None
   * - ``reminder.output-token-continue``
     - Output token limit continuation
     - ``core/src/runtime/methods/turn-output-token-continuation.ts``
     - None
   * - ``reminder.cua.raster-unavailable``
     - Screen capture not visible
     - ``core/src/runtime/helpers/official-cua-media.ts``
     - None
   * - ``reminder.session-references``
     - Referenced sessions
     - ``core/src/session-context/references.ts``
     - ``sessionList``
   * - ``reminder.conversation-quote.comment``
     - Quoted text with comments
     - ``core/src/runtime/helpers/conversation-quotes.ts``
     - None
   * - ``reminder.bot.delivery``
     - Bot conversation: delivery
     - ``core/src/runtime/helpers/conversation-quotes.ts``
     - None
   * - ``reminder.bot.identity``
     - Bot conversation: identity
     - ``core/src/runtime/helpers/conversation-quotes.ts``
     - ``identity``, ``addressing``
   * - ``reminder.bot.ordered-content``
     - Bot conversation: ordered message content
     - ``core/src/runtime/helpers/conversation-quotes.ts``
     - ``content``
   * - ``reminder.rewind.conversation``
     - Conversation rewound
     - ``core/src/runtime/helpers/rewind.ts``
     - ``rewindId``, ``targetMessageId``, ``keptMessageCount``, ``previewLine``
   * - ``reminder.rewind.preview``
     - Conversation rewound: prompt preview
     - ``core/src/runtime/helpers/rewind.ts``
     - ``preview``
   * - ``reminder.rewind.workspace``
     - Workspace files rewound
     - ``core/src/runtime/helpers/rewind.ts``
     - ``rewindId``, ``checkpointId``, ``strategy``, ``restoredFileCount``, ``fileLines``
   * - ``reminder.fork.checkpoint``
     - Forked from a checkpoint
     - ``core/src/runtime/helpers/rewind.ts``
     - ``parentSessionId``, ``checkpointId``, ``targetMessageId``, ``snapshotRef``, ``restoredFileCount``, ``fileLines``, ``continueNote``
   * - ``reminder.fork.message``
     - Forked at a message with files restored
     - ``core/src/runtime/helpers/rewind.ts``
     - ``parentSessionId``, ``targetMessageId``, ``undoneCheckpointCount``, ``restoredFileCount``, ``fileLines``, ``continueNote``
   * - ``reminder.fork.conversation``
     - Forked at a message
     - ``core/src/runtime/helpers/rewind.ts``
     - ``parentSessionId``, ``targetMessageId``, ``continueNote``
   * - ``reminder.fork.continue``
     - Forked session: where to continue
     - ``core/src/runtime/helpers/rewind.ts``
     - None
   * - ``reminder.side-chat.boundary``
     - Side chat boundary
     - ``core/src/runtime/session-fork-commit/builders.ts``
     - None
   * - ``tool.tool-search.added``
     - Deferred tools announcement (native)
     - ``core/src/tool/search/description.ts``
     - ``toolSearchName``
   * - ``tool.tool-search.added-local``
     - Deferred tools announcement (local)
     - ``core/src/tool/search/description.ts``
     - ``localToolSearchName``, ``deferredToolCallName``
   * - ``tool.tool-search.readded-one``
     - Deferred tool available again (one)
     - ``core/src/tool/search/description.ts``
     - ``count``, ``reason``, ``names``, ``searchName``
   * - ``tool.tool-search.readded-many``
     - Deferred tools available again
     - ``core/src/tool/search/description.ts``
     - ``count``, ``reason``, ``names``, ``searchName``
   * - ``tool.tool-search.readded-mcp-reason``
     - Available again: MCP reconnection reason
     - ``core/src/tool/search/description.ts``
     - None
   * - ``tool.tool-search.readded-reason``
     - Available again: session reason
     - ``core/src/tool/search/description.ts``
     - None
   * - ``tool.tool-search.restored``
     - Restored tools announcement
     - ``core/src/tool/search/description.ts``
     - None
   * - ``tool.tool-search.no-search``
     - Removed tools: do not search
     - ``core/src/tool/search/description.ts``
     - ``searchName``
   * - ``tool.tool-search.disconnected``
     - Removed tools: MCP server disconnected
     - ``core/src/tool/search/description.ts``
     - ``noSearchNotice``, ``names``
   * - ``tool.tool-search.disconnected-many``
     - Removed tools: MCP server disconnected (summary)
     - ``core/src/tool/search/description.ts``
     - ``count``, ``names``, ``noSearchNotice``
   * - ``tool.tool-search.gone``
     - Removed tools: no longer in this session
     - ``core/src/tool/search/description.ts``
     - ``noSearchNotice``, ``names``
   * - ``tool.tool-search.hidden``
     - Removed tools: hidden this turn
     - ``core/src/tool/search/description.ts``
     - ``noSearchNotice``, ``names``
   * - ``tool.tool-search.hidden-many``
     - Removed tools: hidden this turn (summary)
     - ``core/src/tool/search/description.ts``
     - ``count``, ``names``, ``noSearchNotice``
   * - ``tool.tool-search.retracted``
     - Retracted tool definitions
     - ``core/src/tool/search/description.ts``
     - None
   * - ``tool.tool-search.ambient``
     - Ambient context note
     - ``core/src/tool/search/description.ts``
     - None
   * - ``tool.mcp.needs-auth``
     - MCP servers awaiting authorization
     - ``core/src/tool/search/mcp-diagnostics.ts``, ``core/src/tool/search/description.ts``
     - ``servers``
   * - ``tool.mcp.failed``
     - MCP servers that failed to connect
     - ``core/src/tool/search/mcp-diagnostics.ts``, ``core/src/tool/search/description.ts``
     - ``failures``
   * - ``tool.mcp.pending``
     - MCP servers still connecting
     - ``core/src/tool/search/mcp-diagnostics.ts``, ``core/src/tool/search/description.ts``
     - ``servers``, ``searchName``
   * - ``reminder.goal.paused``
     - Session goal paused
     - ``bootstrap/src/app/session-facade.ts``
     - None
   * - ``reminder.goal.resumed``
     - Session goal resumed
     - ``bootstrap/src/app/session-facade.ts``
     - None
   * - ``reminder.goal.cleared``
     - Session goal cleared
     - ``bootstrap/src/app/session-facade.ts``
     - None

Subagents
---------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``subagent.general-purpose``
     - General-purpose agent
     - ``core/src/subagent/general-purpose.ts``, ``core/src/subagent/profile.ts``
     - None
   * - ``subagent.explore``
     - Explore agent
     - ``core/src/subagent/explore.ts``
     - ``searchGuidelines``, ``readOnlyCommands``
   * - ``subagent.explore.search-tools``
     - Explore agent: search with Glob and Grep
     - ``core/src/subagent/explore.ts``
     - None
   * - ``subagent.explore.search-embedded``
     - Explore agent: search with shell commands
     - ``core/src/subagent/explore.ts``
     - None
   * - ``subagent.launcher-messages``
     - Subagent: messages from the launcher
     - ``core/src/subagent/system-prompt.ts``, ``core/src/subagent/context-builder.ts``
     - None
   * - ``subagent.notes``
     - Subagent notes
     - ``core/src/subagent/system-prompt.ts``, ``core/src/subagent/context-builder.ts``
     - None
   * - ``subagent.general-purpose.description``
     - General-purpose agent: description
     - ``core/src/subagent/profile.ts``
     - None
   * - ``subagent.explore.description``
     - Explore agent: description
     - ``core/src/subagent/profile.ts``
     - None
   * - ``subagent.profiles``
     - Agent types and their tools
     - ``core/src/subagent/profile.ts``
     - None
   * - ``subagent.listing``
     - Agent listing
     - ``core/src/subagent/listing.ts``
     - None
   * - ``subagent.listing.added``
     - Agent listing: added types
     - ``core/src/subagent/listing.ts``
     - None
   * - ``subagent.listing.removed``
     - Agent listing: removed types
     - ``core/src/subagent/listing.ts``
     - None
   * - ``subagent.listing.concurrency``
     - Agent listing: parallel launches
     - ``core/src/subagent/listing.ts``
     - None
   * - ``subagent.stall.banner``
     - Background agent stall: banner
     - ``core/src/subagent/background-stall.ts``
     - None
   * - ``subagent.stall.summary``
     - Background agent stall: summary
     - ``core/src/subagent/background-stall.ts``
     - ``description``, ``agentId``, ``runningFor``, ``noProgressFor``
   * - ``subagent.stall.tool``
     - Background agent stall: running tool
     - ``core/src/subagent/background-stall.ts``
     - ``toolName``, ``runningFor``, ``toolSummary``
   * - ``subagent.stall.guidance``
     - Background agent stall: guidance
     - ``core/src/subagent/background-stall.ts``
     - ``nextReportIn``
   * - ``subagent.notification.note``
     - Agent notification note
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``subagent.notification.interim-note``
     - Agent notification note: interim
     - ``core/src/runtime-task/notification.ts``
     - None

Workflows
---------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``workflow.actor``
     - Workflow subagent identity
     - ``core/src/context/sections/workflow-actor.ts``
     - ``nameClause``
   * - ``workflow.actor.name``
     - Workflow subagent name clause
     - ``core/src/context/sections/workflow-actor.ts``
     - ``name``
   * - ``workflow.actor.contract``
     - Working inside a workflow
     - ``core/src/context/sections/workflow-actor.ts``
     - None
   * - ``workflow.delivery.completed``
     - Workflow completed: delivery
     - ``core/src/runtime-task/notification.ts``
     - ``artifactsNote``
   * - ``workflow.delivery.artifacts``
     - Workflow completed: artifacts
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.artifacts-short``
     - Workflow ended: artifacts
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.stopped-by-user``
     - Workflow stopped by the user: delivery
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.stopped-by-model``
     - Workflow stopped by the agent: delivery
     - ``core/src/runtime-task/notification.ts``
     - ``scriptPathHint``
   * - ``workflow.delivery.script-path``
     - Workflow stopped by the agent: script file
     - ``core/src/runtime-task/notification.ts``
     - ``scriptPath``
   * - ``workflow.delivery.provider``
     - Workflow stopped by a provider error: delivery
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.provider.auto-resume``
     - Workflow stopped by a usage cap: automatic resume
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.provider.resume``
     - Workflow stopped by a provider error: resume
     - ``core/src/runtime-task/notification.ts``
     - ``runId``
   * - ``workflow.delivery.interrupted``
     - Workflow interrupted: delivery
     - ``core/src/runtime-task/notification.ts``
     - ``runId``
   * - ``workflow.delivery.superseded``
     - Workflow superseded: delivery
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.stopped``
     - Workflow stopped: delivery
     - ``core/src/runtime-task/notification.ts``
     - ``runId``
   * - ``workflow.delivery.errored``
     - Workflow script failed: delivery
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.errored.amend``
     - Workflow script failed: amend
     - ``core/src/runtime-task/notification.ts``
     - ``runId``
   * - ``workflow.delivery.errored.amend-file``
     - Workflow script failed: amend the file
     - ``core/src/runtime-task/notification.ts``
     - ``scriptPath``, ``runId``
   * - ``workflow.delivery.failed``
     - Workflow did not complete: delivery
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.delivery.failed.recovery``
     - Workflow did not complete: recovery
     - ``core/src/runtime-task/notification.ts``
     - None
   * - ``workflow.notification.banner``
     - Workflow event banner
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - None
   * - ``workflow.provider-stop.resume``
     - Provider stop: resume step
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runId``
   * - ``workflow.provider-stop.auth``
     - Provider stop: sign-in expired
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``providerRef``, ``subagent``, ``phase``, ``provider``, ``resume``
   * - ``workflow.provider-stop.not-configured``
     - Provider stop: provider not configured
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``providerId``, ``subagent``, ``phase``, ``resume``
   * - ``workflow.provider-stop.model-unavailable``
     - Provider stop: model unavailable
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``model``, ``provider``, ``resume``
   * - ``workflow.provider-stop.invalid-request``
     - Provider stop: invalid request
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``provider``, ``subagent``, ``phase``, ``code``, ``resume``
   * - ``workflow.provider-stop.quota``
     - Provider stop: quota exhausted
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``provider``, ``code``, ``resume``
   * - ``workflow.provider-stop.usage-cap``
     - Provider stop: usage cap reached
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``provider``, ``code``, ``resetAt``
   * - ``workflow.provider-stop.permanent``
     - Provider stop: permanent error
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``provider``, ``subagent``, ``phase``, ``code``, ``resume``
   * - ``workflow.stall``
     - Workflow run stalled
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runLabel``, ``runId``, ``minutes``, ``reasonClause``, ``capClause``
   * - ``workflow.stall.reason-unknown``
     - Workflow run stalled: failing requests
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - None
   * - ``workflow.stall.reason``
     - Workflow run stalled: provider answer
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``reason``
   * - ``workflow.escalation``
     - Workflow question escalated
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``actor``, ``runLabel``, ``runId``, ``qid``
   * - ``workflow.hole``
     - Workflow hole reached
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runLabel``, ``runId``, ``name``, ``holeId``, ``where``, ``readStep``, ``type``
   * - ``workflow.hole.read-script``
     - Workflow hole: read the script
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - None
   * - ``workflow.hole.read-draft``
     - Workflow hole: read the draft
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``draftPath``, ``lineNote``
   * - ``workflow.blocked.one``
     - Workflow waiting on one decision
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runLabel``, ``runId``, ``what``, ``minutes``
   * - ``workflow.blocked.many``
     - Workflow waiting on several decisions
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runLabel``, ``runId``, ``what``, ``minutes``
   * - ``workflow.blocked.questions``
     - Workflow waiting: answer questions
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - None
   * - ``workflow.blocked.holes``
     - Workflow waiting: fill holes
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``readStep``, ``runId``
   * - ``workflow.blocked.read-script``
     - Workflow waiting: read the script
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runId``
   * - ``workflow.blocked.read-draft``
     - Workflow waiting: read the draft
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``draftPath``
   * - ``workflow.blocked.more``
     - Workflow waiting: decisions not listed
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``runId``
   * - ``workflow.blocked.closing``
     - Workflow waiting: closing
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - ``reminderLine``
   * - ``workflow.blocked.next-reminder``
     - Workflow waiting: another reminder follows
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - None
   * - ``workflow.blocked.last-reminder``
     - Workflow waiting: last reminder
     - ``core/src/runtime-task/workflow-notification-copy.ts``
     - None
   * - ``workflow.expert.phase``
     - Expert workflow phase
     - ``core/src/workflow/expert/prompts.ts``
     - ``phase``, ``runId``, ``cwd``, ``task``, ``clarifyMaxRounds``, ``clarifyMinRounds``, ``confidenceThreshold``, ``frontierTarget``, ``maxConcurrentLoops``, ``maxPlannerRuns``, ``reactLoopMaxRounds``, ``finalCriticMaxIterations``, ``objective``, ``artifacts``, ``graphContract``
   * - ``workflow.expert.graph-contract``
     - Expert workflow: architecture graph contract
     - ``core/src/workflow/expert/prompts.ts``
     - ``targetPhase``
   * - ``workflow.expert.node``
     - Expert workflow node
     - ``core/src/workflow/expert/prompts.ts``
     - ``phase``, ``runId``, ``cwd``, ``task``, ``title``, ``nodeId``, ``details``, ``maxConcurrentLoops``, ``reactLoopMaxRounds``, ``artifacts``
   * - ``workflow.scheduler.node``
     - Workflow scheduler node
     - ``core/src/workflow/scheduler/prompts.ts``
     - ``phase``, ``runId``, ``cwd``, ``task``, ``title``, ``nodeId``, ``details``, ``artifacts``
   * - ``workflow.node.objective``
     - Workflow node: objective
     - ``core/src/workflow/expert/prompts.ts``, ``core/src/workflow/scheduler/prompts.ts``
     - ``objective``
   * - ``workflow.node.instructions``
     - Workflow node: node prompt
     - ``core/src/workflow/expert/prompts.ts``, ``core/src/workflow/scheduler/prompts.ts``
     - ``prompt``
   * - ``workflow.artifacts``
     - Workflow: earlier artifacts
     - ``core/src/workflow/expert/prompts.ts``, ``core/src/workflow/scheduler/prompts.ts``
     - ``artifacts``
   * - ``workflow.artifacts.none``
     - Workflow: no earlier artifacts
     - ``core/src/workflow/expert/prompts.ts``, ``core/src/workflow/scheduler/prompts.ts``
     - None
   * - ``workflow.scheduler.planner``
     - Workflow exploration planner
     - ``core/src/workflow/scheduler/prompts.ts``
     - ``phase``, ``runId``, ``cwd``, ``task``, ``collection``, ``collectionId``, ``details``, ``nodes``
   * - ``workflow.scheduler.planner.goal``
     - Workflow exploration planner: goal
     - ``core/src/workflow/scheduler/prompts.ts``
     - ``goal``
   * - ``workflow.scheduler.planner.metric``
     - Workflow exploration planner: metric
     - ``core/src/workflow/scheduler/prompts.ts``
     - ``metric``
   * - ``workflow.scheduler.planner.nodes``
     - Workflow exploration planner: existing nodes
     - ``core/src/workflow/scheduler/prompts.ts``
     - ``nodes``
   * - ``workflow.scheduler.planner.no-nodes``
     - Workflow exploration planner: no nodes
     - ``core/src/workflow/scheduler/prompts.ts``
     - None
   * - ``command.workflow``
     - Built-in /workflow command
     - ``bootstrap/src/builtin-workflow-command.ts``
     - ``skillName``
   * - ``workflow.ask.quality-standard``
     - Dynamic workflow ask: quality standard
     - ``bootstrap/src/app/workflow-ask-epilogue.ts``
     - ``schemaFieldNotes``
   * - ``workflow.ask.quality-standard.evidence``
     - Dynamic workflow ask: evidence field note
     - ``bootstrap/src/app/workflow-ask-epilogue.ts``
     - None
   * - ``workflow.ask.quality-standard.confidence``
     - Dynamic workflow ask: confidence field note
     - ``bootstrap/src/app/workflow-ask-epilogue.ts``
     - None
   * - ``workflow.ask.schema-epilogue``
     - Dynamic workflow ask: schema epilogue
     - ``bootstrap/src/app/workflow-driver-helpers.ts``
     - ``schema``
   * - ``workflow.ask.typed-tool-epilogue``
     - Dynamic workflow ask: typed tool epilogue
     - ``bootstrap/src/app/workflow-driver-helpers.ts``
     - None
   * - ``workflow.ask.nudge``
     - Dynamic workflow ask: submit nudge
     - ``bootstrap/src/app/workflow-driver-helpers.ts``
     - None
   * - ``workflow.ask.transient-continue``
     - Dynamic workflow ask: continue after a transient failure
     - ``bootstrap/src/app/workflow-driver-helpers.ts``
     - None
   * - ``workflow.escalation.no-active-ask``
     - Escalation without an active ask
     - ``bootstrap/src/app/workflow-driver-escalation.ts``
     - None
   * - ``workflow.escalation.budget-exhausted``
     - Escalation budget exhausted
     - ``bootstrap/src/app/workflow-driver-helpers.ts``, ``bootstrap/src/app/workflow-driver-escalation.ts``
     - ``maxEscalations``
   * - ``workflow.submit.no-active-ask``
     - submit\_result without an active ask
     - ``bootstrap/src/app/workflow-driver-submit-bridge.ts``
     - None
   * - ``workflow.submit.untyped-ask``
     - submit\_result on an untyped ask
     - ``bootstrap/src/app/workflow-driver-submit-bridge.ts``
     - None
   * - ``workflow.submit.superseded``
     - submit\_result superseded
     - ``bootstrap/src/app/workflow-driver-submit-bridge.ts``
     - None
   * - ``workflow.web-search.budget-exhausted``
     - WebSearch budget exhausted
     - ``bootstrap/src/app/workflow-driver-web-search-budget.ts``
     - ``limit``
   * - ``workflow.question.already-resolved``
     - Workflow question already answered
     - ``bootstrap/src/app/workflow-escalation-registry.ts``
     - ``questionId``
   * - ``workflow.question.run-not-in-flight``
     - Workflow question no longer awaited
     - ``bootstrap/src/app/workflow-escalation-registry.ts``
     - ``questionId``
   * - ``workflow.question.unknown``
     - Unknown workflow question
     - ``bootstrap/src/app/workflow-escalation-registry.ts``
     - ``questionId``
   * - ``workflow.script.skills``
     - Script workflow: skills hint
     - ``bootstrap/src/app/script-workflow-utils.ts``
     - ``skills``
   * - ``workflow.script.structured-output``
     - Script workflow: structured output
     - ``bootstrap/src/app/script-workflow-utils.ts``
     - ``schema``

Tool descriptions
-----------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``mcp.unavailable.not-configured``
     - MCP tool unavailable: no server
     - ``core/src/mcp/runtime/session.ts``
     - None
   * - ``mcp.unavailable.disabled``
     - MCP tool unavailable: server disabled
     - ``core/src/mcp/runtime/session.ts``
     - ``name``
   * - ``mcp.unavailable.needs-auth``
     - MCP tool unavailable: authorization needed
     - ``core/src/mcp/runtime/session.ts``
     - ``name``
   * - ``mcp.unavailable.pending``
     - MCP tool unavailable: server connecting
     - ``core/src/mcp/runtime/session.ts``
     - ``name``
   * - ``mcp.unavailable.connected``
     - MCP tool unavailable: not offered
     - ``core/src/mcp/runtime/session.ts``
     - ``name``
   * - ``mcp.unavailable.disconnected``
     - MCP tool unavailable: server disconnected
     - ``core/src/mcp/runtime/session.ts``
     - ``name``
   * - ``tool-result.provider-interrupted``
     - Server-side tool interrupted
     - ``core/src/runtime/provider-tool-rounds/cards.ts``
     - None
   * - ``tool.bash``
     - Bash tool description
     - ``core/src/tool/handlers/bash-prompt.ts``, ``core/src/tool/handlers/bash.ts``
     - ``avoidCommands``, ``defaultTimeoutMs``, ``maxTimeoutMs``, ``foregroundSleepMinSeconds``
   * - ``tool.read``
     - Read tool description
     - ``core/src/tool/handlers/read.ts``
     - ``defaultMaxLines``
   * - ``tool.read.pdf``
     - Read tool PDF sentence
     - ``core/src/tool/handlers/read-pdf.ts``
     - None
   * - ``tool.write``
     - Write tool description
     - ``core/src/tool/handlers/write.ts``
     - None
   * - ``tool.edit``
     - Edit tool description
     - ``core/src/tool/handlers/edit.ts``
     - None
   * - ``tool.apply-patch``
     - ApplyPatch tool description
     - ``core/src/tool/handlers/apply-patch.ts``
     - None
   * - ``tool.apply-patch.instructions``
     - ApplyPatch usage instructions
     - ``core/src/tool/handlers/apply-patch.ts``
     - None
   * - ``tool.glob``
     - Glob tool description
     - ``core/src/tool/handlers/glob.ts``
     - None
   * - ``tool.grep``
     - Grep tool description
     - ``core/src/tool/handlers/grep.ts``
     - None
   * - ``tool.webfetch``
     - WebFetch tool description
     - ``core/src/tool/handlers/webfetch.ts``
     - None
   * - ``tool.webfetch.extraction``
     - WebFetch extraction prompt
     - ``core/src/tool/handlers/webfetch-processing.ts``
     - ``content``, ``prompt``
   * - ``tool.websearch``
     - WebSearch tool description
     - ``core/src/tool/handlers/websearch.ts``
     - None
   * - ``tool.websearch.native-tool``
     - WebSearch provider-native tool description
     - ``core/src/tool/handlers/websearch.ts``
     - None
   * - ``tool.websearch.search-system``
     - WebSearch search request system prompt
     - ``core/src/tool/handlers/websearch.ts``
     - None
   * - ``tool.websearch.search-request``
     - WebSearch search request
     - ``core/src/tool/handlers/websearch.ts``
     - ``query``
   * - ``tool.agent``
     - Agent tool description
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.agent.background-always``
     - Agent tool background line
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.agent.background-optional``
     - Agent tool run\_in\_background line
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.agent.workflow-routing``
     - Agent tool workflow routing line
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.task.alias``
     - Task alias note
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.todo-read``
     - TodoRead tool description
     - ``core/src/tool/handlers/todo.ts``
     - None
   * - ``tool.todo-write``
     - TodoWrite tool description
     - ``core/src/tool/handlers/todo.ts``
     - None
   * - ``tool.skill``
     - Skill tool description
     - ``core/src/tool/handlers/skill.ts``
     - None
   * - ``tool.tool-search``
     - ToolSearch tool description
     - ``core/src/tool/handlers/tool-search.ts``, ``core/src/tool/search/description.ts``
     - None
   * - ``tool.tool-search.local``
     - LocalToolSearch tool description
     - ``core/src/tool/search/description.ts``, ``core/src/tool/search/exposure.ts``
     - None
   * - ``tool.deferred-tool-call``
     - DeferredToolCall tool description
     - ``core/src/tool/handlers/deferred-tool-call.ts``
     - None
   * - ``tool.ask-user-question``
     - AskUserQuestion tool description
     - ``core/src/tool/handlers/ask-user-question.ts``
     - None
   * - ``tool.enter-plan-mode``
     - EnterPlanMode tool description
     - ``core/src/tool/handlers/plan-mode-prompts.ts``, ``core/src/tool/handlers/plan-mode.ts``
     - ``explorationTools``
   * - ``tool.exit-plan-mode``
     - ExitPlanMode tool description
     - ``core/src/tool/handlers/plan-mode-prompts.ts``, ``core/src/tool/handlers/plan-mode.ts``
     - None
   * - ``tool.create-workflow``
     - CreateWorkflow tool description
     - ``core/src/tool/handlers/create-workflow-description.ts``, ``core/src/tool/handlers/create-workflow.ts``
     - ``skillName``
   * - ``tool.amend-workflow``
     - AmendWorkflow tool description
     - ``core/src/tool/handlers/amend-workflow-description.ts``, ``core/src/tool/handlers/amend-workflow.ts``
     - ``skillName``
   * - ``tool.fill-workflow-hole``
     - FillWorkflowHole tool description
     - ``core/src/tool/handlers/fill-workflow-hole-description.ts``, ``core/src/tool/handlers/fill-workflow-hole.ts``
     - ``skillName``
   * - ``tool.eval-workflow-snippet``
     - EvalWorkflowSnippet tool description
     - ``core/src/tool/handlers/eval-workflow-snippet-description.ts``, ``core/src/tool/handlers/eval-workflow-snippet.ts``
     - ``skillName``
   * - ``tool.save-workflow``
     - SaveWorkflow tool description
     - ``core/src/tool/handlers/save-workflow-description.ts``, ``core/src/tool/handlers/save-workflow.ts``
     - ``skillName``
   * - ``tool.list-saved-workflows``
     - ListSavedWorkflows tool description
     - ``core/src/tool/handlers/list-saved-workflows.ts``
     - ``projectWorkflowDir``
   * - ``tool.workflow-runs.steering``
     - Workflow run introspection guidance
     - ``core/src/tool/handlers/workflow-run-introspection.ts``, ``core/src/tool/handlers/list-workflow-runs.ts``, ``core/src/tool/handlers/get-workflow-run.ts``
     - None
   * - ``tool.list-workflow-runs``
     - ListWorkflowRuns tool description
     - ``core/src/tool/handlers/list-workflow-runs.ts``
     - ``runIntrospectionSteering``
   * - ``tool.get-workflow-run``
     - GetWorkflowRun tool description
     - ``core/src/tool/handlers/get-workflow-run.ts``
     - ``runIntrospectionSteering``
   * - ``tool.resume-workflow-run``
     - ResumeWorkflowRun tool description
     - ``core/src/tool/handlers/resume-workflow-run.ts``
     - None
   * - ``tool.resolve-workflow-question``
     - ResolveWorkflowQuestion tool description
     - ``core/src/tool/handlers/resolve-workflow-question.ts``
     - None
   * - ``tool.list-models``
     - ListModels tool description
     - ``core/src/tool/handlers/list-models.ts``
     - None
   * - ``tool.escalate``
     - escalate tool description
     - ``core/src/tool/handlers/escalate.ts``
     - None
   * - ``tool.submit-result.typed``
     - submit\_result description (typed)
     - ``core/src/tool/handlers/submit-result.ts``
     - None
   * - ``tool.submit-result.generic``
     - submit\_result description (generic)
     - ``core/src/tool/handlers/submit-result.ts``
     - None
   * - ``tool.respond-to-coordinator``
     - RespondToCoordinator tool description
     - ``core/src/tool/handlers/respond-to-coordinator.ts``
     - None
   * - ``tool.respond-to-coordinator.instructions``
     - RespondToCoordinator usage instructions
     - ``core/src/tool/handlers/respond-to-coordinator.ts``
     - None
   * - ``tool.workflow``
     - Workflow tool description
     - ``core/src/tool/handlers/workflow-description.ts``, ``core/src/tool/handlers/workflow.ts``
     - None
   * - ``tool.send-message``
     - SendMessage tool description
     - ``core/src/tool/handlers/send-message.ts``
     - None
   * - ``tool.task-output``
     - TaskOutput tool description
     - ``contracts/src/tools/task-output.ts``, ``core/src/tool/handlers/task-output.ts``
     - None
   * - ``tool.task-stop``
     - TaskStop tool description
     - ``core/src/tool/handlers/task-stop.ts``
     - None
   * - ``tool.task-stop.not-found``
     - TaskStop lookup failure guidance
     - ``core/src/tool/handlers/task-stop.ts``
     - None
   * - ``tool.cron-create``
     - CronCreate tool description
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-create.instructions``
     - CronCreate usage instructions
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-list``
     - CronList tool description
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-update``
     - CronUpdate tool description
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-update.instructions``
     - CronUpdate usage instructions
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-delete``
     - CronDelete tool description
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-pause-self``
     - CronPauseSelf tool description
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.cron-pause-self.instructions``
     - CronPauseSelf usage instructions
     - ``core/src/tool/handlers/cron.ts``
     - None
   * - ``tool.search-plugins``
     - SearchPlugins tool description
     - ``core/src/tool/handlers/plugin-discovery.ts``
     - None
   * - ``tool.search-plugins.instructions``
     - SearchPlugins usage instructions
     - ``core/src/tool/handlers/plugin-discovery.ts``
     - None
   * - ``tool.suggest-plugin-install``
     - SuggestPluginInstall tool description
     - ``core/src/tool/handlers/plugin-discovery.ts``
     - None
   * - ``tool.suggest-plugin-install.instructions``
     - SuggestPluginInstall usage instructions
     - ``core/src/tool/handlers/plugin-discovery.ts``
     - None
   * - ``tool.read-topic-resource``
     - ReadTopicResource tool description
     - ``core/src/tool/handlers/read-topic-resource.ts``
     - None
   * - ``tool.read-topic-resource.instructions``
     - ReadTopicResource usage instructions
     - ``core/src/tool/handlers/read-topic-resource.ts``
     - None
   * - ``tool.reply-to-channel``
     - ReplyToChannel tool description
     - ``core/src/tool/handlers/reply-to-channel.ts``
     - None
   * - ``tool.goal-read``
     - GoalRead tool description
     - ``core/src/tool/handlers/target.ts``
     - None
   * - ``tool.wait-for-mcp-servers``
     - WaitForMcpServers tool description
     - ``core/src/tool/handlers/wait-for-mcp-servers.ts``
     - None
   * - ``tool.js``
     - js tool description
     - ``core/src/tool/handlers/node-repl.ts``
     - None
   * - ``tool.js.browser-use``
     - js tool browser instructions
     - ``core/src/tool/handlers/node-repl.ts``
     - None
   * - ``tool.session-control.list-sessions-cli``
     - ListSessions description (CLI)
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.list-sessions-app``
     - ListSessions description (App)
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.read-session``
     - ReadSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.create-session``
     - CreateSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.fork-session``
     - ForkSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.send-to-session``
     - SendToSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.wait-sessions``
     - WaitSessions description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.interrupt-session``
     - InterruptSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.rename-session``
     - RenameSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.list-projects``
     - ListProjects description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.open-session``
     - OpenSession description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.set-session-archived``
     - SetSessionArchived description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.set-session-pinned``
     - SetSessionPinned description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.list-computers``
     - ListComputers description
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.instructions``
     - Session control usage instructions
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.retry``
     - Session control retry instruction
     - ``core/src/tool/session-control/index.ts``
     - None
   * - ``tool.session-control.unsettled``
     - Session control unsettled request
     - ``core/src/tool/session-control/index.ts``
     - ``requestId``
   * - ``tool.tool-search.no-match``
     - ToolSearch: no match
     - ``core/src/tool/handlers/tool-search.ts``
     - None
   * - ``tool.tool-search.miss``
     - ToolSearch: no match with MCP status
     - ``core/src/tool/search/mcp-diagnostics.ts``
     - None
   * - ``tool.tool-search.miss-pending``
     - ToolSearch: servers still connecting
     - ``core/src/tool/search/mcp-diagnostics.ts``
     - ``servers``
   * - ``tool.tool-search.miss-failed``
     - ToolSearch: servers failed to connect
     - ``core/src/tool/search/mcp-diagnostics.ts``
     - ``failures``
   * - ``tool.skill.workflow-deferred``
     - Workflow skill loaded before activation
     - ``core/src/tool/handlers/skill.ts``
     - None
   * - ``tool.skill.workflow-deferred-subagent``
     - Workflow skill loaded in a child session
     - ``core/src/tool/handlers/skill.ts``
     - None
   * - ``tool.agent.handback-frame``
     - Subagent hand-back frame
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.agent.partial-output``
     - Subagent partial output note
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.agent.empty-report``
     - Subagent empty report
     - ``core/src/tool/handlers/agent.ts``
     - None
   * - ``tool.agent.continuation``
     - Subagent continuation line
     - ``core/src/tool/handlers/agent.ts``
     - ``agentId``
   * - ``tool.persisted-output``
     - Persisted output notice
     - ``core/src/tool/result-persistence-format.ts``
     - ``originalSize``, ``persistedPath``, ``previewSize``
   * - ``tool.exit-plan-mode.denied``
     - Plan not approved
     - ``core/src/tool/executor/turn-control.ts``
     - None
   * - ``tool.create-workflow.denied``
     - Workflow run not approved
     - ``core/src/tool/executor/turn-control.ts``
     - None
   * - ``tool.cron-create.limit``
     - Automation limit reached
     - ``core/src/tool/executor/turn-control.ts``
     - None
   * - ``tool.hook-rewrite-invalid``
     - Invalid hook rewrite note
     - ``core/src/tool/executor/validation.ts``
     - None
   * - ``permission.denied-by-user``
     - Permission denied by the user
     - ``bootstrap/src/permission-options.ts``, ``bootstrap/src/anet-one-protocol/interaction-broker.ts``
     - None
   * - ``permission.denied-by-user.feedback``
     - Permission denied with user feedback
     - ``bootstrap/src/permission-options.ts``
     - ``denial``, ``feedback``
   * - ``adapter.media.frame-reference-unavailable``
     - Frame reference without a raster
     - ``adapters/src/model/tool-result-media-projection.ts``
     - None
   * - ``adapter.bash.output-lost-disk-full``
     - Bash output lost: disk full
     - ``adapters/src/exec/bash-file-output.ts``
     - ``outputDirectory``, ``availableMegabytes``
   * - ``adapter.bash.output-lost-inodes``
     - Bash output lost: no inodes
     - ``adapters/src/exec/bash-file-output.ts``
     - ``outputDirectory``, ``freeInodes``
   * - ``plugin-discovery.not-discoverable``
     - Plugin not in the official catalog
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.skipped-before``
     - Plugin skipped earlier
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.refresh-failed``
     - Marketplace refresh failed
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.absent``
     - Plugin absent from the catalog
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.already-enabled``
     - Plugin already enabled
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.user-skipped``
     - Installation skipped by the user
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.forced-refresh-failed``
     - Refresh after confirmation failed
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.no-longer-available``
     - Plugin no longer available
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.state-changed``
     - Plugin state changed during confirmation
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.install-failed``
     - Plugin installation failed
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.ready``
     - Plugin ready
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.disabled``
     - Plugin installed but disabled
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.needs-configuration``
     - Plugin needs configuration
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.installed``
     - Plugin installed
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``plugin-discovery.installed-unverified``
     - Plugin installed, capability not verified
     - ``bootstrap/src/plugin-discovery/port.ts``
     - None
   * - ``browser.iab.visibility``
     - In-app browser: visibility capability
     - ``desktop/src/host/browserControlMainBridge.ts``
     - None

Compaction and summaries
------------------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``compaction.prompt``
     - Compaction summary request
     - ``core/src/compact/prompt.ts``, ``core/src/runtime/methods/compact-active.ts``
     - ``additionalInstructions``
   * - ``compaction.prompt.additional-instructions``
     - Compaction: additional instructions
     - ``core/src/compact/prompt.ts``
     - ``instructions``
   * - ``compaction.summary-message``
     - Compaction summary message
     - ``core/src/compact/prompt.ts``, ``core/src/runtime/methods/compact-active.ts``
     - ``summary``
   * - ``compaction.summary-message.transcript``
     - Compaction summary: transcript
     - ``core/src/compact/prompt.ts``
     - ``transcriptPath``
   * - ``compaction.summary-message.repl-cleared``
     - Compaction summary: REPL state cleared
     - ``core/src/compact/prompt.ts``
     - None
   * - ``compaction.summary-message.continue``
     - Compaction summary: continue without asking
     - ``core/src/compact/prompt.ts``
     - None
   * - ``compaction.summary-message.preserved``
     - Compaction summary: preserved messages
     - ``core/src/compact/prompt.ts``
     - None
   * - ``compaction.restored-file.too-large``
     - Compaction: file too large to restore
     - ``core/src/runtime/helpers/compact-post-reminders.ts``
     - ``filePath``
   * - ``compaction.task-status.agent-running``
     - Compaction: background agent running
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - ``description``, ``id``, ``progressHint``
   * - ``compaction.task-status.agent-progress``
     - Compaction: ask a running agent for progress
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - None
   * - ``compaction.task-status.agent-stopped``
     - Compaction: background agent stopped
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - ``description``, ``id``
   * - ``compaction.task-status.agent-ended``
     - Compaction: background agent ended
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - ``id``, ``status``, ``description``, ``delta``, ``retrieveHint``
   * - ``compaction.task-status.agent-retrieve``
     - Compaction: retrieve an ended agent's result
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - None
   * - ``compaction.task-status.shell-running``
     - Compaction: background shell running
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - ``id``, ``description``, ``command``, ``outputHint``
   * - ``compaction.task-status.shell-command``
     - Compaction: background shell command
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - ``command``
   * - ``compaction.task-status.shell-output``
     - Compaction: background shell output
     - ``core/src/runtime/helpers/compact-task-status.ts``
     - ``path``

Memory
------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``memory.extraction``
     - Memory extraction
     - ``core/src/memory/extraction.ts``
     - ``messageCount``, ``existingMemories``
   * - ``memory.extraction.existing-files``
     - Memory extraction: existing files
     - ``core/src/memory/extraction.ts``
     - ``manifest``
   * - ``memory.dream``
     - Memory consolidation (dream)
     - ``core/src/memory/dream.ts``, ``core/src/runtime/helpers/project-memory-dream.ts``
     - ``memoryRoot``, ``transcriptRoot``, ``sessionCount``, ``sessionList``
   * - ``memory.selector``
     - Memory recall selector
     - ``core/src/memory/recall/selector.ts``
     - None
   * - ``memory.selector.manifest``
     - Memory recall selector: available memories
     - ``core/src/memory/recall/manifest.ts``
     - ``manifest``
   * - ``memory.selector.query``
     - Memory recall selector: query
     - ``core/src/memory/recall/selector.ts``
     - ``query``
   * - ``memory.recall``
     - Recalled memories
     - ``core/src/memory/recall/content.ts``
     - None
   * - ``memory.recall.header``
     - Recalled memory header
     - ``core/src/memory/recall/content.ts``
     - ``filePath``
   * - ``memory.recall.stale``
     - Recalled memory age
     - ``core/src/memory/recall/content.ts``
     - ``days``
   * - ``memory.recall.truncated``
     - Recalled memory truncated
     - ``core/src/memory/recall/content.ts``
     - ``limit``, ``filePath``
   * - ``memory.index.truncated``
     - Memory index truncated
     - ``core/src/memory/index-content.ts``
     - ``size``, ``omitted``
   * - ``memory.dream.updated``
     - Memory consolidation finished
     - ``core/src/runtime/helpers/project-memory-dream.ts``
     - ``summary``
   * - ``memory.dream.files-changed``
     - Memory consolidation: files changed
     - ``core/src/runtime/helpers/project-memory-dream.ts``
     - ``paths``
   * - ``memory.dream.stale-copy``
     - Memory consolidation: stale loaded copy
     - ``core/src/runtime/helpers/project-memory-dream.ts``
     - ``paths``
   * - ``subagent.persistent-memory``
     - Subagent persistent memory
     - ``core/src/subagent/persistent-memory-prompt.ts``
     - ``memoryRoot``, ``scopeGuidance``, ``memoryIndex``
   * - ``subagent.persistent-memory.scope-user``
     - Subagent persistent memory: user scope
     - ``core/src/subagent/persistent-memory-prompt.ts``
     - None
   * - ``subagent.persistent-memory.scope-project``
     - Subagent persistent memory: project scope
     - ``core/src/subagent/persistent-memory-prompt.ts``
     - None
   * - ``subagent.persistent-memory.scope-local``
     - Subagent persistent memory: local scope
     - ``core/src/subagent/persistent-memory-prompt.ts``
     - None
   * - ``subagent.persistent-memory.empty-index``
     - Subagent persistent memory: empty index
     - ``core/src/subagent/persistent-memory-prompt.ts``
     - None

Titles and generated text
-------------------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``utility.title``
     - Session title
     - ``core/src/runtime/methods/title-generation-sidecar.ts``, ``core/src/runtime/methods/session-title.ts``, ``core/src/runtime/methods/goal-summary-title.ts``
     - ``languageRule``
   * - ``utility.title.language-default``
     - Session title: user's language
     - ``core/src/runtime/methods/title-generation-sidecar.ts``
     - None
   * - ``utility.title.language``
     - Session title: reply language
     - ``core/src/runtime/methods/title-generation-sidecar.ts``
     - ``language``
   * - ``command.init``
     - Built-in /init command
     - ``bootstrap/src/builtin-prompt-command.ts``
     - ``workingDirectory``, ``targetPath``, ``anetOneInstructionPath``, ``agentsInstructionPath``, ``additionalInstructions``
   * - ``command.init.additional-instructions``
     - /init: additional user instructions
     - ``bootstrap/src/builtin-prompt-command.ts``
     - ``instructions``
   * - ``command.skill``
     - /skill command
     - ``cli/src/command-center/slash-commands.ts``
     - ``skillName``, ``request``
   * - ``command.skill.request``
     - /skill: user request
     - ``cli/src/command-center/slash-commands.ts``
     - ``task``
   * - ``command.skill.no-request``
     - /skill: no request
     - ``cli/src/command-center/slash-commands.ts``
     - None
   * - ``command.custom.header``
     - Custom command preamble
     - ``cli/src/custom-command-expand.ts``, ``contracts/src/commands/index.ts``
     - ``name``, ``scope``, ``source``
   * - ``command.custom.skills``
     - Custom command: required skills
     - ``cli/src/custom-command-expand.ts``, ``contracts/src/commands/index.ts``
     - ``skills``
   * - ``command.custom.arguments``
     - Custom command: user arguments
     - ``cli/src/custom-command-expand.ts``
     - ``arguments``

Desktop and services
--------------------

.. list-table::
   :header-rows: 1
   :widths: 26 24 32 18

   * - Id
     - Title
     - Where used
     - Placeholders
   * - ``desktop.browser-context``
     - In-app browser state
     - ``core/src/runtime/helpers/conversation.ts``
     - ``tabCount``, ``tabLabel``, ``details``, ``input``
   * - ``desktop.browser-context.current-url``
     - In-app browser state: current URL
     - ``core/src/runtime/helpers/conversation.ts``
     - ``url``
   * - ``desktop.browser-context.design-mode``
     - In-app browser state: design mode
     - ``core/src/runtime/helpers/conversation.ts``
     - None
   * - ``desktop.gen-ui-state.framing``
     - Generated view state framing
     - ``core/src/agent/message-history.ts``
     - None
   * - ``desktop.commit-message``
     - Git commit message
     - ``services/src/git/gitCommitMessageGenerator.ts``
     - ``branchName``, ``language``, ``conversationContext``, ``changedFiles``, ``diffExcerpts``
   * - ``desktop.commit-message.no-diff``
     - Git commit message: no diff
     - ``services/src/git/gitCommitMessageGenerator.ts``
     - None
   * - ``bot.topic-history.background-notice``
     - Bot topic history: background notice
     - ``services/src/bots/topicHistoryAttachment.ts``
     - None
   * - ``bot.topic-history.resource-instructions``
     - Bot topic history: reading resources
     - ``services/src/bots/topicHistoryAttachment.ts``
     - None

.. END PROMPT INVENTORY

Outside the registry
====================

Some text that reaches a model is not in the registry. Each group states why.

Files that can already be edited
--------------------------------

* Skills, plugin commands and agents, output styles, custom commands and
  instruction files such as ``AGENTS.md`` are files that loaders read. The
  bundled skills are shown read-only on the page (`Bundled skills`_).
* The documentation of the built-in browser automation API
  (``core/src/browser-client/documentation.ts``) is read from the
  documentation files that ship with the browser API; only a fallback for
  missing files is in code.

Text that code reads back
-------------------------

An edit to these texts would break the code that recognises them, or the
framing that tells the model which text is data:

* markers matched in the conversation: the retry marker of a compaction
  request that was too long, the launch receipt of a background agent
  (matched by its prefix and its ``output_file:`` line), the placeholder that
  the Read tool returns for an unchanged file (compared for equality), the
  truncation marker and the ``<persisted-output>`` tags of large tool
  results, and the retired clauses of stored system prompts;
* structural markup: the ``<system-reminder>``, ``<task-notification>``,
  ``<workflow-*>`` and ``<untrusted_gen_ui_state>`` tags, the labels of
  instruction files and environment updates, the line format of the skill
  listing, the Read frames that restore files after compaction, and the
  headings of attachments.

Text built for each call
------------------------

* Tool results and errors built from run-time facts: the results of Write,
  Edit, Read and Bash, the results and errors of WebFetch and WebSearch, the
  formats of workflow run introspection and task output, the
  ``<skill_content>`` wrapper, the errors of the file, PDF, process, browser,
  HTTP and MCP adapters, and the diagnostics of dynamic workflows.
* The descriptions of tool parameters in the JSON schemas of the tool
  contracts.
* Short values that are filled into placeholders, such as durations, counts,
  lists of names and fallback names like *the provider*.
* The connectivity request sent when a model connection is tested, which is
  kept minimal on purpose.
* Texts that are not sent to a model: the capability and permission reason of
  a tool, its search hint and the message shown when a call is cancelled.

Other processes
---------------

* The contract of the ``js`` tool in ``node-repl-host``, which runs as a
  separate MCP process whose bundle may import only the browser-use part of
  the shared package.
* The tool descriptions of the Android emulator, iOS simulator and Office
  runtime plugins, whose MCP servers are separate plugin processes without the
  shared package.

Text built in the window
------------------------

The composer adds text to a user message from what the user selected in the
window: code comments, web page elements, presentation elements, plugin
interface context and follow-ups, the launch text of saved workflows, the
conversation context of a commit, suggested prompts, automations created
through a conversation and the trial prompts of the plugin store. This text
is part of the user's message and is built in the renderer, which has no
override source.

Not yet registered
------------------

These short texts reach the model and are not yet in the registry:

* agent: the goal restored on resume, the notices of background tasks that
  ended while the agent was not running, the note on omitted media, the result
  of a tool call interrupted before a resume, the session mailbox, the notes of
  MCP image normalisation, the plan mode notice of the session mode port (the
  same text as the plan mode tool), the notices of dynamic workflow run
  settings and of the workflow life cycle, the result of a foreground-only
  subagent, goal completion verification, stream recovery, and the suffixes
  for unknown tools;
* tools: the background notices of Bash, the launch receipts of workflow
  runs, the refusals of the workflow skill gate and of missing capabilities,
  the message of a cancelled batch, and the truncation markers of computer
  use results;
* platform: the hand-off text for shell steps in custom commands, the denials
  of AskUserQuestion, the errors of channel replies, of the script workflow
  tool port, of MCP application tools and of automations, the attachment lines
  of bot conversations, and the error hints of the desktop browser tools.
