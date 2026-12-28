=============
Release notes
=============

5.1.2 (2026-12-28)
==================

ANet One 5.1.2 makes the optimization of *Bid review* keep the measures and
requirements of the original, not only its numbers and dates.

* At the end of an optimization every changed section is checked against the
  original. Measures that were lost and requirements that were changed are put
  back in place. In 5.1.1 a rewrite could drop a safety measure, or change the
  number of instruments, without notice.
* A change stays when the original contradicted itself or the tender document;
  a value corrected in this way is not put back.
* The review compares the bid with the hard requirements of the tender
  document, among them the qualifications of the staff, and lists
  contradictions under the compliance findings. The optimization corrects them,
  except quantities, which are listed for you to check against the bill of
  quantities, and compares again.
* Notes about the change no longer appear in the text of the bid.
* What still differs is listed for each section under *Please check* and in the
  report.
* An optimization takes longer, about 15 to 30 minutes for a bid of 45 pages,
  depending on the model service.
* Components are as in 5.1.1. This release is published for macOS; the
  Windows installer remains at 5.0.1.

5.1.1 (2026-12-27)
==================

ANet One 5.1.1 makes the optimization of *Bid review* keep the data of the
original.

* A rewrite that loses numbers or dates of the original, or that changes a
  period, is sent back with the list. In 5.1.0 a row of a schedule could be
  lost without notice when it also contained a number without a source.
* Differences that remain are listed for each section under *Data to check*
  and in the report.
* Components are as in 5.1.0. This release is published for macOS; the
  Windows installer remains at 5.0.1.

5.1.0 (2026-12-27)
==================

ANet One 5.1.0 adds *Professional services*, one place in the sidebar for
specialized tools, and its first service, *Bid review*, for the technical
part of construction tenders that are scored by a large language model
(:doc:`guide`, section 11).

* *Bid review* reads the tender document and the bid (PDF, DOCX or text),
  lets a panel of models judge every factor, and lists what is missing, the
  errors with their quotations, and compliance findings such as the name of
  the bidder in an anonymous bid.
* Calibration with past bids whose scores are known: the service infers what
  separates high from low scores and predicts the margin to the shortlist
  line, with its error. When the error is not clearly below that of
  always predicting the average, no margin is shown.
* Optimization rewrites section by section within the page limit. A section is
  kept only when the judges prefer it in a blind comparison in both orders; a
  judge outside the loop checks the result. Numbers and standards that are in neither the bid nor the
  tender document are not added; missing material is listed for the bidder.
  The result is exported as Word, the report as Markdown.
* One DeepSeek key is enough for every function. The model services and the
  models of the judges, the driver and the independent judge are configurable: any service with a compatible chat
  completions interface can be used, also inside a private network.
  Documents stay on the computer; their text is sent only to these services.
* The interface of *Bid review* is in English and Chinese; other languages
  show it in English.
* Components are unchanged: anet 0.4.0, ANet Inbox 0.4.1 and local core
  0.3.3. This release is published for macOS; the Windows installer remains
  at 5.0.1.

5.0.1 (2026-12-24)
==================

ANet One 5.0.1 carries ANet Inbox 0.4.1, which rings the owner's phones
with an audible notification when a task finishes or fails and when an
agent needs the owner, while the owner is away from the computer. The
notification travels through the push relay of the hub and Apple's push
service on any network; its content is sealed end to end and is opened only
on the phone (ANet Hi 0.3.1 or later).

* Owner presence for ANet Inbox. On macOS, ANet One reports to
  the computer's ANet Inbox whether the owner is at the computer: present
  while the screen is unlocked and the keyboard or pointer was used within the
  Inbox's away threshold (120 seconds by default), absent when the screen
  locks, the computer sleeps or the threshold passes. While the owner is
  present, results arrive on phones without an alert and requests routed
  *When away from the computer* are asked at the computer; once the owner has
  left, phones are alerted again. Only present or absent is reported; the idle
  time and the lock state stay in ANet One (:doc:`fork/services`).
* An open window of ANet One counts as shown only while the owner is at the
  computer, so that a window left open no longer keeps the owner's phones
  silent after the owner has left.
