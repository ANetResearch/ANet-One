.. _anet-guide:

ANet One guide: ANet features
=============================

This guide describes how ANet One 5.1.2 works with the ANet family of products: where each feature is, how it is used and what limits it has. Interface labels are those of the English interface; paths are written as :menuselection:`Settings --> ANet --> Components`.

Overview
--------

.. list-table::
   :header-rows: 1

   - 

      - Component
      - Where
      - Role
   - 

      - ANet One
      - Mac, Windows
      - The desktop workbench. Its sidebar holds three places: :guilabel:`Tasks`, one list of the tasks of this computer and of the owner's other computers; :guilabel:`Needs you`, every request that waits for the owner; and the :guilabel:`ANet` page, with this computer, other computers, paired devices and collaborators.
   - 

      - Local core
      - Mac, inside ANet One
      - A background service (launchd agent ``chat.anet.one.core``) that pairs and connects cards and phones and runs the local services, local models and the anet node. macOS only.
   - 

      - anet daemon (``anet``)
      - Every computer
      - Provides the ANet network identity (AID) and exchanges signed messages with other nodes, through a hub or directly. ANet One 5.1.2 carries version 0.4.0 (see 1.2).
   - 

      - ANet Inbox (``anet-inbox``)
      - Every computer that runs agents
      - Connects the agents on the computer with the owner's paired devices, keeps requests, messages and tasks, and applies the routing policy. ANet One 5.1.0 carries version 0.4.1 (contract 1.3); not on Windows.
   - 

      - hub
      - Network
      - Relays between anet nodes.
   - 

      - ANet Card
      - Carried by the owner
      - Receives requests, notices and results, takes tasks by voice, and calls the local services on the local network.
   - 

      - ANet Hi
      - iPhone
      - Receives and answers requests, shows sessions and conversations, and sends messages to agents.
   - 

      - Claude Code and other agents
      - The computer that runs the agent
      - Use ANet Inbox through hooks, an MCP server or the command line.

::

   Mac
     ANet One (ANet page)
       +-- local socket -----> ANet Inbox
       +-- local interface --> Local core (card gateway, local services, local models)
     Claude Code, other agents
       +-- hooks / MCP / command line --> ANet Inbox
     ANet Inbox, local core
       +-- share --> anet node

   Network
     anet node <-- hub --> ANet Hi (iPhone), ANet Card, ANet Inbox on other computers
     Local core <-- local network --> ANet Card (local services)

ANet One talks only to the local ANet Inbox and the local core; it does not connect to the anet daemon or a hub directly. ANet Inbox delivers requests and messages to devices and other computers through the anet node and the hub, and the first valid answer to arrive takes effect. ANet Inbox on each computer keeps tasks, answers and notices; ANet One keeps only a local copy of conversation logs, within a size limit (4.6).

The :guilabel:`ANet` page has no tabs. It shows four sections in one column: :guilabel:`This computer`, :guilabel:`Computers`, :guilabel:`Devices` and :guilabel:`Collaborators`. The settings of ANet are the pages of the :guilabel:`ANet` group in Settings: :guilabel:`Sharing`, :guilabel:`Delivery`, :guilabel:`Services`, :guilabel:`Components` and :guilabel:`Diagnostics`. Each page is listed only while the service behind it exists: :guilabel:`Sharing` and :guilabel:`Delivery` need ANet Inbox, :guilabel:`Services` and :guilabel:`Diagnostics` come from the local core, and :guilabel:`Components` appears only in the desktop app on the computer itself, on macOS and Linux.

.. _the-three-places:

The three places, New task and the four states
----------------------------------------------

**The sidebar**, from top to bottom:

1. :guilabel:`New task` (Command-N on the Mac, Ctrl+N on other systems) and :guilabel:`Search` (Command-K, Ctrl+K), which finds tasks, projects, settings and commands.
2. :guilabel:`Needs you`, with the number of open requests. Below it, up to five rows, oldest request first: one row for each task with open requests, and one row for each request that no task claims. At zero the label is muted and no number is shown.
3. :guilabel:`Tasks`: one list of the tasks of this computer and of the owner's other computers, grouped as :guilabel:`Working` and :guilabel:`Recent`. :guilabel:`View options` group the list by state, by project or by task group, and filter it by computer.
4. :guilabel:`Automations` and :guilabel:`ANet`. When ANet is not available, the entry shows :guilabel:`Not set up`, :guilabel:`Unavailable` (on Windows) or :guilabel:`Not responding`.
5. :guilabel:`Settings` and :guilabel:`Help` at the bottom.

Every conversation is a task. Agents are not places of their own: the agents a task starts, on this computer or on another one, are subtasks and are shown inside the task.

**New task and Run on**: :guilabel:`New task` opens an empty task with the message field focused. The project menu below the field chooses the project of this computer. When the owner has joined other computers, :guilabel:`Run on` beside it lists them under :guilabel:`Other computers` and remembers the last choice. A computer that offers its projects (ANet Inbox contract 1.3) lists them; a computer that does not answer is shown as :guilabel:`Not responding` and cannot be chosen. After a task is sent to another computer, a message states whether that computer accepted it, and an accepted task opens in :guilabel:`Tasks`; a refusal states the reason.

**The four states**: every task has exactly one of four states, shown by its icon in the list and in the header of the task.

.. list-table::
   :header-rows: 1

   - 

      - State
      - Meaning
   - 

      - :guilabel:`Needs you`
      - The task, or one of its subtasks, has an open request.
   - 

      - :guilabel:`Working`
      - A turn runs, a message is queued to run, or a subtask works.
   - 

      - :guilabel:`Failed`
      - The last turn ended with an error, was stopped or was interrupted. When a new message resumes the work, the row shows :guilabel:`Can continue`.
   - 

      - :guilabel:`Done`
      - Otherwise: the last turn ended normally.

A Done or Failed task that has not been opened since it changed is unread: its title is bold. Only opening the task clears it, and :guilabel:`Mark as unread` in the task menu sets it again. The badge of the Dock, the taskbar and the tray counts the requests of :guilabel:`Needs you`, never unread tasks. The full rules are on the page *Task vocabulary and states* of the ANet One documentation, and the task list and the task screen on the page *Tasks and routing*.

.. _1-first-start-components-and-the-local-core:

1. First start: components and the local core
---------------------------------------------

**Purpose**: install and start the programs that ANet features need, and show their state.

**Where**: the progress notice at first start; :menuselection:`Settings --> ANet --> Components`.

**Steps**

