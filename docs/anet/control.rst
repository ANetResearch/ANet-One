====================
Security and control
====================

ANet One applies a set of protections while it runs agents, opens files,
renders generated pages, writes logs and installs updates. Each protection is
a switch in Settings > Security and control. Every switch is on for new
installations and after an upgrade, and each can be turned off. The master
switch *Full control* turns all of them off at once.

The same page holds the switches for the records that ANet One keeps on this
computer, such as log files and usage records (`Records on this computer`_).
Every record switch is off for new installations and after the upgrade to
this version. The conversation log store of the task list is the one
local copy that is on by default, at the owner's request; its limit is set in
Settings > ANet > Sharing (:doc:`tasks`). How the agents ask the owner, and
what each answer allows, is described in `Requests and approvals`_.

The settings apply to this computer: the desktop application, its Host
process, and the command-line agents that the desktop application starts. They
are stored in ``setting.json`` in the data directory, and a change takes
effect in every open window, and in the agents those windows started, without
a restart.

Full control
============

*Full control* (zh-CN 完全由我控制) is the first row of the page.

* Turning it on opens a confirmation dialog that lists every protection that
  is currently on. The protections are turned off only after the dialog is
  confirmed; Cancel leaves everything unchanged. If no protection is on, no
  dialog is shown.
* While it is on, every protection is off, the individual switches are shown
  off and cannot be changed, and the page states that full control is on.
* Turning it off restores each protection to its own switch. Full control
  never changes the individual switches; a protection that was off before
  full control was turned on remains off afterwards.

Protections
===========

Each row of the page states what the protection does and what changes when it
is off. The setting key is the field under ``protections`` in
``setting.json``; every key defaults to ``true``.

.. list-table::
   :header-rows: 1
   :widths: 24 22 54

   * - Switch
     - Setting key
     - Effect when off
   * - Permission prompts
     - ``permissionPrompts``
     - Tools run without asking for approval in every permission mode.
   * - Risk classification
     - ``riskConfirmation``
     - No command is rated high risk or needs an additional confirmation.
   * - Configuration protection
     - ``configurationProtection``
     - Changes to the settings and configuration of ANet One are treated
       like changes to any other file outside the workspace.
   * - Phone approval of high-risk requests
     - ``remoteHighRiskApproval``
     - A phone in remote control can allow high-risk requests.
   * - Private-network protection
     - ``privateNetworkGuard``
     - Web fetch can reach local, private and metadata addresses.
   * - Untrusted-content framing
     - ``promptInjectionFraming``
     - Content from other agents, notifications and generated pages reaches
       the model without the untrusted-content notices.
   * - Generated-page and plugin isolation
     - ``contentIsolation``
     - Generated pages and plugin views can load external resources and use
       the network.
   * - Secret redaction
     - ``secretRedaction``
     - Logs, diagnostics, the model I/O record and exported logs keep secrets
       as written.
   * - Confirmation before publishing
     - ``shareConfirmation``
     - A shared conversation is published without the privacy confirmation.
   * - Update verification
     - ``updateVerification``
     - An update that fails verification can be installed after a dialog
       that states the failure.
   * - Repetition guard
     - ``repetitionGuard``
     - Looping replies run to the end; no repetition reminders are added.
   * - Confirmation before opening executable files
     - ``executableOpenConfirmation``
     - Files that the system runs as programs or scripts open without
       confirmation.

Permission prompts
------------------

The agent asks for approval according to the permission mode chosen for the
conversation: *Ask before changes*, *Edit automatically*, *Autonomous mode* or
*Full access*. *Full access* does not ask for ordinary tools, but still asks
for workflow tools that always require approval. With the switch off, no tool
asks in any mode; this is the *Never ask* state. Two behaviours remain: *Plan
mode* still refuses tools that change files, and questions that the agent asks
the user still wait for an answer.

Risk classification
-------------------

With the switch on:

* in *Autonomous mode*, a command that matches the dangerous-command rules,
  such as a forced recursive deletion, needs a separate approval;