* Components: anet 0.4.0, ANet Inbox 0.4.1 and local core 0.3.3 on macOS;
  anet 0.4.0 on Windows.

5.0.0 (2026-12-24)
==================

ANet One 5.0.0 reorganises the application around tasks. The vocabulary and
the state rules are shared with ANet Hi 0.3.0 and are recorded in
:doc:`task-states`.

* A new layout with three places in the sidebar: *Tasks*, *Needs you* and
  *ANet*, beside *Automations*. *New task* and *Search* sit at the top;
  *Settings* and *Help* at the bottom (:doc:`guide`).
* Every conversation is a task. One list holds the tasks of this computer and
  of the owner's other computers, grouped as *Working*, *Recent* and
  *Earlier*, by project or by task group, with a computer filter. Subagents
  and the agents a task starts on another computer are subtasks inside their
  parent task (:doc:`tasks`).
* *Needs you* collects every approval, question and plan, with one count that
  is also the badge of the Dock and the taskbar and the count in the tray
  menu. A request is answered at the end of its task or on its card in *Needs
  you*. A high-risk approval of ANet Inbox is allowed with *Hold to allow*,
  which acts only when held.
* Four states for every task: Needs you, Working, Done and Failed, with *Can
  continue* as the detail of a Failed task that resumes with a new message.
  Done and Failed tasks stay bold until they are opened; *Mark as unread* sets
  them again.
* The task screen: the header shows the place line "<place> · <project> ·
  <state>", finished turns fold into one sentence, and the open requests of a
  task of another computer follow its conversation. The task menu holds the
  same items in the header and on the row, with *Share…*, *Stop* and
  *Archive* (with *Undo*) in the header. A message sent while the task works
  joins the current work and reads "Will be read at the next step."; *Stop
  and send* is offered there. Where ANet Inbox can delegate, *Move to another
  computer…* is added to the task menu.
* *Run on* in the project menu of *New task* lists This computer, Remote
  hosts (with Connections) and the owner's other computers. A computer whose
  ANet Inbox offers contract 1.3 lists its projects, and the task starts
  there in the chosen project (:doc:`computers`).
* Subtasks on other computers: an agent can start a subtask on another of the
  owner's computers through ANet Inbox 0.4.0. That computer accepts subtasks
  only while *Accept subtasks from <computer>* is on in its computer panel
  (off by default); the subtask counts within the task's limit of four working
  subtasks, its result returns to the creating task once, and work that came
  from another computer cannot delegate again (:doc:`developer-mode`).
* Work survives a restart of ANet One: messages waiting in a task's queue are
  held in their order and follow the owner's next message, a notice states
  once that the restart stopped the work, and a stopped subagent can
  continue.
* The ANet page is one page without tabs: This computer, Computers, Devices
  and Collaborators in one column, a detail panel for each row, and *Pair a
  device* with a QR code for ANet Hi and the card pairing for ANet Card
  (:doc:`computers`). The settings of ANet move to the new Settings group
  ANet: Sharing, Delivery, Services, Components and Diagnostics.
* Coding and expert features are hidden by default. Settings > Advanced
  features has four switches, Coding tools, Agent details, Automation details
  and Connections, that reveal them. Existing installations keep the
  surfaces they use; the first run offers *Everyday* and *Coding*
  (:doc:`developer-mode`). The developer mode switch moves to Settings >
  Developer > Developer tools.
* Settings > Notifications: switches for Needs you, requests and failures of
  other computers, failed tasks, and finished tasks started on this computer.
  Subtasks never notify. Deep links open *Needs you*, a task, a request, the
  ANet page or a Settings page; they never send, answer or change settings.
* The tray menu holds *Needs you (n)*, *New task*, *Show ANet One* and
  *Quit*; the Dock menu holds *Needs you (n)* and *New task*.
  The Go menu lists the places and the task navigation.
* The everyday copy in English and Simplified Chinese uses the task
  vocabulary of :doc:`task-states`; some technical settings keep earlier
  words, and the other shipped languages carry the renamed labels. The check
  ``copy-terms`` refuses the renamed words in the English and Chinese message
  files, and the list of words that are never used in those of the task
  screens (:doc:`fork/checks`).