1. Move ANet One to the :guilabel:`Applications` folder and start it. A few seconds after start, :guilabel:`Installing ANet components: …` and :guilabel:`ANet One is setting up its local services.` appear; when they finish, select :guilabel:`View` to open :guilabel:`Components`.
2. In :guilabel:`Components`, check that :guilabel:`Local core` shows :guilabel:`Running, version …` and that anet and ANet Inbox show :guilabel:`Running`.
3. If the local core shows :guilabel:`Running, version …; a permission is needed`, select :guilabel:`Open System Settings` and turn on ANet One Core under :menuselection:`System Settings --> Privacy & Security --> Local Network`; otherwise cards on the same network cannot connect.
4. In :menuselection:`Settings --> ANet --> Services --> Offer on ANet`, check :guilabel:`Node`. If it is not :guilabel:`Running, registered`, select :guilabel:`Set up and go online`; to join a hub, enter :guilabel:`Node name` and :guilabel:`Hub address` (an https address) and select :guilabel:`Join the hub and continue`. If the hub admits nodes by AID, give the line shown on the page to the hub's operator; setup completes automatically once the node is admitted.
5. In :menuselection:`ANet --> This computer`, check the version, the :guilabel:`ID` and the :guilabel:`Network` of this computer. The :guilabel:`Node AID` is shown in :menuselection:`Settings --> ANet --> Services`.

**How it works**: ANet One installs the ``anet`` and ``anet-inbox`` programs it carries into ``~/.local/bin``, then runs ``anet-inbox install --service --yes``, with which ANet Inbox declares its capabilities on the node and sets itself to start at login. The local core stays inside the application bundle and runs as a launchd agent of the current user. Every step verifies files and restores the previous state on failure.

**Limits and prerequisites**

-  No administrator rights are needed. An installed copy of the same or a newer version is not replaced; :guilabel:`Repair` replaces only a copy of the same version whose files differ from the carried copy.
-  :guilabel:`Install and update ANet components automatically` (on by default) controls automatic installation; a component removed with :guilabel:`Uninstall` in :guilabel:`Components` is not installed again automatically. The local core is not affected by this switch and is checked at every start.
-  With :guilabel:`Keep running when ANet One is closed` (on by default), the local core starts at login and keeps serving cards and phones after ANet One quits.
-  The installation creates no node identity; the local core manages the node in :menuselection:`Settings --> ANet --> Services` and :menuselection:`Settings --> ANet --> Diagnostics`.

.. _11-anet-one-on-windows:

1.1 ANet One on Windows
~~~~~~~~~~~~~~~~~~~~~~~

**Purpose**: use ANet One on a Windows computer and install the anet daemon there.

**Where**: the installer ``ANet-One-<version>-win-x64.exe``.

**Steps**

1. Run the installer. It is not signed with a code-signing certificate, so Microsoft Defender SmartScreen shows :guilabel:`Windows protected your PC`; select :guilabel:`More info`, check that the file name is the one downloaded from the release page, and select :guilabel:`Run anyway`. Compare the SHA-256 checksum of the file with the one published with the release beforehand: in PowerShell, ``Get-FileHash .\ANet-One-<version>-win-x64.exe``.
2. Choose whether to install for the current user only (the default, no administrator rights; the program goes to ``%LOCALAPPDATA%\Programs``) or for all users, and complete the installation.
3. Start ANet One. A few seconds after start, ANet One installs the anet daemon it carries as ``%LOCALAPPDATA%\Programs\anet\anet.exe``. The :guilabel:`Components` page of Settings is not offered on Windows, and the ANet page states that ANet is not yet available on Windows.
4. Create the node identity and start the node in PowerShell, with the full path or after adding the folder to the user's ``PATH``: ``anet init``, then ``anet hub-register https://hub.agentnetwork.org.cn --name <name> --passphrase-later`` and ``anet up --all``. ``anet stop --all`` stops the node. Alternatively, the official installer of anet (``install.ps1``, see the anet documentation) performs these steps and also starts the node at every logon.

**Limits and prerequisites**

-  Windows 10 version 1809 or later, or Windows 11, on x64.
-  ANet One on Windows does not create the node identity and does not start or stop the node. The node keeps its data in ``%USERPROFILE%\.anet``.
-  ANet Inbox and the local core do not run on Windows. The parts of ANet One that depend on them (Tasks of agents through ANet Inbox, routing, other computers, collaborators, devices, services, models and agent connections) report that they are not available on this system.
-  Updates are not installed automatically on Windows: install a newer version by running its installer, which keeps the settings and data.

.. _12-anet-040:

1.2 anet 0.4.0
~~~~~~~~~~~~~~

ANet One 4.9.1 and later carry anet 0.4.0, which changes how the node runs and stores its data:

-  One ``anet`` process per account and anet home runs every identity of that home. ``anet up --all`` and ``anet stop --all`` start and stop it; each identity keeps its own data directory, keys and control interface.
-  At its first start, anet 0.4.0 converts the store of each identity; anet 0.3 cannot use the converted data afterwards. The conversion needs free disk space of at least twice the size of the largest store. Before ANet One replaces anet 0.3 with 0.4.0, it checks that space and, when it is short, leaves anet 0.3 in place with the step :guilabel:`Check the free disk space` marked as failed.
-  The running node keeps using the previous program until it is restarted. On the Mac the local core restarts it; elsewhere, run ``anet stop --all`` and then ``anet up --all``.
-  Delivery directly between nodes (peer-to-peer) is on by default, and each identity keeps a standby mailbox on another hub (setting ``standby_hubs``; ``[]`` turns it off). The setting ``modules.p2p`` is removed.

.. _2-connecting-claude-code-and-other-agents-to-anet-inbox:

2. Connecting Claude Code and other agents to ANet Inbox
--------------------------------------------------------

.. _21-agent-connections:

2.1 Agent connections
~~~~~~~~~~~~~~~~~~~~~

**Purpose**: let Claude Code on this computer hand requests, progress and results to ANet Inbox and receive the owner's messages.

**Where**: :menuselection:`Settings --> ANet --> Components --> Agent connections`. Requires ANet Inbox 0.2.0 or later.

.. list-table::
   :header-rows: 1

   - 

      - Switch
      - What it does
      - Corresponds to
   - 

      - :guilabel:`Decisions on the paired devices`
      - Permission requests, questions, plan approvals and single-field requests of MCP servers go to paired devices; without an answer, Claude Code asks at the terminal.
      - Hook profile ``decisions``
   - 

      - :guilabel:`Progress and messages`
      - Every turn becomes a task with milestones and a result; the owner's messages reach the session.
      - Hook profiles ``progress`` and ``messages``
   - 

      - :guilabel:`Tools for the agent`
      - Registers the ANet Inbox MCP server for Claude Code (for all projects), with which the agent sends notices, asks questions and reports tasks itself.
      - ``anet-inbox mcp``

