# ANet page and the local ANet Inbox

## Product rules

- ANet One is the desktop surface of the ANet ecosystem. It never talks to the anet daemon or
  the hub. Its only partner is ANet Inbox, a resident program on the same computer that links
  the owner's devices (ANet Card, ANetHi, other computers), the agents that run on the computer
  and the anet daemon.
- The main navigation has an entry "ANet" below the plugin marketplace. It opens the ANet page
  in the workspace main area, like Automations and the plugin marketplace. The back command
  returns to the conversation. The entry is shown only when the window's local Host offers the
  ANet Inbox service: the desktop application, the web client served by `anet-one --web`, and
  mobile remote control of such a computer (see "Mobile remote control").
- The page opens on its Overview tab, which has five sections. The Routing tab follows it (see
  "Routing tab"); the further tabs Devices, Services, Models, Data, Diagnostics and Components
  are described in `specs/anet-local-core-link.md` and `specs/anet-components.md`.
  1. Connection: whether ANet Inbox answers, its name, version and node AID, and whether the
     anet node is running.
  2. Devices: the owner's devices known to the Inbox (cards, phones, computers, registrars),
     with kind and when each was last seen.
  3. Pending approvals: requests that wait for the owner, each with the answer form of its
     kind (see "Answer forms"). Allowing a high-risk request needs a second, explicit
     confirmation. Requests decided in the last minute stay visible with their outcome.
  4. Tasks: the tasks of every agent on this computer (see "Tasks section").
  5. Conversations: this computer's recent messages grouped by thread, and the recent messages
     of each Inbox this computer belongs to, with a message box that sends to an agent (on this
     computer or on such an Inbox) or to all of the owner's devices.
- When the Inbox is not installed, the page shows a short explanation, the install command
  `anet-inbox install --service` and a "Check again" action, and nothing else. On Windows the
  page states that the Inbox is not supported. When the Inbox exists but does not answer, the
  page shows the reason and "Check again".
- Status is told by shape and text (solid dot, hollow ring, words), never by colour alone.
  Copy is formal, without exclamation marks, in all ten interface languages.
- A permission request of ANet One's own agent runtime is also offered to the owner's devices
  through the Inbox, and the first answer applies (see "Permission bridge"). The setting
  "Offer permission requests to my devices through ANet Inbox" in General settings turns this
  off; it is on by default and has no effect without the Inbox.
- ANet One's own sessions are tasks of the Inbox: their questions and plan approvals reach the
  owner's devices, their milestones reach phones and computers, and the owner's messages and
  cancellations reach the session (see "Task routing"). The setting "Route this computer's
  sessions through ANet Inbox" turns this off; it is on by default.
- While no ANet One window has the focus, new requests and failed tasks of other agents raise a
  system notification that opens the request (see "Notifications"). The setting "Notify about
  other agents' requests" turns this off; it is on by default.
- Every routing behaviour is a switch of the owner. Nothing is collected: ANet One keeps no
  record of tasks, answers or notifications.

## Ownership and boundaries

| State                                                 | Owner                                                                              | ANet One keeps                                                |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Devices, requests, messages, threads, decisions       | ANet Inbox (its own database)                                                      | Nothing. Each poll reads the current state.                   |
| Connection state                                      | ANet Inbox service in the Host (`packages/services/src/anet-inbox`)                | Nothing; every call checks the socket again.                  |
| Page state (last replies, polling, in-flight answers) | `useANetInbox` in `packages/ui/src/anet-link`                                      | Memory of the open page only.                                 |
| Asks created by the permission bridge                 | ANet Inbox                                                                         | Ask id and phase in Host memory until the local request ends. |
| Permission bridge setting                             | ANet One settings (`anetInboxPermissionBridgeEnabled`)                             | One boolean, default on.                                      |
| Tasks, their messages, inputs and requests            | ANet Inbox                                                                         | Nothing. The Tasks section reads them while it is visible.    |
| Routing policy (quiet hours, budgets, agent rules)    | ANet Inbox (`/v1/routing`)                                                         | The unsaved draft of the open Routing tab only.               |
| Task router state (session to task, open requests)    | Task router in the Host (`taskRouter.ts`)                                          | Host memory until the session ends or the Host exits.         |
| Task routing and notification settings                | ANet One settings (`anetInboxTaskRoutingEnabled`, `anetInboxNotificationsEnabled`) | One boolean each, default on.                                 |