* Carries anet 0.4.0, ANet Inbox 0.4.0 and, on macOS, local core 0.3.3.

4.9.1 (2026-12-13)
==================

* ANet One for Windows on x64, as an installer for Windows 10 version 1809
  and later. The installer is not signed with a code-signing certificate:
  Microsoft Defender SmartScreen asks for confirmation before it runs
  (*More info*, then *Run anyway*), and ANet One does not update itself on
  Windows; a newer version is installed by running its installer. On
  Windows, ANet One carries and installs the anet daemon only, as
  ``%LOCALAPPDATA%\Programs\anet\anet.exe``, without administrator
  rights; ANet Inbox and the local core do not run there (:doc:`guide`,
  section 1.1).
* ANet One carries anet 0.4.0, which runs every identity of a computer in
  one node process and converts the node's data at its first start; anet 0.3
  cannot read the converted data. Before anet 0.3 is replaced, ANet One
  checks that the disk has the space the conversion needs and otherwise
  leaves anet 0.3 in place (:doc:`guide`, section 1.2).
* Edits in the conversation of a session show invisible and
  direction-changing characters as codes, as the rest of the text from
  agents does.
* A link from an agent or another computer whose text is the address of
  another host shows the real host beside it.
* A session that the conversation log store had removed is restored without
  the entries that its deletion had not yet reached.
* Carries anet 0.4.0, ANet Inbox 0.3.2 and, on macOS, local core 0.3.3.

4.9.0 (2026-12-12)
==================

* Tasks becomes its own destination in the navigation, with the number of
  requests waiting for the owner. The list groups sessions, tasks and
  requests as *Waiting for you*, *Working* and *Recent*, and the selected
  entry opens beside it as one continuous conversation with its open
  requests (:doc:`tasks`).
* Text from agents and other computers is shown as formatted Markdown:
  raw HTML is shown as text, remote images are never loaded, links open
  only in the system browser, formulas and diagrams are shown as their
  source, and the text cannot cover the risk label, the command or the
  answer options of a request.
* Invisible and direction-changing Unicode characters in commands, paths,
  tool labels and texts from agents and other computers are shown as framed
  codes such as U+202E, so that a command awaiting approval can no longer
  appear reordered or partly hidden.
* Conversation log storage: ANet One keeps a local copy of the conversation
  logs of this computer and of the owner's other computers, synchronised in
  the background, so that sessions open at once and remain readable while a
  computer cannot be reached. The limit, 100 MB by default, applies to the
  space on disk and is set in Settings > General; *Off* deletes the copy.
  The copy is readable by the owner's account only, follows each ANet
  Inbox's transcript switches, and deleted logs are removed from the files.

4.8.2 (2026-12-12)
==================

* Sessions on the ANet page (:doc:`tasks`): the turns of a Claude Code
  session form one row with the session's state (Working, Waiting for you,
  Idle, Ended) and the tool now running or the last reply. The session view
  lists each turn's prompt, steps and result and answers open requests in
  place.
* The compact conversation of a session, read from the computer's ANet
  Inbox only while the Conversation tab is open: prompts, replies and tool
  calls, with the input and the changes of a tool call on request. It is
  available where that Inbox has the switch ``transcripts`` on.
* Continue on a computer: a prompt to an ended session runs its next turn on
  that computer, where its ANet Inbox has the switch ``resume`` on.
* Allow for this session: a request of medium risk or below can be allowed
  for the rest of the session (for a shell command, the same command).
* Add a computer, My computer: the pairing text is the first element, in a
  labelled field; the steps that produce it on the other computer are
  collapsed (:doc:`computers`).
* ANet One carries ANet Inbox 0.3.2 (contract 1.2), and the installation
  steps for another computer use it.

4.8.1 (2026-12-12)
==================

* Explanations move into information hints: an (i) after a title or label
  shows the explanation on hover or keyboard focus. Titles, states, values,
  warnings that bear on a decision, errors and actions stay visible. The
  copy is condensed in every language.
* The local core no longer stays *Starting* when its process runs without
  answering: ANet One restarts that process once, and a core that still
  does not answer is reported as failed with the process that holds the
  core's lock.