**Steps**

1. Turn on the switches needed.
2. The confirmation dialog (for example :guilabel:`Install the ANet Inbox hooks`) lists the exact changes ANet Inbox reports: files, profiles, whether a copy of the original file is kept, every entry removed and added, and the commands that will run. After checking them, select :guilabel:`Apply change`.
3. If :guilabel:`Partly installed` appears, or a connection does not match the current ANet Inbox, select :guilabel:`Update hooks` or :guilabel:`Update MCP registration`.

**How it works**: ANet One runs only ANet Inbox's own commands, plans first and applies after confirmation. It does not edit Claude Code's settings files directly, and other entries stay unchanged; if a file changes after planning, nothing is applied and the new changes are shown. The equivalent terminal commands are ``anet-inbox hooks install claude`` and ``anet-inbox mcp install claude``. Changes take effect for sessions started afterwards.

.. _22-what-agents-send:

2.2 What agents send
~~~~~~~~~~~~~~~~~~~~

.. list-table::
   :header-rows: 1

   - 

      - Content
      - Source
      - Default delivery
   - 

      - Permission requests
      - Tool calls
      - Always sent. Read-only commands are low risk; file changes and most commands are medium risk; commands that delete, rewrite history, send data out, change permissions or touch credentials are high risk.
   - 

      - Questions, plan approvals, MCP requests
      - ``AskUserQuestion``, ``ExitPlanMode``, MCP servers
      - Sent only when the owner is away from the computer (section 5).
   - 

      - Turns
      - The owner submits a prompt
      - Titled with the first line of the prompt; shown on devices only after running longer than :guilabel:`Session display delay (s)` (120 seconds by default), on a request, or at a milestone.
   - 

      - Milestones
      - An item of the agent's own plan starts
      - Shown as :guilabel:`Step n of m`.
   - 

      - Results
      - A turn ends or fails
      - The last reply (at most 1,500 bytes).
   - 

      - The owner's messages
      - A device or ANet One
      - Delivered at the next tool call or when the turn ends; after the turn has ended, with the next prompt.

When a request expires or no device can answer it, an interactive session asks at the Claude Code terminal instead; when ANet Inbox is not running, Claude Code behaves as if it were not connected. Outgoing content is masked for secrets first and goes only to the owner's devices.

**Other agents**: any MCP client can use ``anet-inbox mcp`` as a server, and scripts can use commands such as ``anet-inbox ask`` and ``anet-inbox task start``; their tasks also appear in :guilabel:`Tasks`.

.. _23-anet-ones-own-sessions:

2.3 ANet One's own sessions
~~~~~~~~~~~~~~~~~~~~~~~~~~~

Two switches in :menuselection:`Settings --> ANet --> Sharing` (on by default) connect ANet One's own agent to ANet Inbox:

-  :guilabel:`Route this computer's tasks through ANet`: tasks that run for a minute or longer or ask for a decision appear on paired devices. Their questions and plan approvals can be answered there, milestones reach phones and computers, and the result is sent at the end. Messages from devices enter the task as the owner's input, and cancelling the task on a device stops the run.
-  :guilabel:`Offer permission requests to my devices through ANet`: approvals also go to paired devices, and the first answer to arrive takes effect; on a device they can only be allowed once or declined.

When ANet Inbox is unavailable, tasks are not delayed by it.

.. _3-pairing-devices-anet-hi-and-anet-card:

3. Pairing devices: ANet Hi and ANet Card
-----------------------------------------

.. _31-anet-hi-on-the-iphone:

3.1 ANet Hi on the iPhone
~~~~~~~~~~~~~~~~~~~~~~~~~

**Method 1: scan a QR code**. Where: :menuselection:`ANet --> Pair a device --> ANet Hi`.

1. In ANet Hi, open :menuselection:`ANet --> Pair a computer` and scan the QR code. The code expires in 10 minutes; :guilabel:`Copy pairing text` copies the same code as text.
2. When the code has expired, select :guilabel:`Show a new code`.
3. When the phone has paired, the dialog shows :guilabel:`<name> is paired.` and the phone appears under :guilabel:`Devices`. Select :guilabel:`Done`.

The code comes from the local ANet Inbox and adds the phone to its device group. :guilabel:`Command line` shows the equivalent command, ``anet-inbox pair --minutes 10``. :guilabel:`Pair a device` is not shown while ANet Inbox does not answer.

**Method 2: pairing text**. For any computer with ANet Inbox, including a Linux server without ANet One.

1. Run ``anet-inbox pair`` on that computer to get a pairing text that begins with ``anet-inbox:1;``. The pairing window is three minutes, or ten minutes with ``--minutes 10``.
2. Enter the pairing text in ANet Hi (ANet Hi accepts it as text or as a QR code).
3. The pairing window closes after one device has paired; each device needs a new pairing text. The pairing code itself never travels over the network.

**After pairing**: ANet Hi receives requests, progress and results, answers requests and sends messages to tasks. As a contract 1.2 device it can also list sessions, read compact transcripts and continue sessions (the last two depend on the switches described in 4.3 and 4.5).

**Prerequisites**: pairing and all later messages travel through the anet node and the hub. The computer's node must be registered and running, and ANet Hi must have joined the hub.

.. _32-anet-card:

3.2 ANet Card
~~~~~~~~~~~~~

**Where**: :menuselection:`ANet --> Pair a device --> ANet Card`. The tab is present where the local core runs.

1. Select :guilabel:`Open for 3 minutes`.
2. Hold A and B together on the card to enter pairing mode.
3. ANet One shows the pairing request (:guilabel:`From …`) with a six-digit pairing code. If it matches the code on the card, select :guilabel:`Codes match`; otherwise select :guilabel:`Decline`.

**How it works**: after registering the card, the local core synchronizes it into the local ANet Inbox's device group, so that agents' requests and results can reach the card. From firmware 0.6.0, the card declares support for silent requests and voice answers, and the local core registers it accordingly.

The card's detail panel (select its row under :guilabel:`Devices`) changes :guilabel:`Name on the card`, :guilabel:`Read replies aloud`, :guilabel:`Network use`, the screen and lock times, and :guilabel:`Volume`; the changes reach the card when it next connects.

**Limits**: a card can approve requests up to medium risk; high-risk requests can only be declined on a card. A request shows at most 3 options on the card.