* in *Ask before changes*, a tool rated high or critical risk asks for
  approval because of its rating, in addition to the rules on side effects;
* a Git command run in a repository folder whose ``.git`` directory is not
  trusted is not treated as read-only;
* a request forwarded to ANet Inbox for a destructive, outbound or privileged
  command is rated high risk, so that allowing it needs a second
  confirmation on the device that answers.

With the switch off, none of these ratings apply and requests are rated at
most medium risk. Permission prompts are governed separately by the switch
above.

Configuration protection
------------------------

The switches on this page, the credentials and the other settings of ANet One
are files in the user's profile. An agent that is permitted to change files
outside its workspace could otherwise change them, and so turn its own
protections off. With the switch on, a change to the following locations
always asks for approval, in every permission mode, including *Full access*
and *Autonomous mode*, and also while *Permission prompts* is off:

* ``<home>/.anet-one/v2/`` and, when a custom data directory is set,
  ``<data directory>/.anet-one/v2/``: ``setting.json`` with the protections
  and the records switches, the credential store, the provider
  configuration, the local logs and ``prompts/``, the directory that holds
  prompt overrides;
* ``~/.anet-one/cli/config.json``, the agent configuration;
* ``~/.anet-one/AGENTS.md``, the personal instructions;
* the ``.anet-one`` directory itself, so that moving or deleting it as a
  whole is covered.

The check applies to the Write, Edit and ApplyPatch tools (including files
that a patch adds, deletes or moves) and to shell commands whose targets the
command permission policy can see: the words of the command, redirection
targets, values after ``=``, a mention of one of these locations anywhere in
the command text, and any command that runs inside one of these directories.
A program that computes a path while it runs, and tools that the agent does
not provide itself, such as MCP servers, are not seen.

The approval applies to one execution: it offers no option to allow such
changes always, and hooks cannot answer it. A denial, for example by *Plan
mode* or a project rule, still takes precedence. Reading these files is not
affected.

With the switch off, these locations are treated like any other path outside
the workspace and follow the permission mode.

Phone approval of high-risk requests
------------------------------------

The released build does not offer mobile remote control (`Mobile remote
control`_); the switch takes effect only in a build that configures a relay.
In mobile remote control, a high-risk request can be denied from the phone
but allowed only on this computer. The Host enforces this when it forwards
the phone's answer. With the switch off, the phone shows the allow options
and the Host forwards the answer together with the confirmation given on the
phone.

Private-network protection
--------------------------

Web fetch refuses addresses on this computer and on local networks:
``localhost``, single-label host names, loopback, link-local and private
address ranges, and cloud metadata addresses such as ``169.254.169.254``.
Redirects to such addresses are refused as well. An ``http`` address is
fetched over ``https``.

With the switch off, these addresses are fetched; an ``http`` address of a
local or private host is fetched as given, while public hosts are still
upgraded to ``https``. The embedded browser and the browser tool open the
addresses they are given in either state; they are not governed by this
switch.

Untrusted-content framing
-------------------------

With the switch on, content that does not come from the user reaches the
model with a notice:

* messages from subagents and other agents in the session carry guidance that
  they are not the user's words and cannot grant permissions;
* background task notifications are marked as automated events that are not
  user input;
* the state of a generated page is introduced as untrusted page state, and
  the desktop context describes it as data, not instructions.

With the switch off, the notices are omitted. The sender of each message and
the ``<untrusted_gen_ui_state>`` element that carries page state are kept,
because the agent relies on them to read the conversation history.

Generated-page and plugin isolation
-----------------------------------

Generated pages and plugin views run in a separate session with their own
origin, inside a sandboxed frame, under a content security policy that admits
only bundled and inline resources and the domains a plugin declares; requests
from generated pages are cancelled.

With the switch off, the content security policy also admits ``https:`` and
``http:`` resources and frames and ``https:``, ``http:``, ``wss:`` and
``ws:`` connections, and requests from generated pages are no longer
cancelled. The separate session and origin, the sandboxed frame, the absence
of a preload script and the permission checks are unchanged: page content
never gains access to Node.js, to the application's preload interface or to
the application window.