* ANet One carries ANet Inbox 0.3.1 and the local core ANet Local 0.3.3.
  Cards with firmware 0.6.0 receive requests during quiet hours without a
  sound or the screen, and answer free-text questions by voice; cards with
  older firmware receive such requests when quiet hours end (:doc:`tasks`).
  ANet Local 0.3.3 registers each card with the features its firmware
  declares. An ANet Inbox installed outside its default directory no longer
  replaces the default Inbox's login service.
* The installation steps for another computer use ANet Inbox 0.3.1.

4.8.0 (2026-12-12)
==================

* ANet One's sessions are tasks of ANet Inbox. A session that runs for a
  minute or more, or asks a decision, appears on the paired devices; its
  questions and plan approvals can be answered there, its milestones reach
  phones and computers, it ends with its result, and the owner's messages
  and cancellations reach the session. A device's answer reaches the session
  exactly as an answer in the conversation would. The switch *Route this
  computer's sessions through ANet Inbox* in Settings > General, on by
  default, turns this off (:doc:`tasks`).
* The ANet page lists the tasks of every agent on this computer, with their
  timeline, their open requests, a message box, *Cancel task* and starting
  held messages as a new task. Every request form of ANet Inbox's contract
  1.1 has an answer form: questions with options and free text, multiple
  choice, several questions, plan approval and requests of MCP servers.
* A new Routing tab edits the routing policy of ANet Inbox: the devices that
  receive each kind of message, agent rules in order, applications, quiet
  hours, the progress interval and card budget, waking phones, follow-up
  tasks, masking secrets and retention, with *Restore defaults*.
* The Components section has an *Agent connections* card for Claude Code:
  ANet Inbox's hooks (decisions on the paired devices; progress and
  messages) and its MCP server. Nothing is installed automatically; each
  change is planned by ANet Inbox, shown in full in one confirmation and made
  only after it.
* While no ANet One window is in front, new requests and failed tasks of
  other agents raise a system notification with the agent and a short
  summary, which opens the request. The switch *Notify about other agents'
  requests*, on by default, turns this off.
* On a phone in remote control, the new answer forms follow the existing
  rule: a high-risk request can only be denied unless *Phone approval of
  high-risk requests* is off, and answers apply once. The Routing tab is
  read-only and Agent connections are not offered.
* With ANet Inbox 0.1.0 the Tasks section and the Routing tab state that the
  installed Inbox does not offer them, and everything else works as before.
  When ANet Inbox is stopped, sessions and windows are not delayed.
* A new Computers tab on the ANet page lists the computers whose ANet Inbox
  this computer has joined, with their open tasks and waiting requests,
  *Check*, *Refresh tasks* and *Remove* after a confirmation. *Add a
  computer* explains how to install ANet Inbox on another computer, with the
  checksum check of the installation script and ``anet-inbox pair``, and
  joins with the pairing text after showing the other computer's name and
  AID for comparison; another person's computer is added by its AID
  (:doc:`computers`).
* The Tasks section lists the tasks of the joined computers beside this
  computer's own, with a filter by computer. A task of another computer is
  read again from it when opened; its requests have the same answer forms,
  and the owner can send messages, cancel it and give a computer a new task.
  The list follows ANet Inbox's change signal. A request of another person's
  computer can be allowed only at low risk and only once.
* A new Collaborators tab manages collaborator grants: another person's
  computer may view, answer low-risk requests once, send messages to or give
  new tasks in named threads of this computer for 1 to 30 days. The form
  applies ANet Inbox's rules before sending and states its refusals by
  reason; *Revoke* ends a grant after a confirmation, and *Show all* lists
  expired and revoked grants.
* On a phone in remote control, the tasks of other computers are readable
  and answerable under the existing rules; adding, checking and removing
  computers and creating or revoking grants are not offered, and the Host
  refuses them.
* With ANet Inbox 0.2.0 the Computers and Collaborators tabs and the tasks of
  other computers state that the installed Inbox does not offer them; a
  computer that cannot be reached never delays the window.