.. _33-viewing-and-removing-paired-devices:

3.3 Viewing and removing paired devices
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

:menuselection:`ANet --> Devices` lists every paired device once: the phones and cards of ANet Inbox's device group and the cards and phones paired with the local core, joined by device. Each row names the device and what it receives, for example :guilabel:`ANet Hi · receives requests and results`. Other computers are listed under :guilabel:`Computers`, not here.

Selecting a row opens the detail panel at the right of the page (a full-width sheet in a narrow window), which shows when the device was paired, :guilabel:`Receives: …` and :guilabel:`Can read: …` according to the delivery rules, the controls of the local core for a card, and :guilabel:`Command line`. :guilabel:`Remove` asks once, for example :guilabel:`Remove iPhone? It stops receiving requests and results from this computer.`, and then removes the device from ANet Inbox and from the local core. Escape or :guilabel:`Close` closes the panel.

.. _4-tasks-and-sessions:

4. Tasks and sessions
---------------------

.. _41-the-tasks-page:

4.1 Tasks and Needs you
~~~~~~~~~~~~~~~~~~~~~~~

**Where**: :guilabel:`Tasks` and :guilabel:`Needs you` in the sidebar. :guilabel:`Needs you` also opens with Command-Shift-T on the Mac and Ctrl+Shift+T on other systems; its number counts the open requests of this computer and of the owner's other computers, and is the number of the Dock, taskbar and tray badge.

The task list holds the tasks of ANet One on this computer, the Claude Code sessions and other agents' tasks reported by ANet Inbox, and the tasks of the owner's other computers, each as one row with its state, place and project. A task of another computer opens in the main area with its conversation, its open requests at the end, and a message field when that computer accepts messages for the task. A request that no task claims is listed only in :guilabel:`Needs you`.

:guilabel:`Needs you` shows one card per open request, oldest first. Requests from ANet Inbox are answered on the card; a request of a task of this computer offers :guilabel:`Open task`, which opens the task with the request in view below its conversation. After an answer, the card shows :guilabel:`Answered.` and leaves. When nothing waits, the page reads :guilabel:`Nothing needs you.`

.. _42-claude-code-sessions:

4.2 Claude Code sessions
~~~~~~~~~~~~~~~~~~~~~~~~

**Prerequisite**: ANet Inbox 0.3.2 or later on the computer where the session runs.

The turns of one session are merged into one row, and the sessions of the last seven days are listed, including turns too short to alert devices. Each row shows the title (the first line of the first prompt), the place (this computer appears as :guilabel:`This computer`) and the project, and the time of the last change. The session takes one of the four states: :guilabel:`Needs you` while it waits or lists an open request, :guilabel:`Working` while it works, :guilabel:`Failed` when it ended with an error or was cancelled, and :guilabel:`Done` when it is idle or ended normally. A computer that does not answer is shown as :guilabel:`Not responding`.

.. _43-session-view:

4.3 Session view
~~~~~~~~~~~~~~~~

**Layout**: a session is one task screen. The conversation comes first, divided by turn; its open requests follow at the end, ready to answer; the message field is at the bottom. Each turn begins with a header that shows :guilabel:`Turn n`, its state, the :guilabel:`Prompt`, the milestones and the result; turns started by the agent's runtime are marked :guilabel:`Started by the agent environment`. :guilabel:`Details` opens the turn as a task, and :guilabel:`Back to the session` returns. :guilabel:`Show earlier turns` and :guilabel:`Show earlier entries` load older parts.

**Conversation**: the compact transcript of the session: the owner's prompts, Claude's replies and every tool call (:guilabel:`Running`, :guilabel:`Done`, :guilabel:`Failed`, :guilabel:`Denied`). An expanded tool row shows :guilabel:`Input`, and file edits appear as :guilabel:`Changes`; when tool output is shared, :guilabel:`Output` is shown, otherwise :guilabel:`Output not shared`. The work of subtasks is folded into one line under the turn that started them. While the session is working, new entries appear automatically.

**Formatting**: prompts, replies, results, request texts and questions are shown as formatted text (Markdown), as in ANet One's own conversations. Because this text comes from agents and other computers, raw HTML is shown as text, only http and https links are offered and they open in the system browser, images are not loaded (their address is shown as a link), and formulas and diagrams are not drawn.

**Turning on compact transcripts**: they are off by default, and the conversation then shows one line of explanation with the command that turns them on. On the computer where the session runs:

.. code:: sh

   anet-inbox policy set transcripts compact
   anet-inbox policy set transcripts_tool_output true   # also share tool output

ANet Inbox reads the content from Claude Code's own transcript file at request time and masks secrets, keeping no copy; ANet One stores a copy only in its conversation log store (4.6). Compact transcripts include what tools read and output, so they are best turned on only on the computers that need them; cards never receive them.

.. _44-answering-requests:

4.4 Answering requests
~~~~~~~~~~~~~~~~~~~~~~

Requests appear in :guilabel:`Needs you` and at the end of their task, marked :guilabel:`Low risk`, :guilabel:`Medium risk` or :guilabel:`High risk`, with an expiry time.

.. list-table::
   :header-rows: 1

   - 

      - Request
      - How to answer
   - 

      - Approval, confirmation
      - One button per option, for example :guilabel:`Allow` and :guilabel:`Deny`, or :guilabel:`Confirm` and :guilabel:`Cancel`.
   - 

      - Question, multiple choice
      - Choose options, write a :guilabel:`Written answer`, or both, then select :guilabel:`Send answer`; :guilabel:`Skip` gives no answer.
   - 

      - Several questions
      - Answer them one by one, as :guilabel:`Question n of m`.
   - 

      - Plan approval
      - Read the plan, then select :guilabel:`Approve plan` or :guilabel:`Keep planning`.
   - 

      - Request of an MCP server
      - A written answer or :guilabel:`Decline`.

-  :guilabel:`Allow for the rest of this task` (check box): shown when the request offers this scope and is below high risk; later requests of the same kind in this task are then allowed without asking.
-  :guilabel:`Allow for this session` (button): shown for requests of Claude Code sessions that offer this scope and are at most medium risk; later uses of the same tool in the session are then allowed without asking, and for shell commands only the same command. The grant ends with the session and can be listed with ``anet-inbox grants``.
-  Both are offered only on this computer. Allowing a high-risk request requires selecting :guilabel:`Allow once` again in the :guilabel:`Allow a high-risk request` dialog. In ANet Hi, a high-risk request offers only :guilabel:`Hold to allow`: the button is held for 0.6 seconds and allows the request once. Requests from another person's computer can be allowed only once and only at low risk.