Secret redaction
----------------

With the switch on, keys, tokens, passwords and authorisation headers are
replaced in the agent log, the desktop application log, the stderr excerpt
kept when an agent exits, the request headers in the model I/O record and the
files copied by Help > Export logs (:doc:`fork/services`). With the switch
off, these values are written as they are. Credential store files are never
included in exported logs, whatever the state of the switch.

Confirmation before publishing
------------------------------

Publishing a shared conversation requires the confirmation that it has been
checked for private information. With the switch off, the confirmation is not
shown and publishing does not wait for it. The publishing request still
carries the time of publishing in the confirmation field that the share
service requires.

Update verification
-------------------

With the switch on, an update is installed only when the update feed gives a
checksum for its file and, on Windows, when the installer has a valid
digital signature. An update that fails either check is not installed.

With the switch off, such an update is still offered and downloaded. Before it
is installed, a warning dialog states which check failed (no checksum, an
invalid signature, or a signature that could not be checked) and the version
concerned. *Cancel* is the default button; the update is installed only when
*Install anyway* is chosen. If the switch is turned on again before the
update is installed, an update downloaded without a checksum is not
installed.

Two checks are not governed by the switch: the updater library discards a
download that does not match the checksum given for it, and on macOS the
operating system verifies the signature of the update.

Repetition guard
----------------

With the switch on, a streamed reply that falls into a repetition loop is
stopped and requested again, and the agent is reminded when it repeats the
same tool call, receives the same result again or makes an unusually large
number of tool calls in one turn. With the switch off, replies run to the end
and no such reminder is added.

Confirmation before opening executable files
--------------------------------------------

Before a file that the operating system would run as a program or script is
opened from the application, a dialog asks for confirmation; *Cancel* is the
default. With the switch off, such files open without the dialog.

Requests and approvals
======================

An agent that needs the owner sends a request: an approval to allow an
action, a question, or a plan to accept before work starts. A request belongs
to its task and is shown in two places at once: at the end of the task's
conversation, and in *Needs you* in the sidebar. Answering it in either place
removes it from both. A request that no task claims, such as a question of an
agent of ANet Inbox without a task, is shown only in *Needs you*. The number
beside *Needs you*, which is also the badge of the Dock, the taskbar and the
tray, counts the open requests the owner can answer on this computer
(:doc:`task-states`).

The actions an approval offers on this computer depend on the agent that
asks:

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Request
     - Actions on this computer
   * - Approval of ANet One's own agent
     - *Allow* and *Deny*. Where the request allows a lasting rule, *Always
       allow in this project* (or *Always allow this command* for a shell
       command) is offered as well; such a rule applies to later tasks of the
       same project, not only to this task.
   * - Approval of an agent of ANet Inbox
     - One button for each option of the request, for example *Allow* and
       *Deny*. The check box *Allow for the rest of this task* appears where
       the request offers this scope and is below high risk; later requests
       of the same kind in this task are then allowed without asking. *Allow
       for this session* appears for requests of Claude Code sessions
       (:doc:`tasks`). Both are offered only on this computer.

High-risk requests
------------------

A request is rated high risk by `Risk classification`_ (for ANet One's own
agent) or by ANet Inbox (for other agents). On this computer, allowing a
high-risk request of ANet Inbox asks again in the dialog *Allow a high-risk
request*; only *Allow once* in that dialog allows it, and *Allow for the
rest of this task* is never offered for it. In ANet Hi, a high-risk approval
offers only *Hold to allow* and *Deny*: one hold of 0.6 seconds allows it
once, and releasing the button earlier allows nothing. Further limits apply
away from this computer:

* an ANet Card can allow requests up to medium risk; a high-risk request can
  only be declined on a card;
* a request of another person's computer can be allowed only once and only at
  low risk (:doc:`computers`);
