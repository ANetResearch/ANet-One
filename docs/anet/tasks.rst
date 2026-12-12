=================
Tasks and routing
=================

ANet One works with ANet Inbox, the resident program that links the agents on
a computer to the owner's devices: ANet Card, phones and other computers. With
ANet Inbox 0.2.0, which ANet One carries, every agent's work appears as a
task, and the owner decides through a routing policy which devices learn of
it. This page describes how ANet One takes part in that arrangement:

* ANet One's own sessions become tasks of ANet Inbox (`Sessions as tasks`_);
* the ANet page shows the tasks of every agent, groups the turns of Claude
  Code sessions, answers their requests and edits the routing policy
  (`The Tasks section`_, `Claude Code sessions`_, `Answering requests`_,
  `The Routing tab`_);
* the Components section connects Claude Code to ANet Inbox
  (`Agent connections`_);
* system notifications report other agents' requests (`Notifications`_).

Every behaviour on this page is a switch of the owner, and ANet One collects
nothing: it keeps no record of tasks, answers or notifications. ANet Inbox
holds the tasks and the policy on this computer; ANet One reads them while the
page is open.

Settings
========

Three switches in Settings > General control the link to ANet Inbox. Each is
on by default and has no effect while ANet Inbox is absent.

.. list-table::
   :header-rows: 1
   :widths: 34 26 40

   * - Switch
     - Setting key
     - Effect
   * - Offer permission requests to my devices through ANet Inbox
     - ``anetInboxPermissionBridgeEnabled``
     - Tool permission requests of ANet One's sessions are also offered to
       the paired devices; the first answer applies.
   * - Route this computer's sessions through ANet Inbox
     - ``anetInboxTaskRoutingEnabled``
     - ANet One's sessions become tasks, as described in
       `Sessions as tasks`_.
   * - Notify about other agents' requests
     - ``anetInboxNotificationsEnabled``
     - New requests and failed tasks of other agents raise a system
       notification (`Notifications`_).

Sessions as tasks
=================

While task routing is on, each session of ANet One that starts to run is
registered with ANet Inbox as a provisional task. The devices see it only once
it has run for 60 seconds or asks the owner a decision; a shorter run leaves
no trace on them.

.. list-table::
   :header-rows: 1
   :widths: 36 64

   * - When
     - What ANet Inbox receives
   * - A session starts to run
     - A provisional task: the agent *ANet One*, the session title (at most
       120 bytes) and the workspace folder's name as its thread.
   * - The session asks a question
     - A request of the task with the question, its options and free text of
       up to 500 bytes; several questions become one request with up to four
       questions.
   * - The session asks for approval of its plan
     - A plan approval of the task with the plan text (at most 4096 bytes).
   * - The session needs the owner in another way
     - A notice that the session needs attention on the computer, with the
       title only.
   * - The session's plan advances
     - A milestone, at most every 30 seconds while the task is visible.
   * - The session ends
     - The result: done or failed with a preview of the last answer, or
       cancelled when the run was stopped.

* Every question and plan approval of every session is routed. ANet One's
  sessions count as away from the computer for ANet Inbox, so that the
  owner's rule for questions decides where they appear.
* The first answer applies. An answer from a device reaches the session
  exactly as an answer in the conversation would; an answer given in ANet One
  withdraws the request from the devices.
* Milestones go to phones and computers. Whether a card learns of a task is
  decided by ANet Inbox's own rules and the routing policy.
* A message from a device enters the session as the owner's input; while the
  session runs, it waits in the queue. Cancelling the task on a device stops
  the run.
* Permission requests keep their own path, the permission bridge, and now
  name the task they belong to.

The session is never delayed by ANet Inbox. Every call runs beside the
session; when ANet Inbox is stopped, ANet One makes no connection and writes
no log entry, and the conversation behaves exactly as without it. An ANet
Inbox that predates tasks (0.1.0) receives nothing from the router.

The Tasks section
=================

The Overview of the ANet page lists the tasks of every agent on this
computer: ANet One's sessions, Claude Code, MCP clients, the command line and
scheduled runs. Tasks that wait for the owner come first, then running and
queued tasks, then the most recently ended ones. Each row states the status
in words and by shape (queued, running, waiting, done, failed, cancelled), the
title, the agent and application, the current step of the agent's plan and
the time of the last change.

Opening a task shows:

* its timeline: the agent's messages, the owner's messages, and every request
  with its outcome;
* its open requests, each with its answer form;
* a message box for the owner's message to the agent;
* *Cancel task*, after a confirmation;
* *Start the held messages as a new task*, when messages were held for a task
  that has ended;
* *Open conversation*, for a session of ANet One on this computer.