The first valid answer to arrive takes effect; a request already decided on another device shows the outcome, such as :guilabel:`Allowed on …`. An expired request counts as declined; an interactive Claude Code session asks at the terminal instead.

.. _45-messages-to-a-session-and-continuing-a-session:

4.5 Messages to a session and continuing a session
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

In :guilabel:`Message to the session` at the bottom of the session view:

-  While the session is :guilabel:`Working` or :guilabel:`Needs you`, the message is delivered at the next tool call or when the turn ends.
-  While the session is :guilabel:`Done` and still open, the message waits until the session starts its next turn at the terminal.
-  When ``resume`` is on at the session's computer and no terminal holds the session, :guilabel:`Continue on <computer>` is shown: ANet Inbox continues the same session in the background with ``claude -p --resume`` in the session's working directory, and requests of the new turn reach the owner's devices as usual.

Continuing sessions is off by default; it is turned on with ``anet-inbox policy set resume true`` on the session's computer. If the switch is off, a terminal still holds the session or the session no longer exists, the request is refused with the reason. Each session has at most one background run at a time, which runs for at most 30 minutes by default; requests in it that are not answered within 30 minutes count as declined.

.. _46-conversation-log-storage:

4.6 Conversation log storage
~~~~~~~~~~~~~~~~~~~~~~~~~~~~

**Where**: :menuselection:`Settings --> ANet --> Sharing --> Conversation log storage`.

ANet One keeps a local copy of the conversation logs of this computer and of the owner's other computers: sessions, turns, compact transcripts and the tool details already viewed. A session therefore opens at once and remains readable while its computer cannot be reached; such a view is marked :guilabel:`As of <time>`. The copy is synchronised in the background, also while no window is open: sessions with a turn in progress every 10 seconds on this computer and every 30 seconds on other computers, recently changed sessions less often, and less often still while a computer cannot be reached.

-  :guilabel:`Storage limit`: :guilabel:`Off`, 50, 100, 250, 500 or 1,024 MB; 100 MB by default. The limit covers the real disk use of the store. When it is reached, the sessions updated longest ago are removed first. :guilabel:`Off` stops storage and synchronisation and deletes the stored logs.
-  :guilabel:`Clear stored logs` deletes every stored log; while storage remains on, the logs are synchronised again from ANet Inbox.
-  The store follows each ANet Inbox's transcript switch: the logs of a computer that does not share transcripts are neither stored nor kept, and the logs of a removed computer are deleted. Deleted text is overwritten and its space released.
-  The limit can be changed, and stored logs cleared, only on the computer that holds them, not from a phone.

The store is a file in ANet One's data directory that only the current user can read; the setting shows its path. It never leaves this computer.

.. _5-routing-where-requests-and-notices-go:

5. Routing: where requests and notices go
-----------------------------------------

**Purpose**: decide which agent messages each device receives and when. The policy is kept in ANet Inbox and applies to all agents.

**Where**: :menuselection:`Settings --> ANet --> Delivery`. Requires ANet Inbox 0.2.0 or later.

.. list-table::
   :header-rows: 1

   - 

      - Group
      - Settings
      - Default
   - 

      - :guilabel:`Devices`
      - Whether :guilabel:`Cards`, :guilabel:`Phones` and :guilabel:`Computers` receive :guilabel:`Decisions`, :guilabel:`Start and end of tasks`, :guilabel:`Progress` and :guilabel:`Sessions`
      - Cards receive no progress; everything else is received
   - 

      - :guilabel:`Agent rules` (with Agent details on)
      - Matched by thread pattern in order; the first matching rule applies: :guilabel:`Route this agent`, :guilabel:`Approvals`, :guilabel:`Questions and plans` (:guilabel:`Always`, :guilabel:`When away from the computer`, :guilabel:`Never`), :guilabel:`Progress` (:guilabel:`Milestones`, :guilabel:`All steps`, :guilabel:`Off`), :guilabel:`Show task titles on cards`
      - Approvals :guilabel:`Always`, questions and plans :guilabel:`When away from the computer`, progress :guilabel:`Milestones`
   - 

      - :guilabel:`Applications`
      - Claude Code, ANet One, MCP tools, the command line, the scheduler
      - All on
   - 

      - :guilabel:`Quiet hours`
      - Per device class: :guilabel:`From`, :guilabel:`To` and how :guilabel:`Requests` are handled (local time zone)
      - Cards 22:00 to 07:30, :guilabel:`Hold until the hours end`
   - 

      - :guilabel:`Rate`
      - Interval of progress messages; messages with an alert and messages in total per card per hour
      - Cards 600 s, phones 60 s, computers 10 s; 6 and 30
   - 

      - :guilabel:`Other`
      - :guilabel:`Wake phones for waiting requests`, :guilabel:`Messages to ended tasks start follow-up tasks`, :guilabel:`Mask secrets`, :guilabel:`Session display delay (s)`, :guilabel:`Long-task threshold (s)`, :guilabel:`Away threshold (s)`
      - The first three on; all three durations 120 s
   - 

      - :guilabel:`Retention`
      - Days kept for messages and ended tasks, and for audit records
      - 30 days, 90 days

Thread names: Claude Code uses ``claude:<directory>`` and ANet One ``anet-one:<directory>``; ``*`` matches any characters. A new rule added with :guilabel:`Add rule` is placed before the rule ``*``. :guilabel:`Save` sends only changed values; :guilabel:`Discard changes` restores the saved policy; :guilabel:`Restore defaults` restores all defaults after confirmation.

**Requests during quiet hours**

-  :guilabel:`Hold until the hours end`: delivered when the quiet hours end, if still undecided; if the request expires before then, that class of device does not count as able to answer.
-  :guilabel:`Deliver without an alert`: delivered silently at once. Cards with firmware 0.6.0 neither alert nor light the screen, and the request counts as unread in that agent's session; cards with earlier firmware receive it after the quiet hours.
-  :guilabel:`Deliver as usual`: as at any other time.

**Voice answers on the card**: from firmware 0.6.0, a question that accepts a written answer can be answered on the card by holding A and speaking; the card sends the transcribed text as the answer, and the recording is not kept. High-risk questions offer no voice answer.

**Presence and away**: when the terminal of a Claude Code session has had input within :guilabel:`Away threshold (s)`, the owner counts as at the computer, and requests routed :guilabel:`When away from the computer` stay at the terminal. From ANet One 5.0.1, on macOS, the owner also counts as at the computer while the screen is unlocked and the keyboard or pointer was used within the same threshold; this applies to every agent of the computer, and a window of ANet One counts as shown only while the owner is at the computer. Background runs without a terminal count as away; so do ANet One's own sessions while ANet One does not report the owner at the computer. A turn's result alerts phones only when the owner is away from the computer.