* in mobile remote control, a high-risk request can only be denied from the
  phone while *Phone approval of high-risk requests* is on (`Phone approval
  of high-risk requests`_).

The first valid answer to arrive takes effect: an answer given on a device
withdraws the request from this computer, and an answer given here withdraws
it from the devices. An expired request counts as declined.

Records on this computer
========================

The section *Records on this computer* (zh-CN 本机记录) below the protections
holds one switch for each record that ANet One can keep on this computer.
Every switch is off for new installations, and the upgrade to this version
turns every switch off once (see `Upgrade`_). A record is kept only while its
switch is on. The page states that the switches do not affect conversations,
settings, credentials or paired devices: these are the data the application
needs to work, not records. *Full control* does not change these switches.

The conversation log store of the task list is not one of these
switches. It is on by default, at the owner's explicit request, with a limit
of 100 MB, and is set in Settings > ANet > Sharing > *Conversation log storage*,
where *Off* stops it and deletes the stored logs. It holds the conversation
logs of this computer and of the owner's other computers in
``<home>/.anet-one/v2/anet-inbox/conversation-logs.sqlite``, readable by the
owner's account only, and never sends them anywhere (:doc:`tasks`).

The setting key is the field under ``records`` in ``setting.json``; every key
defaults to ``false``.

.. list-table::
   :header-rows: 1
   :widths: 22 16 30 32

   * - Switch
     - Setting key
     - Written by and where
     - Effect when off
   * - Application and agent log files
     - ``logFiles``
     - The desktop application, its Host and extension processes (relayed
       through the main process), the agents it starts and the local core:
       ``<data directory>/v2/logs/``, ``~/.anet-one/cli/log/``,
       ``~/Library/Logs/ANet One/local-core.log`` (macOS),
       ``~/.anet-one/v2/skills-audit.log`` and
       ``<data directory>/v2/extensions/audit/``.
     - Nothing is written to these files; Help > Export logs is unavailable.
   * - Usage records
     - ``usageRecords``
     - The agent: the tables ``model_usage``, ``turn_usage`` and
       ``tool_usage`` of its session database.
     - Nothing is recorded; the Usage page shows an empty state with this
       switch.
   * - Model input and output record
     - ``modelIo``
     - The agent: ``model-io-*.jsonl`` in ``~/.anet-one/cli/rollout/``
       (``cli/debug/`` in development builds).
     - Model requests and responses are not saved; the model trajectory view
       has nothing to show.
   * - Session debug snapshots
     - ``debugSnapshots``
     - The agent, in memory only, for the developer tools of a conversation.
     - Nothing is kept; the snapshots held so far are discarded.

Application and agent log files
-------------------------------

With the switch off, the desktop main process writes no log file and creates
no log directory. The Host and the extension process write their output
through the main process, so they write none either. The agent started by
the desktop application writes no log file, and the local core's LaunchAgent
sends its standard output and standard error to ``/dev/null`` (see `The local
core`_). The skill activation log and the extension activity log
(``skills-audit.log`` and ``extensions/audit/``) are log files as well and are
not written; the recent activity of an extension is therefore not listed while
the switch is off. A fatal error may still write one short line to the
standard error output of a process; nothing reads that output into a file.

Help > Export logs is available only while the switch is on. With the switch
off, the item in the application menu and the window menus is disabled and
states in one sentence that log files are off; the export itself
refuses with the error code ``log-files-off``, which the start-up error page
shows as the same sentence.

Usage records
-------------

With the switch on, the agent records each model request, turn and tool call
with its token counts and duration. The Usage page and the token totals in the
summary of a task are read from these records. With the switch off, nothing is
recorded, and the Usage page shows an empty state with the switch, so that the
records can be turned on there. Usage that occurred while the switch was off
is never shown.

Model input and output record
-----------------------------

This switch replaces the earlier *Record model I/O* switch in Behavior and
tools (``modelIoRecordingEnabled``), which the upgrade removes. With the
switch on, the agent saves model requests and responses for the model
trajectory view, applying *Secret redaction*; older files are removed
automatically. Development builds follow the switch as well, and tests never
write the record.