ANet One stores no Inbox data: no file and no database row. Its only persisted state is the three
settings above. An absent value reads as on; nothing is migrated.

- The Host service is registered by `createLocalServices` for the `desktop-local` and
  `standalone-server` authority modes, on channel `anet-inbox`. A desktop-attached remote Host
  does not register it: the remote computer's Inbox is not the owner's desktop Inbox.
- The renderer and the web client create the proxy only when the connection declares the
  capability (`anetInboxService: true`): the desktop base attachment, the `anet-one --web`
  connection and the mobile remote-control connection. Remote workspace scopes do not.
- An answer given through the Host counts as an answer of this computer, which may allow
  high-risk requests. Mobile remote-control attachments therefore receive a restricted
  instance of the service (see "Mobile remote control").
- Windows named pipes are out of scope; the service reports `unsupported` on Windows.

## Mobile remote control

The ANet page is available in mobile remote control. On a phone it opens from the task home
navigation as a content page titled "ANet". The back command returns to the home page and
restores the conversation as the content page.
The sections stack in one column; device rows show the last-seen time under the name below the
`sm` breakpoint. The phone also shows the core tabs (Devices to Diagnostics), read-only, and never
the Components tab (`specs/anet-local-core-link.md`, "Mobile remote control").

One protection is kept: a call from a mobile remote-control session cannot allow a high-risk
request (`risk >= 2` or kind `p0raw`, reported by the Inbox as `highRisk`). Reading, denying,
answering lower-risk requests and sending messages are allowed.

- Caller identity. The phone never states its own mode. For each relay attachment, the Electron
  main process creates a `MessagePort` and sends `AttachServicePort` with
  `clientMode: "web-remote-replayable"` (`webRemoteControlSharedHostAttachments.ts`). The Host
  creates one `ChannelServer` per port (`exposeServicesOnMessagePort`, `host/index.ts`) and calls
  `exposeWindowHostAttachmentServices` with that `clientMode`. The decision is therefore made
  per attachment when its channels are registered, not per call.
- Enforcement. `windowHostAttachmentRpcPolicy.ts` lists `anet-inbox` in the mobile allowlist and
  registers `scopeANetInboxServiceForRemoteControl(service)` for mobile attachments instead of
  the full service. For a remote workspace scope, the restricted instance wraps this computer's
  service, so the phone always sees the Inbox of the computer it controls. The restricted
  `answerAsk` reads the panel, and when the ask is high-risk and the choice is not the deny
  option, returns `outcome: "refused"` with reason `remote_high_risk` without calling the Inbox.
  Every other answer is forwarded with `hold: false`, so an ask missing from the panel is still
  refused by the Inbox itself (`needs_hold`).
- Interface. With `remoteControl`, a high-risk approval or choice shows its details, Deny only,
  and the sentence "High-risk requests can be allowed only on the computer itself or on a
  phone or computer paired with ANet Inbox." A refused answer shows the matching explanation.
- Answer forms. The restricted `answerAsk` forwards `choice`, `choices`, `values` and `text`
  with `via: "remote-control"`, so that the Inbox applies its own rule for remote surfaces
  (at most medium risk, once). Any answer to a high-risk request other than the deny option
  alone (several choices, values, free text, or the deny option with text) counts as allowing
  and is refused with `remote_high_risk`. The scope `task` is never forwarded: a phone answers
  once.
- The switch "Phone approval of high-risk requests" (Security and control,
  `remoteHighRiskApproval`) lifts this protection when the owner turns it off: answers are then
  forwarded without `via`, with the phone's own confirmation (`hold`).
- Tasks. The Tasks section, task details, the owner's messages, cancellation and starting held
  messages work on the phone as on the computer. "Open conversation" is not offered.