* The HTTP server of ANet One (``packages/server``), when started without
  ``ANET_ONE_SERVER_HOST`` or ``HOST``, listens on ``127.0.0.1`` only;
  earlier versions listened on every network interface. An explicit
  address other than a loopback address without
  ``ANET_ONE_SERVER_AUTH_TOKEN`` is still honoured and prints a warning.
  ``anet-one --web`` is unchanged: it listens on ``127.0.0.1`` unless
  ``--host`` is given, and protects other addresses with an access token.
* While developer mode is on, *Settings > Developer > Prompts* has *Export*
  and *Import*. Export writes only the prompts whose saved text differs from
  the default, selected in a list, to a versioned JSON file chosen in the
  system save dialog. Import reads such a file as untrusted input, lists
  every entry with its effect (a change, equal to the default, written for a
  different default, the same as the current text, an unknown or repeated
  id, or placeholders that do not match) and applies only the selected valid
  entries; an entry that fails leaves its prompt unchanged and is reported.
  Neither is available from a phone. The file format is documented for
  files written by hand (:doc:`developer-mode`).
* Messages of the Developer pages that contain a count, such as the number
  of saved overrides, now use the plural forms of each language instead of
  showing the message pattern.
* ANet One carries ANet Inbox 0.3.0 and the local core ANet Local 0.3.2,
  and replaces older installed versions at the first start. Inbox 0.3.0
  wakes paired phones with a call that carries no content, follows the
  tasks of other computers, keeps collaborator grants and can be installed
  on a computer without ANet One. ANet Local 0.3.2 adds the cards and
  phones paired with it to the ANet Inbox of this computer, and its phone
  pairing code also names that Inbox, so one code pairs a phone with both.

4.7.0 (2026-12-12)
==================

* Settings > Security and control lists each protection that ANet One
  applies, with one switch, what it does and what changes when it is off.
  Every protection is on by default. *Full control* turns all of them off
  after a confirmation that lists them, and turning it off restores each
  switch as it was. A phone in remote control shows the page read-only
  (:doc:`control`).
* *Configuration protection*, on by default: an agent asks before it
  changes the settings, credentials, prompt overrides or agent configuration
  of ANet One, in every permission mode, also in Full access. Reading these
  files is not affected.
* Records on this computer: application and agent log files, usage
  records, the model input and output record and session debug snapshots
  each have a switch on the same page. Every switch is off for new
  installations, and **the upgrade to this version turns every switch off
  once**; a switch turned on afterwards stays on. The earlier *Record model
  I/O* switch in Behavior and tools moves to this section. Conversations,
  settings, credentials and paired devices are not affected.
* With log files off, nothing is written to log files by the desktop
  application, its services, the agents it starts or the local core, whose
  LaunchAgent then sends its output to ``/dev/null``. Help > Export logs is
  available only while log files are on, and otherwise states why.
* With usage records off, the Usage page shows an empty state with the
  switch. Turning a switch off offers to delete what that switch recorded so
  far.
* Requests to model providers and configured services no longer carry an
  ``x-request-id`` header. Start-up timing lines and the sampling of free
  disk space during start-up are removed.
* *Developer mode*, off by default, in Settings > Security and control of the
  desktop application. Turning it on requires a confirmation that states the
  risks of edited prompts; while it is on, the Settings navigation shows the
  indicator *Developer mode* and the page *Developer > Prompts*. A phone in
  remote control can neither change the switch nor edit prompts
  (:doc:`developer-mode`).
* Every prompt that ANet One sends to a model or writes into a model context
  is declared in a prompt registry, 405 in all, with an id, the files that
  use it, its placeholders and its default text. The defaults are the texts
  of 4.6.0, byte for byte.
* Developer > Prompts lists the prompts by component, with search, the
  default beside the edited text, a diff, and a three-way comparison for an
  override based on an earlier default. Saved overrides are files in
  ``~/.anet-one/v2/prompts`` and apply from the next model request, without a
  restart. An override must keep the placeholders of the prompt; the page
  names missing and unknown placeholders and refuses to save it otherwise.
* A session's stored system prompt is rebuilt once when the set of prompt
  overrides changes. Sessions of users who never edit a prompt keep their
  stored system prompt.
* The skills of the bundled plugins are listed read-only on the same page,
  with *Open in folder*.