The tasks of other computers that this computer has joined are listed in the
same section, with a filter by computer; :doc:`computers` describes them.

Claude Code sessions
====================

With an ANet Inbox that implements contract 1.2, every turn of a Claude Code
session is a task of one *session*, and the Tasks section groups the turns of
each session into one row. ANet One reads the sessions of this computer every
five seconds and those of each of the owner's other computers every 30
seconds, and again when ANet Inbox signals a change, while the page is open.
Sessions of the last seven days are listed, including turns too short to have
alerted a device. Tasks of other applications, and every task of an ANet Inbox
without sessions, are listed as before.

A session row states:

* the title: the first line of the first prompt the owner typed;
* the computer and the directory the session works in;
* the status: *Working*, *Waiting for you*, *Idle* (the last turn has ended
  and the session is still open), *Ended*, or *<computer> not reachable since
  <time>* when the computer did not answer the last reading;
* the tool now running while the session works (for example ``Bash: go test
  ./...``), otherwise a preview of the last reply;
* the time of the last change.

Opening a session shows two views.

Turns
    Each turn, newest first: its number, its status, the owner's prompt (or
    the title of a turn that the agent's environment started, such as a
    finished background task), its milestones, the tool now running and its
    result. Open requests of the turn appear with their answer forms.
    *Details* opens the turn as a task, with its whole conversation and
    *Cancel task*. *Show earlier turns* reads older turns.

Conversation
    The compact transcript: the owner's prompts, Claude's replies, one line
    per tool call with its status, and short notes for events such as a
    finished background task. Expanding a tool line reads its input, or for
    edits the change as a diff, and its output where ANet Inbox shares it.
    Work of subagents is folded under the line of the task that started it.
    The view reads the newest entries when it is opened, earlier entries when
    the owner scrolls to the top, and new entries every three seconds (six for
    another computer) while the session works and the window is visible.
    Nothing is read in the background.

ANet Inbox reads the transcript from Claude Code's own transcript file at the
time of the request, masks it with its redaction rules and keeps no copy. The
switch ``transcripts`` is off by default; while it is off, the view states so
in one line, with the command that turns it on, to be run on the computer of
the session::

    anet-inbox policy set transcripts compact

Tool output is shared only while the switch ``transcripts_tool_output`` is
also on. ANet One keeps what it has read in memory while the page is open and
never writes it to disk; when a computer cannot be reached, the view shows
what was read before, with its time.

The message box of a session sends a message to the running turn while the
session works or waits. When the last turn has ended, a message waits for the
session's next turn at the terminal. If the session's computer allows it (the
switch ``resume`` of its ANet Inbox, off by default) and no terminal holds the
session, the box offers *Continue on <computer>* instead: ANet Inbox then runs
the next turn of the same session in the background with the owner's prompt,
and the turn's requests reach the owner's devices like any other. ANet Inbox
refuses when the switch is off, when a terminal still holds the session, or
when it no longer knows the session; the reason is stated in one line.

Answering requests
==================

Each request has the answer form of its kind, in Pending approvals and in the
task's detail.

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Request
     - Answer
   * - Approval or confirmation
     - One button per option. *Allow for this task* appears where the
       request offers it, below high risk, on the computer only. *Allow for
       this session* appears where the request of a Claude Code session
       offers it, at medium risk at most, on the computer only: ANet Inbox
       then allows the same tool, or for a shell command the same command,
       for the rest of that session without asking.
   * - Question
     - One option, free text, or both, as the request allows.
   * - Multiple choice
     - The number of options the request allows, and free text where
       allowed.
   * - Several questions
     - One answer per question, each an option or free text.
   * - Plan approval
     - *Approve plan* or *Keep planning*, with the plan text.
   * - Request of an MCP server
     - Free text or *Decline*.

Free text is counted in bytes against the limit the request states. Declining
is always possible. Allowing a high-risk request asks for a second
confirmation.

The Routing tab
===============

The Routing tab of the ANet page edits the owner's routing policy, which ANet
Inbox stores and applies to every agent.

Devices
    For each kind of message (decisions, the start and end of tasks,
    progress, conversation) whether cards, phones and computers receive it.
    Devices with their own switches, set in ANet Inbox, are counted.

Agent rules
    Rules by conversation thread, in order; the first rule that matches
    applies, and an asterisk matches any characters. A rule sets whether the
    agent is routed, where approvals and questions go (always, when away from
    the computer, never), how much progress is sent (milestones, all steps,
    off) and whether cards show task titles. A new rule is added before the
    rule ``*``.

Applications
    Claude Code, ANet One, MCP, the command line and the scheduler; an
    application that is switched off sends nothing to the devices.