- Routing. The Routing tab is read-only on the phone: it shows the policy and a note, and the
  restricted service refuses `updateRouting` and `resetRouting` with `remote_read_only`
  without calling the Inbox.
- Agent connections and notifications. The Components tab, and with it Agent connections, is
  not offered on the phone (the components channel is not on the mobile allowlist). The
  restricted service reports no attention events, so the phone raises no desktop notification.

## Interface to ANet Inbox

HTTP/1.1 with JSON over the Unix socket `<inbox dir>/run/inbox.sock`, where the Inbox
directory is `$ANET_INBOX_DIR` (made absolute) or `~/.anet-inbox`. Requests used:

| Service method               | Requests                                                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getStatus`                  | `GET /v1/status`                                                                                                                                                                     |
| `listDevices`                | `GET /v1/devices`                                                                                                                                                                    |
| `getPanel`                   | `GET /v1/panel` and `GET /v1/messages?limit=100`                                                                                                                                     |
| `answerAsk`                  | `POST /v1/panel/answer` `{id, inbox, choice, hold}`                                                                                                                                  |
| `sendMessage` to an agent    | `POST /v1/panel/send` `{inbox, text}`                                                                                                                                                |
| `sendMessage` to all devices | `POST /v1/notify` `{text, kind: "text"}`                                                                                                                                             |
| Permission bridge: offer     | `POST /v1/ask` (see "Permission bridge")                                                                                                                                             |
| Permission bridge: follow    | `GET /v1/ask?id=<id>&wait=25`                                                                                                                                                        |
| Permission bridge: withdraw  | `POST /v1/ask/cancel` `{id}`                                                                                                                                                         |
| `answerAsk`, contract 1.1    | `POST /v1/panel/answer` `{id, inbox, choice?, choices?, values?, text?, scope?, hold, via}`                                                                                          |
| `listTasks`                  | `GET /v1/tasks?state=open\|ended&limit=N`                                                                                                                                            |
| `getTask`                    | `GET /v1/tasks/{id}`                                                                                                                                                                 |
| `sendTaskMessage`            | `POST /v1/tasks/{id}/message` `{text}`                                                                                                                                               |
| `cancelTask`                 | `POST /v1/tasks/{id}/cancel`                                                                                                                                                         |
| `startHeldMessages`          | `POST /v1/tasks/{id}/followup`                                                                                                                                                       |
| `getRouting`                 | `GET /v1/routing`                                                                                                                                                                    |
| `updateRouting`              | `POST /v1/routing` (JSON merge patch)                                                                                                                                                |
| `resetRouting`               | `POST /v1/routing/reset`                                                                                                                                                             |
| Notifications                | `GET /v1/panel?since=<cursor>&wait=60`                                                                                                                                               |
| Task router                  | `POST /v1/agent/tasks`, `/v1/agent/tasks/{id}/finish`, `GET /v1/agent/tasks/{id}/inbound?wait=50`, `POST /v1/turns`, `POST /v1/ask`, `GET /v1/ask?id&wait=25`, `POST /v1/ask/cancel` |

Contract 1.1 is recognised from `contract` and `features` in `GET /v1/status`. ANet Inbox 0.1.0
reports neither: the task and routing methods then return `supported: false` (the Inbox's 404 or
405 is mapped to it), the task router sends nothing, and the answer body keeps only
`{id, inbox, choice, hold}` plus `via`, which 0.1.0 ignores.

Every method returns either `{state: "connected", ...data}` or an offline state:
`not-installed` (the socket does not exist), `unsupported` (Windows) or `unavailable` with a
reason (`connection-failed`, `timeout`, `bad-response`, `inbox-error`). A refusal of an answer
or a message by the Inbox (HTTP 422, or an acknowledgement with `accepted: false`) is a result
(`outcome: "refused"` with the Inbox's reason), not an offline state.

- Before each call the service checks that the socket exists. If not, it returns
  `not-installed` without connecting, logs nothing and does not retry on its own.
- `unavailable` is logged once per change of reason; repeated polls do not repeat the log.
- Each request has a 5 second deadline and a 4 MiB response limit; no connection is kept
  open between requests. A waiting read (`wait=S`) extends the deadline by `S` seconds and can
  be aborted by its caller.
- Replies are validated; unknown fields are ignored, malformed list entries are skipped.
- Text is trimmed and limited to 4000 characters; a choice is an integer from 0 to 7. An answer's
  free text is at most 2000 bytes, `values` at most 4 entries of at most 8 values each.
- Sending to an agent on this computer uses the Inbox's default thread; the Inbox's local
  interface has no thread parameter for it. The Inbox has no request to address a single
  device: "All my devices" is the only device recipient.

## Polling

```mermaid
sequenceDiagram
    participant Page as ANet page (useANetInbox)
    participant Host as Host: ANet Inbox service
    participant Inbox as ANet Inbox (Unix socket)
    Note over Page: page visible (main view, workspace shown, document visible)
    Page->>Host: getStatus, listDevices, getPanel
    Host->>Host: socket exists?
    alt socket missing
        Host-->>Page: not-installed
        Note over Page: status every 10 s only
    else socket present
        Host->>Inbox: GET /v1/status, /v1/devices, /v1/panel, /v1/messages
        Inbox-->>Host: JSON
        Host-->>Page: connected + data
        Note over Page: panel every 2 s, status and devices every 10 s
    end
    Page->>Host: answerAsk / sendMessage (owner action)
    Host->>Inbox: POST /v1/panel/answer, /v1/panel/send, /v1/notify
    Host-->>Page: outcome
    Page->>Host: getPanel (immediately)
    Note over Page: page hidden: every timer stops