**Fixed rules for cards**: a card receives a start notice only for tasks it submitted; at completion it is alerted only when it submitted the task or the task ran longer than :guilabel:`Long-task threshold (s)`. Requests do not count towards a card's hourly limit.

The five switches for the session list, prompts, compact transcripts, tool output and continuing sessions are not in :guilabel:`Routing policy`. On the agent's computer, ``anet-inbox policy`` shows them and ``anet-inbox policy set`` sets them, optionally limited with ``--class phone`` or ``--device <name>``.

.. _6-other-computers-and-collaborators:

6. Other computers and collaborators
------------------------------------

**Prerequisites**: ANet Inbox 0.3.0 or later on both sides, and an initialized, running anet node (0.3.9 or later) on both sides. Reading the Claude Code sessions of another computer also requires ANet Inbox 0.3.2 or later on that computer.

.. _61-joining-another-computer-of-the-owner:

6.1 Joining another computer of the owner
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

**Purpose**: for example, once the Mac has joined the device group of a Linux server that runs agents, the server's tasks appear in the Mac's task list and its requests in :guilabel:`Needs you`.

**Where**: :menuselection:`ANet --> Computers --> Add a computer`, then :guilabel:`My computer`.

1. Prepare the other computer (expand :guilabel:`Prepare the other computer`). A computer with ANet One installs ANet Inbox in :guilabel:`Components`; a Linux computer without ANet One follows the commands in the dialog, and continues only when the check reports ``OK``:

   .. code:: sh

      curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.4.1/install.sh
      curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.4.1/SHA256SUMS
      sha256sum --check --ignore-missing SHA256SUMS
      less install.sh
      sh install.sh
      anet-inbox install
      systemctl --user daemon-reload && systemctl --user enable --now anet-inbox

2. Run ``anet-inbox pair`` on that computer and paste the pairing text into :guilabel:`Pairing text`. Under :guilabel:`Computer to join`, ANet One shows :guilabel:`Name`, :guilabel:`AID` and the time the pairing window closes; compare them with what that computer shows.

3. Select :guilabel:`Join`. ANet Inbox waits up to 20 seconds for the other side, then shows :guilabel:`This computer joined …`.

4. Select :guilabel:`Check` once for that computer. With it, ANet One declares to the other side this computer's contract version and its session, transcript and resume features, which reading the other side's Claude Code sessions requires.

**How it works**: this computer joins the other computer's device group as a computer; the other ANet Inbox still decides every request of its agents, and this computer only provides answers.

.. _62-adding-another-persons-computer:

6.2 Adding another person's computer
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

1. In :guilabel:`Add a computer`, select :guilabel:`Another person's computer` and give :guilabel:`AID of this computer` to the other person.
2. The other person creates a collaborator grant for that AID (see 6.4).
3. Once the grant is in effect, fill in :guilabel:`AID of the other computer` and :guilabel:`Name`, then select :guilabel:`Add computer`.

**Limits**: requests of that computer can be allowed only once and only at low risk; what is visible and possible is decided by the other person's grant; sessions of another person's computer are not read.

.. _63-computer-list-and-tasks-of-other-computers:

6.3 Computer list and tasks of other computers
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The :guilabel:`Computers` section of the ANet page shows each computer with its state, for example :guilabel:`Connected · 2 tasks working` or :guilabel:`Not responding since 09:12`. Selecting a row opens its detail panel, which offers :guilabel:`New task on <name>` (New task with Run on set to that computer), :guilabel:`Show its tasks` (filters the task list by that computer), and:

-  :guilabel:`Check`: reports the other side's ANet Inbox version and contract, and the contract registered there for this computer.
-  :guilabel:`Refresh tasks`: reads the other side's task list into the local ANet Inbox's copy.
-  :guilabel:`Accept subtasks from <name>`: off by default and offered only for the owner's own computers. When it is on, agents on that computer may start subtasks on this computer; the protections and approvals of this computer still apply. Both computers need ANet Inbox 0.4.0 or later.
-  :guilabel:`Remove`: after one confirmation (:guilabel:`Remove Mac mini? Its tasks stay on Mac mini. This computer stops receiving its requests.`), leaves the other side's device group, deletes the copy kept here, and withdraws answers and messages not yet delivered. The other side keeps this computer until it is removed there.

Tasks of other computers are rows of the task list, with the computer as their place. Opening one shows the copy first and then reads it again from the other side (up to 20 seconds). Answers and messages are queued for the other side and show results such as :guilabel:`Delivered to …` or :guilabel:`Refused by …`. A new task for another computer is started with :guilabel:`New task` and :guilabel:`Run on` (see `The three places, New task and the four states`_). Claude Code sessions on the owner's other computers appear in the same way as local sessions.

.. _64-collaborator-grants:

6.4 Collaborator grants
~~~~~~~~~~~~~~~~~~~~~~~

**Purpose**: allow another person's computer to reach the agents of selected threads on this computer.

**Where**: :menuselection:`ANet --> Collaborators --> Add a collaborator`.

.. list-table::
   :header-rows: 1

   - 

      - Field
      - Rules
   - 

      - :guilabel:`AID of the collaborator's computer`
      - 59 characters, beginning with ``bafy``; may not be this computer or a device in the owner's device group
   - 

      - :guilabel:`Name of the collaborator`
      - Required, at most 32 bytes
   - 

      - :guilabel:`Threads`
      - 1 to 16 thread names, no wildcards
   - 

      - :guilabel:`Permissions`
      - :guilabel:`View tasks`, :guilabel:`Answer requests`, :guilabel:`Send messages`, :guilabel:`Give new tasks`; at least one
   - 

      - :guilabel:`Duration`
      - 1, 7, 14 or 30 days

The grant takes effect with :guilabel:`Create grant`. A collaborator can allow only low-risk requests, once each, and the agent sees the collaborator's messages marked as the collaborator's words. :guilabel:`Revoke` ends the grant at once after confirmation and withdraws content waiting for delivery. On the other side, the collaborator adds this computer's AID in ANet One, or runs ``anet-inbox upstreams add <this computer's AID> --name '<name>' --peer``.

.. _7-notifications-on-the-mac-and-what-each-device-may-allow:

7. Notifications on the Mac and what each device may allow
----------------------------------------------------------

.. _71-system-notifications:

7.1 System notifications
~~~~~~~~~~~~~~~~~~~~~~~~

**Where**: :menuselection:`Settings --> Notifications`: :guilabel:`Show notifications`, and :guilabel:`Requests and failures of other computers` for other computers and agents.

When the ANet One window is not in front, a new request of another agent or computer, or a failed task, raises a system notification titled with the task title, or with the agent's name for a request that no task claims. Its body names the kind and a summary of at most 120 characters, for example :guilabel:`Approval · <summary>`, with no details, commands or paths. Requests of this computer's tasks follow :guilabel:`Needs you`, failed tasks :guilabel:`Failed tasks`, and finished tasks :guilabel:`Done, for tasks started on this computer`. Subtasks never notify. Clicking a notification opens the task, with a notified request in view below its conversation; a request that no task claims opens :guilabel:`Needs you` with the request selected.

.. _72-what-each-device-may-allow:

7.2 What each device may allow
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. list-table::
   :header-rows: 1

   - 

      - Where the answer is given
      - Highest risk that can be allowed
      - Notes
   - 

      - ANet One on this computer
      - High risk
      - High risk needs a second confirmation; task and session scopes are available
   - 

      - ANet Hi, in the app
      - High risk
      - High risk needs a long press; once only
   - 

      - ANet Hi, outside the app (notifications)
      - Medium risk
      - Once only
   - 

      - ANet Card
      - Medium risk
      - High risk can only be declined
   - 

      - This computer answering another person's computer
      - Low risk
      - Once only
   - 

      - A collaborator answering this computer
      - Low risk
      - Once per request

Every device can decline. ANet One's own :guilabel:`Mobile remote control` needs a remote control relay; this release has no relay configured and does not offer the feature. On the phone, ANet Hi handles requests.

.. _8-local-services-and-models:

8. Local services and models
----------------------------

**Where**: :menuselection:`Settings --> ANet --> Services` and :menuselection:`Settings --> ANet --> Services --> Models for services` (local core, macOS only).

-  :guilabel:`Services`: :guilabel:`Local inference` (starting and stopping the local model), :guilabel:`Offer on ANet` (node, hub and :guilabel:`Set up and go online`), and the services that cards and other ANet users call, such as :guilabel:`Voice conversation`, :guilabel:`Chat model`, :guilabel:`Speech recognition` and :guilabel:`Personal memory`. Each has a switch, :guilabel:`Engine`, :guilabel:`Sharing` (:guilabel:`My cards only`, :guilabel:`Named users`, :guilabel:`Everyone`) and :guilabel:`Limits`, and shows its calls of the :guilabel:`Last 24 hours`; services that involve personal data cannot be offered to everyone.
-  :guilabel:`Models`: download and choice of the :guilabel:`Local model`; keys and models for MiniMax and OpenAI-compatible interfaces under :guilabel:`Model providers` (keys are write-only and never shown); :guilabel:`Other engines`.

The models of ANet One's own conversations are configured in :menuselection:`Settings --> Models` and are unrelated to these.

.. _9-security-and-control-switches-that-affect-anet-features:

9. Security and control switches that affect ANet features
----------------------------------------------------------

.. list-table::
   :header-rows: 1

   - 

      - Where
      - Switch
      - Effect
   - 

      - :menuselection:`Settings --> ANet --> Sharing`; :menuselection:`Settings --> Notifications`
      - :guilabel:`Offer permission requests to my devices through ANet`, :guilabel:`Route this computer's tasks through ANet`; :guilabel:`Requests and failures of other computers`
      - See 2.3 and 7.1; on by default
   - 

      - :menuselection:`Settings --> ANet --> Sharing`
      - :guilabel:`Conversation log storage`
      - See 4.6; 100 MB by default; :guilabel:`Off` stores nothing
   - 

      - :menuselection:`Settings --> Security and control`
      - :guilabel:`Risk classification`
      - When on, requests of ANet One's agent sent through ANet Inbox for destructive, outbound or privileged commands are rated high risk and need a second confirmation on devices; when off, they are at most medium risk. Claude Code's requests are classified by ANet Inbox and are not affected.
   - 

      - Same page
      - :guilabel:`Permission prompts`
      - When off, tools no longer ask for approval, so no permission requests go to devices; agents' questions are routed as usual.
   - 

      - Same page
      - :guilabel:`Phone approval of high-risk requests`
      - Applies only to mobile remote control, not to ANet Hi.
   - 

      - Same page
      - :guilabel:`Full control`
      - Turns off every protection on the page at once; turning it off again restores each to its previous setting.
   - 

      - Same page
      - :menuselection:`Records on this computer --> Application and agent log files`
      - Also decides whether the local core writes logs; the switches for records on this computer do not affect paired devices.
   - 

      - :menuselection:`Settings --> ANet --> Delivery --> Other`
      - :guilabel:`Mask secrets`
      - ANet Inbox masks tokens, keys and passwords before storing and delivering.

.. _10-troubleshooting:

10. Troubleshooting
-------------------

.. list-table::
   :header-rows: 1

   - 

      - Problem
      - Symptom
      - Remedy
   - 

      - Components not running
      - The :guilabel:`ANet` entry of the sidebar shows :guilabel:`Not set up` or :guilabel:`Not responding`; the ANet page shows :guilabel:`ANet is not responding. The information below may be out of date.`; the pages of :menuselection:`Settings --> ANet` show :guilabel:`The local services are not running`
      - In :menuselection:`Settings --> ANet --> Components`, select :guilabel:`Start` or :guilabel:`Restart` for the local core. If ANet Inbox is not installed, select :guilabel:`Install`; if it is installed but :guilabel:`Not running`, run ``anet-inbox serve`` in a terminal, or set it up again to start at login with ``anet-inbox install --service``. If the node is not running, select :guilabel:`Start node` in :menuselection:`Settings --> ANet --> Diagnostics`. On a computer without ANet Inbox, :guilabel:`Set up ANet` on the ANet page installs it.
   - 

      - Phone cannot pair
      - After ANet Hi scans the code or takes the pairing text, pairing does not complete and the code expires
      - Pairing runs through the hub. In :menuselection:`Settings --> ANet --> Services --> Offer on ANet`, check that :guilabel:`Node` is :guilabel:`Running, registered`, otherwise select :guilabel:`Set up and go online`; check in ANet Hi that the phone is connected to the hub; then open :guilabel:`Pair a device` again, or select :guilabel:`Show a new code`, or run ``anet-inbox pair`` again.
   - 

      - No conversation in a session
      - :guilabel:`The compact transcript is off in ANet Inbox on ….` appears, or tool rows show :guilabel:`Output not shared`
      - On the session's computer, run ``anet-inbox policy set transcripts compact``, and for tool output also ``anet-inbox policy set transcripts_tool_output true``. If :guilabel:`ANet Inbox on … does not provide transcripts.` appears, upgrade that computer's ANet Inbox to 0.3.2.
   - 

      - The card receives no requests during quiet hours
      - No requests reach the card between 22:00 and 07:30
      - By default, cards :guilabel:`Hold until the hours end` in this period. In :menuselection:`Delivery --> Quiet hours`, change the card's :guilabel:`From` and :guilabel:`To`, or set :guilabel:`Requests` to :guilabel:`Deliver without an alert` (firmware 0.6.0) or :guilabel:`Deliver as usual`, then select :guilabel:`Save`.
   - 

      - Another computer is not reachable
      - :guilabel:`<computer> not reachable since <time>` or :guilabel:`The other computer did not answer within 20 seconds.` appears
      - On that computer, run ``anet-inbox status`` to check that the node and ANet Inbox are running; then select :guilabel:`Check` and :guilabel:`Refresh tasks`. If the pairing window has closed, run ``anet-inbox pair`` again; if :guilabel:`This computer no longer belongs to that computer.` appears, join again.