Quiet hours
    For each class of device, the hours without alerts in this computer's
    time zone, and whether requests are held until the hours end, delivered
    without an alert or delivered as usual. A card shows a request without
    an alert from firmware 0.6.0; a card with earlier firmware receives such
    requests when the quiet hours end. From firmware 0.6.0 a card also
    answers a question that accepts free text by voice: the owner holds A,
    speaks, and the card sends the transcript as the answer.

Rate
    The interval between progress messages per class of device, and the
    number of messages a card receives per hour. Requests are never held
    back.

Other
    Waking phones for waiting requests, follow-up tasks for messages to ended
    tasks, masking secrets, and the thresholds for showing short sessions,
    for alerting a card when a long task ends, and for counting the owner as
    away.

Retention
    How long ANet Inbox keeps messages, ended tasks and the audit trail on
    this computer.

*Save* sends only the changed values; values that ANet Inbox would refuse are
named before saving. *Discard changes* returns to the stored policy. *Restore
defaults* returns every switch, rule and value to the defaults of ANet Inbox,
after a confirmation.

Agent connections
=================

The Components section of the ANet page has an *Agent connections* card for
Claude Code on this computer. ANet Inbox reports the state: where Claude Code
is installed and its version, the settings file, the installed hooks and the
registration of the ANet Inbox MCP server.

.. list-table::
   :header-rows: 1
   :widths: 34 66

   * - Switch
     - Effect
   * - Decisions on the paired devices
     - Permission requests, questions and plan approvals of Claude Code go
       to the paired devices. Without an answer, Claude Code asks at the
       terminal. (Hook profile ``decisions``.)
   * - Progress and messages
     - Each turn of a Claude Code session becomes a task with its milestones
       and result, and the owner's messages reach the session. (Hook
       profiles ``progress`` and ``messages``.)
   * - Tools for the agent
     - Registers the ANet Inbox MCP server for Claude Code, for every
       project.

These connections change Claude Code's settings, so they are never installed
automatically. Turning a switch on or off, or choosing *Update hooks* or
*Update MCP registration*, first asks ANet Inbox to plan the change without
making it. One confirmation then lists exactly that plan: the file that
changes, whether a copy of it is kept, every entry removed and added with its
event, profile, time limit and command, and every command run. All other
entries and settings of the file are kept. The change is made only after the
confirmation; if the files changed in the meantime, nothing is applied and the
new plan is shown for confirmation.

ANet One runs ANet Inbox's own commands for this and never edits Claude Code's
files itself. The same changes can be made at a terminal with
``anet-inbox hooks install claude`` and ``anet-inbox mcp install claude``.

Notifications
=============

While no ANet One window is in front, a new request or a failed task of
another agent raises a system notification. Requests of ANet One's own
sessions do not, because ANet One already notifies for them in the
conversation. A notification states only the agent, the computer of an
upstream ANet Inbox, and a summary of the request of at most 120 characters;
it never contains details, previews, commands or paths.

Clicking the notification opens the ANet page. A request that belongs to a
task on this computer opens the task with the request and its answer form;
any other request is shown in Pending approvals.

Notifications follow both the switch *Notify about other agents' requests*
and the general switch for task notifications.

Mobile remote control
=====================

A phone in remote control shows the Tasks section and the Routing tab, with
these limits.

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Action
     - On the phone
   * - Read tasks, send messages, cancel tasks
     - Allowed.
   * - Answer a request below high risk
     - Allowed, once; *Allow for this task* and *Allow for this session* are
       not offered.
   * - Read sessions and their transcripts, continue a session
     - Allowed.
   * - Answer a high-risk request
     - Deny only, unless *Phone approval of high-risk requests* is turned
       off in Settings > Security and control (:doc:`control`).
   * - Change the routing policy
     - Not allowed; the tab is shown for reference.
   * - Agent connections
     - Not offered.
   * - Other computers and collaborators
     - Read-only, with the tasks of other computers readable and
       answerable (:doc:`computers`).

The phone's answers are marked as coming from a remote surface, so that ANet
Inbox applies its own limits to them as well.

With ANet Inbox 0.1.0 or stopped
================================

ANet Inbox 0.1.0 predates tasks. With it, the Tasks section and the Routing
tab state that the installed ANet Inbox does not offer them, Pending approvals
and the permission bridge work as before, the router sends nothing, and
Agent connections reports ANet Inbox as too old. ANet One replaces 0.1.0 with
0.2.0 at its first start while automatic installation is on.

When ANet Inbox is stopped, the ANet page says so and offers *Check again*;
sessions, windows and conversations are not delayed.