```

- Each timer is a timeout that is armed again after its call settles, so timed calls of one
  kind never overlap. An owner action reads the panel at once; if replies then arrive out of
  order, the reply to the older request is dropped.
- Leaving the page, hiding the workspace (settings overlay, another tab) or hiding the window
  stops every timer. When the page is shown again, a read whose interval has already passed
  since its last reply runs at once; the others wait for the rest of their interval.
- An offline reply clears the page data. When the Inbox answers again, devices and the panel
  are read at once.
- An answer disables the buttons of that request until the panel has been read again.

## Permission bridge

Scope: tool permission requests of ANet One's own agent runtime (reverse RPC
`interaction/requestPermission`), on Hosts that register the Inbox service (`desktop-local`,
`standalone-server`). The local dialog is unchanged; the bridge only adds an Inbox ask.

```mermaid
sequenceDiagram
    participant Runtime as Agent runtime
    participant Host as Host: agent service + bridge
    participant Dialog as Local dialog
    participant Inbox as ANet Inbox
    participant Device as Owner's device
    Runtime->>Host: interaction/requestPermission (re-sent every 1-10 s while pending)
    Host->>Dialog: permission.request (as before)
    Host->>Inbox: POST /v1/ask (setting on, socket present)
    Inbox->>Device: ask
    loop until decided, withdrawn or expired
        Host->>Inbox: GET /v1/ask?id&wait=25
    end
    alt device answers first
        Device->>Inbox: Allow once / Deny
        Inbox-->>Host: allowed / denied, by
        Host->>Runtime: resolveInteraction {optionId: allow_once | deny}
        Host->>Dialog: dialog closes; notice names the device
    else local answer first (any client)
        Dialog->>Runtime: resolveInteraction (ack accepted)
        Host->>Inbox: POST /v1/ask/cancel {id}
    else ask expires at the Inbox
        Inbox-->>Host: expired
        Note over Dialog: stays open, unchanged
    end