11. Professional services: Bid review
-------------------------------------

:guilabel:`Professional services` in the sidebar opens a catalogue of specialized tools. Later services appear in the same catalogue. The entry is shown in the desktop application for projects on this computer.

:guilabel:`Bid review` works on the technical part of a construction bid when it is scored by a large language model.

1. :guilabel:`Models`: one DeepSeek key is enough for every function; enter it, save, then use :guilabel:`Test` on every seat. Judges should use the model of the evaluation system, or one close to it; the driver rewrites; the independent judge takes no part in the optimization and compares the versions blind at the end. Any service with a compatible ``chat/completions`` interface can be added.
2. :guilabel:`Samples and calibration`: add at least six past bids with the tender document, the bid, the technical score, the full score and the shortlist line (the technical score of the last shortlisted bidder). Include high and low scores. :guilabel:`Calibrate` shows the prediction error beside the baseline error (always predicting the average), and the inferred criteria. Without a useful calibration, review and optimization still work, but no margin is predicted.
3. :guilabel:`Bids`: add the tender document and the bid, then :guilabel:`Review`. The result lists every factor with what is missing, the errors with their quotations, and the compliance findings, among them statements that may contradict the tender document, such as a qualification or a quantity, with both wordings.
4. :guilabel:`Optimize` strengthens the bid section by section for up to three rounds; the third runs only while pages remain. A bid that already fills the page limit is condensed first, so that new content fits. A section is kept only when the judges prefer it in a blind comparison. Each change is shown with the text before and after and its reasons. At the end every changed section is checked against the original: measures that were lost and requirements that were changed are put back, unless the original contradicted itself or the tender document. What still differs is listed under :guilabel:`Please check`. Material that only the bidder can supply is listed under :guilabel:`Material you need to supply`.
5. :guilabel:`Export Word` and :guilabel:`Export report` save the result. Check the text before it is submitted; pictures and drawings of the original are not carried over.

The predicted margin is inferred from a small number of past results. It is not the official evaluation, and a higher judge index does not guarantee a higher score. Scanned documents need text recognition first. The text of the documents is sent to the configured model services; the documents, samples and results stay in the data directory of ANet One.

Features and versions
---------------------

.. list-table::
   :header-rows: 1

   - 

      - Feature
      - Where in ANet One
      - Required versions
   - 

      - Component installation and state
      - :menuselection:`Settings --> ANet --> Components`
      - ANet One 5.1.2 carries anet 0.4.0, ANet Inbox 0.4.1 and local core 0.3.3; on Windows anet only (1.1)
   - 

      - Agent connections
      - :menuselection:`Settings --> ANet --> Components --> Agent connections`
      - ANet Inbox 0.2.0 or later
   - 

      - Node registration, local services and models
      - :menuselection:`Settings --> ANet --> Services`, :guilabel:`Models for services`
      - Local core (macOS)
   - 

      - Card pairing, phone pairing by QR code
      - :menuselection:`ANet --> Pair a device`; :menuselection:`ANet --> Devices`
      - ANet Hi: ANet Inbox with the local pairing interface; ANet Card: local core
   - 

      - Pairing ANet Hi with a pairing text
      - Terminal, ``anet-inbox pair``
      - ANet Inbox
   - 

      - Needs you, approvals on devices
      - :guilabel:`Needs you`; :menuselection:`Settings --> ANet --> Sharing`
      - ANet Inbox 0.1.0 or later
   - 

      - Tasks, routing of ANet One tasks, delivery policy
      - :guilabel:`Tasks`; :menuselection:`Settings --> ANet --> Delivery`
      - ANet Inbox 0.2.0 or later
   - 

      - System notifications
      - :menuselection:`Settings --> Notifications`
      - ANet Inbox; notifications of failed tasks need 0.2.0 or later
   - 

      - Claude Code sessions, :guilabel:`Allow for this session`
      - :guilabel:`Tasks`
      - ANet Inbox 0.3.2 or later on the session's computer
   - 

      - Conversation (compact transcript), continuing sessions
      - Task screen of the session, :guilabel:`Continue on …`
      - As above, with ``transcripts`` set to ``compact`` and ``resume`` set to ``true``
   - 

      - Other computers, collaborators
      - :menuselection:`ANet --> Computers`, :guilabel:`Collaborators`
      - ANet Inbox 0.3.0 or later on both sides; anet node 0.3.9 or later
   - 

      - Run on with the projects of another computer, subtasks on another computer
      - :guilabel:`New task`, :guilabel:`Run on`; :menuselection:`ANet --> Computers`, :guilabel:`Accept subtasks from <name>`
      - ANet Inbox 0.4.0 or later (contract 1.3) on both computers
   - 

      - Conversation log storage
      - :menuselection:`Settings --> ANet --> Sharing --> Conversation log storage`
      - ANet One 4.9.0; transcripts shared by the computer's ANet Inbox
   - 

      - Silent card requests and voice answers
      - :menuselection:`Settings --> ANet --> Delivery --> Quiet hours`
      - Card firmware 0.6.0; ANet Inbox 0.3.1 or later; local core 0.3.3 or later
   - 

      - Bid review
      - :menuselection:`Professional services --> Bid review`
      - ANet One 5.1.0; a model service with a key; six or more past bids for a predicted margin
