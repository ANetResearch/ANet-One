=================
Tasks and routing
=================

ANet One works with ANet Inbox, the resident program that links the agents on
a computer to the owner's devices: ANet Card, phones and other computers.
Every conversation is a task, and every agent's work appears as a task as
well; the owner decides through a delivery policy which devices learn of it.
The vocabulary and the state rules are defined in :doc:`task-states`. This
page describes the task list, Needs you and the task screen, and how ANet One
takes part in that arrangement:

* the sidebar holds one list of the tasks of this computer and of the owner's
  other computers (`The task list`_);
* *Needs you* collects every request that waits for the owner, with one count
  (`Needs you`_);
* every task, of this computer or of another one, opens as the same task
  screen (`The task screen`_, `Claude Code sessions`_, `Answering
  requests`_);
* ANet One's own tasks become tasks of ANet Inbox (`Sessions as tasks`_);
* everything that an agent or another computer writes is shown as Markdown,
  within fixed limits (`Markdown`_);
* a local store keeps the conversation logs readable at once and while a
  computer cannot be reached (`Conversation log store`_);
* Settings > ANet > Delivery edits the delivery policy (`Delivery`_);
* Settings > ANet > Components connects Claude Code to ANet Inbox
  (`Agent connections`_);
* system notifications report requests, failed tasks and finished tasks
  (`Notifications`_).

Every behaviour on this page is a switch of the owner. ANet Inbox holds the
tasks and the policy on this computer, and ANet One keeps no record of tasks,
answers or notifications. The one exception is the conversation log store,
which the owner asked to have on by default: it keeps a local copy of the
conversation logs, never sends it anywhere, and is turned off by setting its
limit to *Off*. The other records that ANet One can keep on this computer,
such as log files and usage records, remain off by default
(:doc:`control`).

Settings
========

Settings > ANet > Sharing holds three settings that control the link to ANet
Inbox, and Settings > Notifications holds the switch for the notifications of
other computers. Each has no effect while ANet Inbox is absent, and the pages
of the ANet group are listed only while ANet Inbox exists. The switches are on
by default; the conversation log store is on with a limit of 100 MB.

.. list-table::
   :header-rows: 1
   :widths: 34 26 40

   * - Switch
     - Setting key
     - Effect
   * - Offer permission requests to my devices through ANet (Sharing)
     - ``anetInboxPermissionBridgeEnabled``
     - Approvals of ANet One's tasks are also offered to the paired devices;
       the first answer applies.
   * - Route this computer's tasks through ANet (Sharing)
     - ``anetInboxTaskRoutingEnabled``
     - ANet One's tasks become tasks of ANet Inbox, as described in
       `Sessions as tasks`_.
   * - Requests and failures of other computers (Notifications)
     - ``anetInboxNotificationsEnabled``
     - New requests and failed tasks of other computers and agents raise a
       system notification (`Notifications`_).
   * - Conversation log storage (Sharing)
     - ``anetInboxLogStoreLimitMb``
     - The size limit of the local copy of conversation logs in MB: *Off*
       (0), 50, 100 (the default), 250, 500 or 1024. *Off* stops the store
       and its background synchronisation and deletes the stored logs
       (`Conversation log store`_).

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

The task list
=============

*Tasks* in the sidebar is one list of the tasks of this computer and of the
owner's other computers. Agents are not entries of their own: subagents,
workflow agents and agents that work for a task on another computer are
subtasks, shown inside their parent task. The list merges its sources so that
each task is one row:

* a task of ANet One that ANet Inbox also knows is listed once, as the task of
  ANet One;
* the turns of one session reported by ANet Inbox are one row;
* a request that no task claims is not a row; it is listed in `Needs you`_;
* a subtask is never a row; its requests are listed under its parent, as
  "<parent> › <subtask>".

*View options* (the filter button beside the heading) group the list:

State (the default)
    *Working* holds every task in the Needs you or Working state, newest
    activity first, and is never shortened. *Recent* holds the Done and Failed
    tasks of the last seven days, newest first; *Show earlier tasks* adds the
    next 50 older tasks. Pinned tasks come first within their group.

Project
    One section per project, and *No project* for tasks without a folder.
    Within a section, working tasks come first. The project actions stay in
    this view.

Task group
    The grouped view, offered only while a task group exists.

Computer
    A filter for *All computers*, *This computer* or one computer, offered only
    with two or more computers.

Each row shows:

* the state icon of the four states (:doc:`task-states`);
* the title, bold with a small dot while the task is unread;
* the time of the last activity;
* the place and the project, "<place> · <project>". The place is shown only
  when the owner has two or more computers; a task without a folder shows
  *No project*. Then one detail, in this order: the number of requests, the
  number of subtasks working, the step of the plan, or *Can continue* for a
  Failed task.

A row of another computer opens that task's screen in the main area; a row of
this computer opens the task. The task menu opens from *More* on the row or
with a right click. An empty list reads "No tasks yet."

Needs you
=========

*Needs you* is always present in the sidebar. Its number is the number of
open requests the owner can answer on this computer: the approvals and
questions of the tasks of this computer that are not archived, plus the
requests of ANet that are open and have not expired. A request that ANet One
offered to the paired devices through the permission bridge is counted once.
The same number is the badge of the Dock (macOS), the overlay of the taskbar
(Windows) and the first item of the tray (Windows and Linux); unread tasks are
never counted. At zero the label is muted and no number is shown. The
shortcut :kbd:`Ctrl+Shift+T` (:kbd:`Cmd+Shift+T` on macOS) opens it, and can
be changed in Settings > Keyboard shortcuts.

Below the entry, up to five rows list the oldest requests: one row for each
task with open requests (its title, the kind of its oldest request, and a
number when it has more than one) and one row for each request no task
claims. When more rows exist, the last line reads "All requests (<n>)".

The view lists one card per request, oldest first. A card names the kind and
the task (or the agent of a request no task claims), the age and the place.

* A request from ANet Inbox (another computer, or an agent of ANet Inbox) is
  answered on the card, with the answer forms of `Answering requests`_.
* A request of a task of this computer shows its kind, the tool and *Open
  task*, which opens the task with the request in view; it is answered
  there, below the conversation.
* After an answer the card reads "Answered." for two seconds and leaves. An
  answer that ANet Inbox refuses leaves the card in place with the error.
* With no request, the view reads "Nothing needs you."

On a computer without ANet Inbox, *Needs you* lists the requests of this
computer's tasks only.

The task screen
===============

Every task opens as the same screen, with the same parts in the same order:

Header
    The title (a double click renames a task of this computer), the place
    line "<place> · <project> · <state>", the side pane button and the task
    menu. With Coding tools on, the editor buttons, the terminal and the
    branch menu follow the title.

Conversation
    The owner's messages and the agent's replies. A finished turn is folded
    into one sentence, such as "Read 12 files, searched the web 4 times"; its
    final reply stays visible. The running turn shows its current activity.

Requests
    Below the conversation, the open requests of the task, with their
    actions (`Answering requests`_).

Status
    Above the message field, the subtasks, the steps of the plan and the
    changed files, each shown only when it has content.

Queue
    Each message waiting for the task, with *Edit* and *Cancel*. After
    *Stop*, the line reads "Paused until a message is sent."

Message field
    One button at the end: with text it sends; while the task works and the
    field is empty, it stops the task. When the agent runtime of this
    computer reads new messages at its next step, a message sent while the
    task works is followed by the line "Will be read at the next step.", and
    the menu *More send options* beside the button offers *Stop and send*,
    which stops the running turn and sends the message at once. Otherwise a
    message sent while the task works waits in the queue.