```

Mapping (same rules as the Inbox's hook for terminal agents, `internal/hooks` and
`internal/risk`, ported in `permissionAsk.ts`):

| Ask field         | Value                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `text`            | One-line summary of the tool call (`Bash: <command>`, `Edit <path>`, tool name), at most 4000 bytes   |
| `risk`            | Inbox rating of tool and input, raised to the runtime's rating (low 0, medium 1, high and critical 2) |
| `category`        | Inbox category (`read`, `write`, `exec`, `delete`, `send`, `other`)                                   |
| `reason`          | Inbox reason, or `rated N by the agent` when the runtime raised the risk                              |
| `detail`          | `cwd=<workspace path>` and the tool input as JSON, clipped to 4096 bytes                              |
| `thread`          | `anet-one:<workspace directory name>` when that is a valid token, else `anet-one`                     |
| `agent`, `source` | `ANet One`, `anet-one`                                                                                |

Behaviour:

- Options. The Inbox ask carries the Inbox defaults, Allow once and Deny, which map to the
  dialog's `allow_once` and `deny` options. The Inbox contract has no scope for "always allow
  in this project", so devices never widen a grant. Requests whose dialog lacks either option
  are not offered.
- First answer wins. A device answer resolves the local request through `resolveInteraction`
  with the same decision; the dialog closes and a notice states the device. A local answer
  from any client (desktop dialog, phone, bot) is observed from the accepted
  `resolveInteraction` acknowledgement and withdraws the ask. The end of the agent connection
  and 30 seconds without a re-sent request also withdraw it; Host shutdown withdraws it on a
  best-effort basis.
- Absent, slow or failing Inbox. The dialog appears exactly as before and is never delayed:
  the bridge runs beside the request and every call is asynchronous. A missing socket or an
  unsupported system is not logged. Other failures (refusal such as `no_surface`, connection
  errors, timeouts) are logged once per change of reason at debug level. A failed read is
  retried after 1, 2, 5 and then every 10 seconds until the ask's expiry.
- Expiry follows the Inbox (5 minutes by default). An expired ask leaves the dialog open, and
  later re-sent requests do not create another ask.
- High-risk allows from a device follow the Inbox's own rules (hold confirmation on the device).
- Known limit. If a local answer and a device answer arrive within the same instant, the
  runtime keeps the first; the notice may then name the device although the local answer
  applied.

Covered: every tool permission request that the runtime sends through
`interaction/requestPermission` with Allow once and Deny options (for example shell commands
and file edits), whatever the tool.

Not covered: questions to the user, plan approval and MCP elicitation (they use `userInput`);
workflow creation and amendment confirmations (their dialogs carry editable settings);
workspace hook trust review, plugin installation confirmations, operating-system permissions
for computer use and browser site permissions (not runtime permission requests); sessions
that run on a desktop-attached remote Host (SSH, WSL, containers), whose Host does not
register the Inbox service.

## Task routing

Scope: ANet One's own sessions on Hosts that register the Inbox service. The task router
(`packages/services/src/anet-inbox/taskRouter.ts`) observes the sessions index and the
interaction requests of the agent runtime; the mapping is pure (`taskMapping.ts`). It works only
when the Inbox reports contract 1.1 and the setting `anetInboxTaskRoutingEnabled` is on.

| When                                                                            | The router sends                                                                                                                                                                               |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A session starts to run                                                         | `POST /v1/agent/tasks`: agent `ANet One`, app `anet-one`, thread `anet-one:<directory>`, the session title (120 bytes at most), a source reference, `provisional: true`, `visible_after_s: 60` |
| The session asks a question (AskUserQuestion)                                   | `POST /v1/ask` with `task_id`: form `question` or `multi` for one question (its options, free text of 500 bytes), form `questions` for several                                                 |
| The session asks for plan approval (ExitPlanMode)                               | `POST /v1/ask` with `task_id`: form `plan`, risk 1, the plan text as detail (4096 bytes at most)                                                                                               |
| Anything else needing the owner (MCP elicitation, options a device cannot show) | `POST /v1/turns` `{event: "attention"}` with the title only; no content leaves the computer                                                                                                    |
| Every 30 s while the task is visible                                            | `POST /v1/turns` `{event: "plan"}` when the session's plan changed; the item in progress is the milestone                                                                                      |
| While the task is visible                                                       | `GET /v1/agent/tasks/{id}/inbound?wait=50`                                                                                                                                                     |
| The session ends                                                                | `POST /v1/agent/tasks/{id}/finish`: `done` or `failed` with the preview of the last answer, `cancelled` when stopped                                                                           |

- Lifecycle. The Inbox shows a provisional task only after it has run 60 seconds or asked a
  decision; a shorter run leaves no trace on the devices. A new task starts only when a session
  starts to run again. Sessions that disappear from the index are finished after 30 seconds.
- Decisions. Every question and plan approval of every session is routed. ANet One's sessions
  count as away for the Inbox, so the owner's rule for questions applies. The first answer
  wins: a device answer is given to the runtime through `resolveInteraction`, exactly as the
  conversation view would give it; an answer in ANet One withdraws the request
  (`POST /v1/ask/cancel`). Permission requests stay with the permission bridge, which now names
  the task.
- Answers to the runtime. A question's answer is the chosen labels and the free text, joined
  as the conversation view joins them, under the question's text; several questions answer each
  question in turn. Skipping or declining is a decline. Approving a plan is the plan approval;
  keeping on planning is a decline.
- Milestones and progress go to phones and computers; the Inbox's own rules decide whether a
  card sees them.
- Owner messages and cancellation. A message from a device enters the session as the owner's
  input (queued while the session runs). A cancellation stops the run.
- Failures. A missing socket causes no connection and no log. Other failures are logged once
  per kind and reason. The session is never delayed: every call runs beside it.
- A9. A request is answered from outside the conversation view through the same v4
  `resolveInteraction` command that the view sends; the agent runtime accepts it from any
  client and normalises the content of AskUserQuestion (`answers`, `answer_i`, `answer`) and of
  plan approval. No Host or runtime change was needed.

## Tasks section

The Overview's Tasks section reads `GET /v1/tasks` while it is visible: open tasks every 4
seconds and the 8 most recently ended every 20 seconds. Tasks waiting for the owner come first,
then running and queued tasks, then ended ones. Each row shows the status by shape and text
(queued, running, waiting, done, failed, cancelled), the title, the agent and application, the
plan step with its position, and the time of the last change.

A task's detail (`GET /v1/tasks/{id}`, every 3 seconds while open) shows:

- the timeline of the agent's messages, the owner's messages and every request with its
  outcome;
- the open requests with their answer forms (see "Answer forms");
- a reply box (`POST /v1/tasks/{id}/message`; 4000 characters), Cancel task after a
  confirmation, and Start held messages as a new task when the task has ended with messages
  held for it;
- "Open conversation" for a task of an ANet One session on this computer.

With ANet Inbox 0.1.0 the section states that the installed Inbox does not offer tasks.

## Answer forms

Every request form of contract 1.1 has an answer form (`ANetAnswerForm.tsx`; composition in
`domain/answerForms.ts`):

| Form                   | Answer                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------ |
| Approval, confirmation | One button per option; Allow for this task where the request offers the scope `task` |
| Question               | One option, free text, or both, as the request allows                                |
| Multiple choice        | Between `min` and `max` options, and free text where allowed                         |
| Questions (up to four) | One entry per question, each a choice or free text                                   |
| Plan approval          | Approve plan or Keep planning; the plan text is shown                                |
| Elicitation            | Free text or Decline                                                                 |

Free text is counted in bytes against the request's limit. Choosing the deny option is always
possible. Allowing a high-risk request asks for a second confirmation and sends `hold: true`.
The scope `task` is offered only on the computer, for approvals and confirmations below high
risk.

## Routing tab

The Routing tab reads `GET /v1/routing` and edits the owner's policy. Groups:

- Devices: for each class (decisions, task start and end, progress, conversation), whether
  cards, phones and computers receive it; a note counts devices with their own switches.
- Agent rules, in order (the first matching rule applies; `*` matches every thread): routing
  on or off, approvals, questions, progress (milestones, all, off) and card titles. Rules can
  be added (a new rule goes before `*`), moved and removed.
- Applications: Claude Code, ANet One, MCP, command line, scheduler.
- Quiet hours per class with what happens to requests (hold, deliver quietly, deliver).
- Rate: progress interval and card budget per hour.
- Other: phone wake, follow-ups, provisional visibility, long-task threshold, away threshold,
  redaction.
- Retention of content.

Save sends only the changed fields as one JSON merge patch (`POST /v1/routing`); the agent
rules are sent as a whole list. Values the Inbox would refuse are named before saving. Discard
restores the stored policy. Reset restores the Inbox's defaults after a confirmation
(`POST /v1/routing/reset`). With ANet Inbox 0.1.0 the tab states that the installed Inbox has no
routing policy.

## Notifications

While a window listens, the Host long-polls `GET /v1/panel?since&wait=60` and reports each new
request and failed task once; the first read is a baseline and raises nothing. Requests of ANet
One's own sessions are skipped, because ANet One already notifies for them. The renderer shows a
system notification (`showTaskNotification`) when the setting `anetInboxNotificationsEnabled` and
the task notification setting are on; the main process shows nothing while an ANet One window has
the focus and drops duplicates from other windows.

- Content: the agent, the computer of an upstream Inbox, and the request's summary on one line
  of at most 120 characters. Never details, previews, commands, paths or the plan.
- Click: the ANet page opens on its Overview; a request of a task opens the task's detail with
  the request and its form, another request is brought into view in Pending approvals.

## Acceptance

1. Client tests against a fake HTTP server on a Unix socket: paths, methods and bodies of
   every request; reply validation with unknown fields and null lists; HTTP 422 refusals;
   missing socket, refused connection, timeout and oversized or malformed replies.
2. Service tests: `not-installed` without a connection attempt and without a log, `unsupported`
   on Windows, mapping of status, devices, panel, asks and messages, answer and send outcomes,
   input validation, one log per change of the unavailable reason.
3. Interface logic tests: polling plan per connection state and visibility, the reply
   reducer, ask actions (approval, choice, high-risk confirmation, expired, remote control),
   conversation grouping, device kinds and permission bridge notices.
4. Mobile remote control: the restricted service refuses high-risk allows without calling the
   Inbox and forwards other answers with `hold: false`; the Host policy registers the full
   service for desktop attachments and the restricted one for mobile attachments, also on a
   remote workspace scope.
5. Permission bridge against a fake Inbox on a Unix socket: device answers first (allow and
   deny), local answer first (withdrawal, also during creation), Inbox absent (no connection,
   no log), Inbox failing mid-request (one debug log, retries, later answer still applies),
   expiry (dialog untouched, no second ask), high-risk mapping, setting off, excluded tools,
   `no_surface`, watchdog withdrawal and disposal. Mapping vectors are taken from the Inbox's
   risk tests.
6. Read-only live check against a development Inbox: `GET /v1/status`, `/v1/devices`,
   `/v1/panel`, `/v1/messages` through the client. No ask is ever created on a live Inbox by
   automated checks.
7. `pnpm typecheck`, `pnpm architecture:check` (and `--changed`), the tests above and
   `oxfmt --check` on the changed files; `node scripts/anet-checks.mjs` does not exceed its
   baseline.
8. Task router against a fake Inbox on a Unix socket: provisional task and visibility, asks of
   every form and their answers through `resolveInteraction`, local answers withdrawing the
   ask, milestones, owner messages and cancellation, finishing, Inbox 0.1.0 (nothing sent) and a
   stopped Inbox (no connection, no log, the session never delayed). Mapping vectors for titles,
   forms and answers.
9. Tasks, answer forms and routing: composition of every answer form, task ordering and
   timelines, the routing change and its validation; the service's task and routing calls,
   404 and 405 as unsupported; attention events (baseline, own sessions skipped, switch off).
10. Mobile refusals: high-risk answers of every form refused, the task scope never forwarded,
    routing read-only, and forwarding when "Phone approval of high-risk requests" is off.
11. Notifications: content limited to agent, computer and summary; a click opens the request or
    its task.
12. Not covered by automation: the page in a running desktop application and on a phone
    (layout, both themes, narrow widths); answering, sending, the permission bridge, task routing
    and notifications against a real Inbox and real devices.