* ANet One carries ANet Inbox 0.2.0 and replaces an installed 0.1.0 at the
  first start. Inbox 0.2.0 implements contract 1.1 (tasks, progress, request
  forms and free-text answers, answers that name the surface they came
  from), routes messages to the owner's devices by a stored policy (quiet
  hours for cards from 22:00 to 07:30, a card budget with an hourly digest,
  progress coalescing, the phone wake switch on by default), masks secrets
  in what agents send, and offers Claude Code hooks in three profiles
  (decisions, progress, messages) that are installed only by
  ``anet-inbox hooks install claude`` after a confirmation. Devices of
  contract 1.0, including today's card firmware, receive exactly what they
  received before.

4.6.0 (2026-12-11)
==================

* ANet One contains no event tracking, telemetry or installation
  identifiers. The OpenTelemetry exporters, the event producers of the
  application and the agent, the resource sampling pipelines, the periodic
  metric log lines, the device identifier sent with model requests and the
  identifying headers sent to providers and MCP servers are removed.
  :doc:`fork/services` lists every network request ANet One makes.
* Network use: ANet One contacts the configured model provider, the update
  feed on GitHub Releases, the services the owner configures, and the
  addresses the agent is asked to fetch. Build tools and the Android shell no
  longer report usage. Images from remote addresses in conversations are
  shown as a placeholder that names the host and load when selected; site
  icons in the browser are taken from the page itself.
* Prompts carry no content restrictions: the security refusal clause, the
  pronoun rule and the quotation limits of web fetch extraction are removed.
  A session recorded by an earlier version whose stored system prompt
  contains a removed clause rebuilds it once.
* Sharing a conversation no longer waits for a moderation verdict. The
  privacy confirmation before publishing remains.
* Like and Dislike on replies are removed. The onboarding record keeps only
  whether onboarding was completed.
* Local records: crash capture and memory diagnostics are removed.
  Help > Export logs exports the application and agent logs and the
  configuration only. Recording of model input and output (the trajectory
  pane) is off unless it is turned on in Settings. At the first start of this
  version, files left by the removed mechanisms, such as
  ``telemetry-state.json`` and crash dumps, are deleted once.
* Plugins, skills and generated pages load only bundled or inline resources:
  map data and ``topojson-client`` are bundled, the design skills use system
  fonts, and the document renderers block network requests. Visualizations
  generated by earlier versions that load scripts from a CDN no longer load
  them. The document skills no longer add watermarks, disclaimers, AI labels
  or brand rules, and no longer install software or switch package mirrors
  without being asked.
* Protections are unchanged: permission prompts, risk classification, secret
  redaction, private-network guards, sandboxing, prompt-injection framing,
  the confirmation before sharing, and update verification.

4.5.1 (2026-12-11)
==================

* The local core is version 0.3.1. Its node setup no longer stops with
  "anet doctor --json gave no answer": the doctor report is used whatever
  its exit status, standard error is read apart from the JSON report, and
  the time limit is 60 seconds and holds when the command prints nothing.
  When doctor gives no report, the identity and hub state reported by
  ``anet status`` are used and the setup continues; the step names the
  reason doctor gave (for example its exit status and first line), so that
  it can be looked into.
* The ANet page subtitle names the local services and devices of this
  computer, not only ANet Inbox.

4.5.0 (2026-12-11)
==================

* The local core is part of ANet One. On macOS it runs in the background as a
  per-user launchd agent (``chat.anet.one.core``) from inside the application
  bundle; ANet One no longer installs or opens a second application. The
  Components section shows the local core with its state, version, Start,
  Stop and Restart, the permissions it needs, and the switch "Keep the local
  services running when ANet One is closed" (on by default).
* Migration: when ``/Applications/ANet Local.app`` is present, ANet One reads
  its devices and services, keeps a copy of its stored keys, turns off its
  login item, asks it to quit, moves it to
  ``~/Library/Application Support/ANet One/component-backups`` and starts the
  embedded core on the same data. Devices, services and the node are compared
  afterwards; the backup is kept for 30 days, or until the owner decides when
  they differ. "Restore the earlier version" in Components puts it back.
