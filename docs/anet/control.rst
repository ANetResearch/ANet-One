====================
Security and control
====================

ANet One applies a set of protections while it runs agents, opens files,
renders generated pages, writes logs and installs updates. Each protection is
a switch in Settings > Security and control. Every switch is on for new
installations and after an upgrade, and each can be turned off. The master
switch *Full control* turns all of them off at once.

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

A phone in remote control shows the page read-only, with a note that the
settings can be changed only in the desktop application. The restriction does
not depend on the phone: the Host gives the phone's attachment a settings
service that refuses any change to ``protections`` with the error code
``protections.read-only``, so the settings file is not written. Other settings
that the phone may change are passed through unchanged.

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