The task menu holds the same items in the header and on the row: *Pin* or
*Unpin*, *Rename…*, *Mark as unread* (Done or Failed), *Share…* (with a share
service), *Stop* (Working) and *Archive*. *Archive* offers *Undo* for eight
seconds and asks for confirmation only when the task has uncommitted changes
in a Git repository. When ANet Inbox on this computer can delegate tasks,
the header menu adds *Move to another computer…*: it asks for one of the
owner's computers that accepts tasks from this computer and for what that
computer should do, and sends the task there. With Agent details on, the menu
adds *Copy task ID*, *Open model settings* and *Restart*; with Coding tools
on, the paths and *View model trajectory*. An item a task cannot support is
absent.

A task of another computer opens in the same place. Its message field appears
when that computer accepts a message to the task or allows it to continue;
otherwise the line "Messages to this task are not allowed from this computer."
takes its place. Its open requests follow the conversation. When the computer
does not share the conversation, the screen shows the task's prompt, steps
and result with the line "The full conversation is not shared with this
computer." and the command that shares it; otherwise the transcript is shown
in the screen.

Claude Code sessions
====================

With an ANet Inbox that implements contract 1.2, every turn of a Claude Code
session is a task of one *session*, and the task list groups the turns
of each session into one row. ANet One reads the sessions of this computer
every five seconds and those of each of the owner's other computers every 30
seconds, and again when ANet Inbox signals a change, while the window is
visible. The stored copy (`Conversation log store`_) is shown first, so the list
appears at once.
Sessions of the last seven days are listed, including turns too short to have
alerted a device. Tasks of other applications, and every task of an ANet Inbox
without sessions, are listed as before.

A session row states:

* the title: the first line of the first prompt the owner typed;
* the place and the project the session works in;
* the state: *Needs you* while the session waits or lists an open request,
  *Working* while it works, *Failed* when it ended with an error or was
  cancelled, and *Done* when it is idle or ended normally; a computer that did
  not answer the last reading is shown as *Not responding*;
* the time of the last change.

A session opens as a task screen (`The task screen`_), from top to bottom:

Conversation
    The compact transcript: the owner's prompts, Claude's replies, one line
    per tool call with its status, and short notes for events such as a
    finished background task. Each turn begins with a header that states its
    number, its status, its start and its milestones; *Details* in the header
    opens the turn as a task, with its whole timeline and *Cancel task*, and
    a back action returns to the session. Expanding a tool line shows its
    input, or for edits the change as a diff, and its output where ANet Inbox
    shares it, as code blocks. Work of subtasks is folded under the line of
    the task that started it. When the transcript cannot be read, each turn
    is shown with its header, the owner's prompt and its result instead.

Requests
    The session's requests that wait for the owner, at the end of the
    conversation, each with its answer form.

Message box
    At the bottom (see below).

The view shows the stored entries at once and then reads the entries that
followed the last stored one, up to five pages; when more remain, it reads
the newest page instead. Earlier entries come from the store, or from ANet
Inbox, when the owner scrolls to the top, and new entries are read every
three seconds (six for another computer) while the session works and the
window is visible.

ANet Inbox reads the transcript from Claude Code's own transcript file at the
time of the request, masks it with its redaction rules and keeps no copy. The
switch ``transcripts`` is off by default; while it is off, the view states so
in one line, with the command that turns it on, to be run on the computer of
the session::

    anet-inbox policy set transcripts compact

Tool output is shared only while the switch ``transcripts_tool_output`` is
also on. When a computer cannot be reached, the view shows what was read or
stored before, labelled *As of <time>*.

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

Each request has the answer form of its kind, in *Needs you* and at the end
of its task. The text of a
request, its questions and the plan of a plan approval are shown as Markdown
(`Markdown`_).

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Request
     - Answer
   * - Approval or confirmation
     - One button per option, for example *Allow* and *Deny*. The check box
       *Allow for the rest of this task* appears where the request offers
       it, below high risk, on the computer only. *Allow for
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
confirmation in the dialog *Allow a high-risk request*, where only *Allow
once* allows it.

Markdown
========