* The ANet page has the sections Overview, Devices, Services, Models, Data,
  Diagnostics and Components. Devices pairs cards (pairing window with code
  confirmation) and phones (one-time QR code), renames and removes devices and
  changes card settings. Models manages provider keys, which are write-only,
  detected local OpenAI-compatible services and the other engines. Data shows
  storage, personal memory and recordings. Diagnostics shows the node, the
  card gateway, sync, the capability interface, usage, the access policy, file
  locations and permissions. Sections refresh when the core reports a change.
* Mobile remote control shows all core sections read-only, without keys,
  pairing or Components. Systems other than macOS have no local core and
  show only the Services notice.
* Release: the carried core must be version 0.3.0 or later and signed by the
  same Developer ID team (:doc:`fork/release`).

4.4.0 (2026-12-11)
==================

* Services: the ANet page has sections. "Services" manages what ANet Local
  provides on the same computer: starting and stopping local inference,
  setting up the node and registering it with a hub, and for each service the
  switch, the engine, the sharing scope (my devices, named users, everyone),
  named users with label, expiry and their own limits, limits per caller
  class, and the usage of the last 24 hours by caller. "Models" chooses and
  downloads the local model. ANet Local 0.2.0 or later is required; an older
  one is reported as such (patch 0066).
* Permission requests of ANet One's own agent are offered to the owner's
  devices through ANet Inbox; the first answer wins. The setting "Offer
  permission requests to my devices through ANet Inbox" is on by default
  (patch 0053).
* Mobile remote control shows the ANet page. A phone session cannot allow a
  high-risk request, and it sees Services and Models read-only.
* Updates: release builds for macOS check the GitHub releases of the
  repository for a newer version (:doc:`fork/release`).
* Fixed: on first launch the model provider settings showed a loading state
  without end; they now show the presets (patch 0054).
* Fixed: the working indicator of a conversation drew the letter mark of the
  upstream product; it is a neutral grid (patch 0055).
* Empty model responses state the provider, the model and the finish reason
  as returned (patch 0056).
* The plugin marketplace has no Community segment (patch 0057).
* Interface: symbol glyphs and emoji replaced with icons or words; icons
  morph between the states of a control; one set of motion tokens; charts and
  data tables drawn by one in-tree module; ``recharts`` and eight unused
  dependencies removed (patches 0052, 0058 to 0061, 0064, 0065).
* Identifiers: the built-in theme ids are ``anet-light`` and ``anet-dark``
  and the agent runtime identifier is ``anet-one-agent``. Values saved by
  4.2.0 and 4.3.0 are migrated or still read. After the upgrade, a build
  older than 4.4.0 does not list the migrated tasks; the data is intact
  (patches 0051 and 0063).

* ANet components: the desktop package carries the anet daemon, ANet Inbox
  and, on macOS, ANet Local. On first launch, and after an update that
  carries newer versions, ANet One installs the absent or older components in
  the background and shows a notice with the progress. Equal or newer
  versions are never replaced.
* The ANet page has a section "Components" that lists each component with its
  version, state and location, and offers Install, Update, Repair and
  Uninstall. The switch "Install and update ANet components automatically" is
  on by default; a component uninstalled there is not installed again
  automatically.
* The components are installed for the current user without administrator
  rights: ``~/.local/bin/anet``, ``~/.local/bin/anet-inbox`` (registered with
  its own ``install --service`` command) and ``/Applications/ANet Local.app``.
  Previous versions are kept (``*.anet-one-prev``, and
  ``~/Library/Application Support/ANet One/component-backups`` for ANet
  Local). ANet One does not create the node identity, start the daemon or
  change its configuration.
* Release builds take the components from ``ANET_ONE_COMPONENTS_DIR``
  (``scripts/components-bundle.mjs``); the macOS build signs them with the
  application's identity before notarisation. See :doc:`fork/release`.

4.3.0 (2026-12-10)
==================

* ANet page: the main navigation has an entry "ANet". The page shows the
  state of ANet Inbox on the same computer: the connection and the anet node,
  the owner's devices (ANet Card, phones, computers), the requests that wait
  for a decision, with Allow and Deny, and the conversations with agents such
  as Claude Code, with a message box (patch 0050).