Session debug snapshots
-----------------------

With the switch on, the agent keeps the network status, timing and cache
figures of recent model requests of each conversation in memory, for the
developer tools of the conversation. The snapshots are never written to disk.
With the switch off, the agent keeps none, drops those it holds, and the
developer tools state that the snapshots are off.

Turning a switch off
--------------------

Turning off a switch whose record is kept on disk opens one confirmation with
three choices: *Cancel*, *Turn off and keep* and *Turn off and delete*. The
switch is saved first, then the deletion runs, so nothing recorded later is
left behind. The deletion covers only that switch's data:

* Log files: the ``.log`` files in the desktop log directory, the
  ``anet-one-*.jsonl`` files in the agent log directory, the local core's log
  file, ``skills-audit.log`` and the dated files in ``extensions/audit/``.
* Usage records: the rows of ``model_usage``, ``turn_usage`` and
  ``tool_usage``; the sessions in the same database are kept.
* Model input and output record: the ``model-io-*.jsonl`` files.

Session debug snapshots exist only in memory and are discarded when the
switch is turned off, so that switch asks nothing. Deletion is available only
in the desktop application; elsewhere the dialog offers *Turn off* alone.

Removed records
---------------

The following were removed outright and have no switch:

* the start-up timing lines of the desktop main process and of the agent;
* the per-request ``x-request-id`` header sent to model providers and to
  configured services; a local identifier may appear only in local logs while
  log files are on, and it is never sent;
* the periodic sampling of free disk space during start-up. The Resource
  Manager remains; it reads the process table only while its window asks.

The local core
--------------

ANet One writes the per-user LaunchAgent ``chat.anet.one.core`` on macOS
(:doc:`fork/services`). With log files on, its ``StandardErrorPath`` is
``~/Library/Logs/ANet One/local-core.log``. With log files off, both
``StandardOutPath`` and ``StandardErrorPath`` are ``/dev/null``, and the log
directory is not created. When the switch changes, ANet One rewrites the
LaunchAgent without reloading it, so the running core is not interrupted; the
new output paths apply from the next time launchd loads the agent, at the
latest at the next login. A LaunchAgent that belongs to another copy of ANet
One is left unchanged.

Upgrade
-------

Upgrading from an earlier version turns every record off once: the settings
service sets ``records`` to every switch off, removes
``modelIoRecordingEnabled`` and stores ``recordsOffMigrationVersion: 1``.
The step runs only when the marker is absent, so a switch turned on later is
never reset. Until the settings service has written the file, the main
process reads the switches as off, so nothing is logged during the first
start of the new version.

The command-line agent
======================

The agent reads no switches of its own. When the desktop application starts
an agent, it sends the effective state of every protection with the protocol
request ``workspace/updateProtections`` before the agent is reported ready,
and again whenever a switch changes. The agent applies the state to every
conversation it runs, including its subagents. A protection that the
request does not name is on, and until the first request arrives every
protection is on.

Agents on remote hosts (SSH hosts, WSL, containers and standalone servers)
do not receive the switches and keep every protection on.

The record switches travel the same way, with the request
``workspace/updateRecords``. Until the first request arrives, the agent
records nothing: it writes no log file, no usage record and no model input and
output record, and keeps no debug snapshot. Agents on remote hosts receive no
record switches and therefore record nothing on this computer's behalf.

An agent started from a terminal (any command other than ``app-server`` and
``agent-server``) reads the record switches from ``~/.anet-one/v2/setting.json``
when ANet One has stored settings for the user, with the same upgrade rule as
the desktop application. Without that file it keeps its own log file, as
before, and records nothing else.

The standalone agent started from a terminal has no switches for these
protections and keeps them on. It already provides the following equivalents,
set in ``~/.anet-one/cli/config.json`` or on the command line:

.. list-table::
   :header-rows: 1
   :widths: 28 72

   * - Protection
     - Equivalent in the standalone agent
   * - Permission prompts
     - ``--mode yolo`` or ``permission.mode: "yolo"`` (*Full access*), which
       still asks for workflow tools that always require approval.
   * - Risk classification
     - ``permission.autoApproveHighRisk: true`` stops the high-risk prompt in
       ``build`` mode; critical-risk tools still ask.
   * - Repetition guard
     - ``modelAnomalyGuard.repetitionLoopMaxResends: 0`` turns off the loop
       detection; ``modelAnomalyGuard.repeatedToolResultWarningThreshold: 0``
       turns off the repeated-result reminder.

The other protections have no equivalent in the standalone agent.

Mobile remote control
=====================

The released build of ANet One does not offer mobile remote control: it
configures no relay and has no pairing method for phones
(:doc:`fork/services`). On the phone, ANet Hi receives and answers the
requests that ANet Inbox routes to the owner's phones.

The Host enforces the following for a phone's attachment in any build. A
phone in remote control would show the page read-only, with a note that the
settings can be changed only in the desktop application. The restriction does
not depend on the phone: the Host gives the phone's attachment a settings
service that refuses any change to ``protections`` with the error code
``protections.read-only``, so the settings file is not written. The record
switches follow the same rule: a change to ``records`` is refused with the
error code ``records.read-only``, and deleting recorded data has no channel on
the phone at all. The limit of the conversation log store follows it as well,
since a smaller limit or *Off* deletes stored logs: a change to
``anetInboxLogStoreLimitMb`` is refused with the error code
``log-store.read-only``. Other settings that the phone may change are passed
through unchanged.

Stored settings
===============

The switches are stored under one key of ``setting.json``:

.. code-block:: json

   {
     "protections": {
       "fullControl": false,
       "permissionPrompts": true,
       "riskConfirmation": true,
       "configurationProtection": true,
       "remoteHighRiskApproval": true,
       "privateNetworkGuard": true,
       "promptInjectionFraming": true,
       "contentIsolation": true,
       "secretRedaction": true,
       "shareConfirmation": true,
       "updateVerification": true,
       "repetitionGuard": true,
       "executableOpenConfirmation": true
     }
   }

* A missing key, as after an upgrade from an earlier version, means every
  protection on and full control off.
* A missing field means that protection on; unknown fields are ignored.
* A value that cannot be read means every protection on, without affecting the
  other settings.
* A change always writes the complete object, so that a change to one switch
  cannot reset the others.

Earlier versions ignore the key, so a settings file written by this version
remains readable by them. If an earlier version rewrites the file without the
key, every protection is on again after the next upgrade.

The record switches are stored under ``records``, with the marker of the
one-time upgrade step:

.. code-block:: json

   {
     "records": {
       "logFiles": false,
       "usageRecords": false,
       "modelIo": false,
       "debugSnapshots": false
     },
     "recordsOffMigrationVersion": 1
   }

* Without the marker, the settings service turns every record off, removes
  ``modelIoRecordingEnabled`` and writes the marker (`Upgrade`_).
* With the marker, a missing field means that record off, unknown fields are
  ignored, and a value that cannot be read means every record off, without
  affecting the other settings.
* A change always writes the complete object.

Earlier versions ignore both keys and read model input and output recording
as off, because ``modelIoRecordingEnabled`` is gone. If an earlier version
rewrites the file without the keys, the next start of this version turns every
record off again.

What is not a switch
====================

The following are part of the application's integrity and are not governed by
any switch:

* the allowlists of the IPC and RPC channels between the renderer, the Host
  and the main process, including the channels published to a phone;
* the validation that keeps internal file access inside its directory;
* the isolation of the preload script from page content, and the separate
  session, origin and sandboxed frame of generated pages and plugin views;
* the checksum comparison of the updater library and the operating system's
  signature check of macOS updates;
* the exclusion of credential store files from exported logs.

The switches are stored in a file that belongs to the user. Any program that
runs as the same user can change that file. *Configuration protection* makes
an agent ask before it changes the file, but it does not restrict other
programs, nor an agent while that switch is off.