Everything that an agent or another computer writes is shown as Markdown with
the renderer of the conversation, in its static form: the text of requests
(approvals, questions, plan approvals, requests of MCP servers and notices),
results, the owner's and the agent's messages, the prompts and results of
turns, the prompts and replies of the transcript, and the messages of the
Conversations section. Tool rows stay compact; their input and output are
code blocks.

The content comes from other programs and other computers, so it is shown
within fixed limits:

* raw HTML is shown as text and never interpreted;
* links are offered only for ``http`` and ``https`` addresses, and open in
  the system browser through the application's link handling; other
  addresses are shown as blocked text;
* images are never loaded: an image is shown as its alt text, which links to
  its address when that address is ``http`` or ``https``;
* code blocks are highlighted as in the conversation; formulas and diagrams
  are shown as their source, not drawn;
* the text stays inside its own area: it cannot cover the risk label, the
  command, the source or the answer options of a request;
* invisible and direction-changing Unicode characters are shown as framed
  codes such as U+202E, so that they can neither reorder nor hide text. The
  same applies to commands, paths, tool labels, titles and answer options
  shown as plain text, and a request whose command contains such characters
  says so below the command.

Conversation log store
======================

ANet One keeps a local copy of the conversation logs of this computer and of
the owner's other computers: the sessions, their turns, the compact
transcripts and the details of tool entries that were opened. Sessions and
conversations therefore open at once, and remain readable while ANet Inbox
or a computer cannot be reached; the view then states *As of <time>*.

Location and format
    One SQLite database, ``conversation-logs.sqlite``, in the folder
    ``anet-inbox`` of ANet One's data directory (``~/.anet-one/v2/`` by
    default). The folder and the file are readable by the owner's account
    only. The Host process writes it; the copy never leaves this computer,
    and no part of it is sent to a device or a service. Moving the data
    directory does not copy the store; it is synchronised again from ANet
    Inbox.

Synchronisation
    At the owner's request, the Host synchronises the store in the
    background, also while no window is open, and only while ANet Inbox is
    installed: a session with a running turn about every ten seconds on this
    computer and every 30 seconds on another computer, a changed session
    every 30 seconds (two minutes on another computer), and an ended session
    once more after it has ended. Each run reads only the entries after the
    last stored one. A computer that cannot be reached is read again after
    an interval that doubles up to ten minutes. When several ANet One
    processes share the data directory, one synchronises at a time. What a
    window reads live is stored as well. This background reading applies to
    desktops with the store on; phones never read transcripts in the
    background.

The transcript switch still applies
    A session is stored only as far as its computer's ANet Inbox shares it.
    When ANet Inbox reports that transcripts are off, the stored transcripts
    of that computer are deleted, older sessions included; when it reports
    that sessions are off, all stored logs of that computer are deleted;
    when it states that a session's transcript is not shared, or no longer
    holds it, that session's stored entries are deleted. When ANet Inbox
    stops sharing the output of tool calls, the stored output of that
    computer's tool entries is deleted. Removing a computer on the ANet page
    deletes its stored logs. Deleted text is removed from the database
    files, not only hidden.

Limit and eviction
    The size limit is set in Settings > ANet > Sharing > *Conversation log
    storage*: *Off*, 50 MB, 100 MB (the default), 250 MB, 500 MB or 1 GB.
    The limit applies to the space the store occupies on disk, including
    its indexes and its write-ahead log. When the store exceeds the limit,
    the sessions updated longest ago are removed first, and are not
    synchronised again until they change; when one session remains, its
    oldest entries are removed. *Off* stops the store and its
    synchronisation and deletes the database's contents.

The setting shows the space the store occupies on disk and the number of
stored sessions, and *Clear stored logs* deletes every stored log after a
confirmation; while the store remains on, the logs are synchronised again.
The limit and *Clear stored logs* can be used only on the computer itself. The (i) hint of the
setting states what is stored, where, that the copy never leaves this
computer, and that the transcript switch of ANet Inbox still applies.