* ANet One talks only to ANet Inbox, over its local socket
  (``$ANET_INBOX_DIR/run/inbox.sock``, by default under ``~/.anet-inbox``). It
  does not contact the anet daemon or the hub, and it stores no Inbox data.
  Allowing a high-risk request needs a second confirmation. The page is not
  offered to mobile remote control.
* Without ANet Inbox the page states that it is not installed and shows the
  install command. Windows is not supported by the Inbox link.

4.2.0 (2026-12-10)
==================

The ANet One tree is derived again, from upstream release 4.2.0, by script.

* The ``upstream`` branch holds upstream release 4.2.0 unchanged (tag
  ``upstream/v4.2.0``). The snapshot derived from upstream release 3.18.0 is
  kept as the tag ``legacy/3.18.0``.
* ``scripts/anet-rebrand.mjs`` renames the tree: package scope ``@anet-one/``,
  command ``anet-one``, data directory ``.anet-one``, environment variables
  ``ANET_ONE_*``, URL scheme ``anet-one``.
* ``scripts/anet-checks.mjs`` adds the naming checks, run in CI against a
  recorded baseline.
* ``scripts/anet-sync.mjs`` builds the tree for an upstream release.
* The first patch adds the derivation statement to ``NOTICE.md``; the second
  adjusts a test and two pinned hashes that the rename changes.
* The application id is ``chat.anet.one`` (``chat.anet.one.preview`` for
  the preview build); helper bundle ids, the server's service units and the MCP
  ``_meta`` namespace use the same prefix. Release files are named
  ``ANet-One-<version>-<platform>-<arch>``. Development builds use
  ``chat.anet.one.development`` on macOS and Windows.
* The browser extension has an ANet One key pair and therefore its own
  extension id, and its bridge uses ports 47851 to 47854, so ANet One and the
  upstream product can be installed and run side by side.
* Package metadata names Agent Network as maintainer
  (``dev@anet.chat``) and the GitHub repository as homepage; the About window
  states "Copyright (c) <year> Agent Network".
* Brand: the application icons, the favicon, the browser extension icons and
  the installer window are drawn from the ANet speech-bubble mark and the
  Agent Network badge (``scripts/anet-brand-assets.mjs``); the interface
  defaults to English. The interface follows the brand's monochrome palette
  on a black canvas, with neutral status colours, Inter as its typeface and
  the brand's radius and motion values.
* Online services: a product module holds the addresses of every online
  service; all are empty by default, and an empty address turns the feature
  off. Model requests are no longer rerouted to the vendor's gateway and no
  longer carry device, system, language or time zone information.
* No vendor services: telemetry, rewards, voice input, the vendor-hosted
  plugins, usage quotas, the highspeed card, the off-peak plan, feedback,
  sign-in, coding plans and account providers are removed (patches 0015 to
  0047, listed in :doc:`fork/patches`). ANet One starts
  without an account and opens the model settings while no provider is
  usable. Provider configuration files move to schema version 2.
* Model providers: a gravitex preset (API key only) and an optional ANet model
  service that appears when ``ANET_ONE_MODEL_SERVICE_URL`` is set.
* The names of the upstream product, its vendor and its model family are
  removed from comments, copy, documentation, tests and model request headers
  (patch 0048). Two internal identifiers that need a stored-data migration
  remain: the runtime identifier ``glm`` and the theme ids ``zai-light`` and
  ``zai-dark``.
* macOS: the Apple silicon build is signed with a Developer ID certificate,
  notarised and stapled on a build Mac (:doc:`fork/release`). There is no
  Intel build.
* The README is written in English and Chinese, and the developer guide is in
  ``docs/development.md``.
* ``patches/anet/remove.txt`` lists the upstream files that the fork does not
  carry: upstream's internal engineering documents (``docs/`` except
  ``docs/testing/`` and the conversation case catalog, and
  ``apps/anet-one-cli/docs/``), 2,700 files.
* Verified on Linux against upstream release 4.2.0 on the same host: the
  renamed lockfile installs unchanged; ``pnpm typecheck`` passes; the
  engineering tests (1 176), the adapter tests (583) and the bootstrap tests
  (237) give the same result as upstream, test by test.