Delivery
========

Settings > ANet > Delivery edits the owner's routing policy, which ANet Inbox
stores and applies to every agent. The page is listed while ANet Inbox
exists; its agent rules are shown only with Agent details on (Settings >
Advanced features).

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

Settings > ANet > Components has an *Agent connections* card for Claude Code
on this computer. ANet Inbox reports the state: where Claude Code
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

Settings > Notifications holds the switches:

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Switch (default on)
     - Notifies
   * - Show notifications
     - The master switch of the window.
   * - Needs you
     - Approvals, questions and plans of the tasks of this computer.
   * - Requests and failures of other computers
     - Requests and failed tasks of other computers and of agents of ANet
       Inbox; shown only while ANet Inbox exists.
   * - Failed tasks
     - Tasks of this computer that end with an error or are stopped.
   * - Done, for tasks started on this computer
     - Tasks that end normally, only when they were started on this
       computer.

Subtasks never notify. Nothing is shown while an ANet One window is in front
and shows the task concerned.

.. list-table::
   :header-rows: 1
   :widths: 34 26 40

   * - Kind
     - Title
     - Body
   * - Approval of a task of this computer
     - The task title
     - "Approval · <tool>"
   * - Question or plan of a task of this computer
     - The task title
     - "Question · <first line>" or "Plan · <task title>"
   * - Request of another computer or of an agent of ANet Inbox
     - The task title, or the agent's name
     - "<kind> · <summary>"
   * - Failed task
     - The task title
     - "Failed · <reason>"
   * - Done task
     - The task title
     - "Done · <first line of the reply>"

A notification of another computer or agent carries a summary of at most 120
characters and never contains details, previews, commands or paths. Clicking
a notification opens the task, with a notified request in view below its
conversation;
a request that no task claims opens *Needs you* with the request selected.

Mobile remote control
=====================

The released build of ANet One does not offer mobile remote control: it
configures no relay and has no pairing method for phones
(:doc:`fork/services`). On the phone, ANet Hi receives and answers the
requests that ANet Inbox routes to the owner's phones.

A build that configures a relay would show the task list, *Needs you* and the
Delivery page to a phone, and the Host enforces the following limits for a
phone's attachment in any build.

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Action
     - On the phone
   * - Read tasks, send messages, cancel tasks
     - Allowed.
   * - Answer a request below high risk
     - Allowed, once; *Allow for the rest of this task* and *Allow for this
       session* are
       not offered.
   * - Read sessions and their transcripts, continue a session
     - Allowed.
   * - Answer a high-risk request
     - Deny only, unless *Phone approval of high-risk requests* is turned
       off in Settings > Security and control (:doc:`control`).
   * - Change the routing policy
     - Not allowed; the page is shown for reference.
   * - Change the conversation log storage limit, turn it off, or clear it
     - Not allowed; the setting is shown for reference.
   * - Agent connections
     - Not offered.
   * - Change Advanced features
     - Not allowed; the switches are written only from the desktop window.
   * - Other computers and collaborators
     - Read-only, with the tasks of other computers readable and
       answerable (:doc:`computers`).

The phone's answers are marked as coming from a remote surface, so that ANet
Inbox applies its own limits to them as well.

With ANet Inbox 0.1.0 or stopped
================================

ANet Inbox 0.1.0 predates tasks. With it, the tasks of ANet Inbox are not
listed and the Delivery page states that the installed ANet Inbox does not
offer it; *Needs you* and the permission bridge work as before, the router sends nothing,
and Agent connections reports ANet Inbox as too old. ANet One replaces 0.1.0
with 0.3.2 at its first start while automatic installation is on.

When ANet Inbox is stopped, the *ANet* entry of the sidebar shows *Not
responding*, and the ANet page heads its last known content with "ANet is not
responding. The information below may be out of date." The task list keeps
the tasks of this computer and shows the stored conversation logs of other
computers. Sessions, windows and
conversations are not delayed.
