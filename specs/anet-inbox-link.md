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
- The page opens on its Overview tab, which has five sections. The Routing, Computers and
  Collaborators tabs follow it (see "Routing tab", "Other computers" and "Collaborators"); the
  further tabs Devices, Services, Models, Data, Diagnostics and Components are described in
  `specs/anet-local-core-link.md` and `specs/anet-components.md`.
  1. Connection: whether ANet Inbox answers, its name, version and node AID, and whether the
     anet node is running.
  2. Devices: the owner's devices known to the Inbox (cards, phones, computers, registrars),
     with kind and when each was last seen.
  3. Pending approvals: requests that wait for the owner, each with the answer form of its
     kind (see "Answer forms"). Allowing a high-risk request needs a second, explicit
     confirmation. Requests decided in the last minute stay visible with their outcome.
  4. Tasks: the tasks of every agent on this computer and on the other computers it has
     joined (see "Tasks section" and "Tasks of other computers").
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
| Other computers this computer has joined              | ANet Inbox (`/v1/upstreams`) and the anet node's allow list                        | Nothing. Check and refresh results live in page memory.       |
| Copy of the other computers' tasks (the mirror)       | ANet Inbox                                                                         | Nothing. The Tasks section reads it while it is visible.      |
| Collaborator grants                                   | ANet Inbox (`/v1/grants`) and the anet node's allow list                           | The unsent form of the open Collaborators tab only.           |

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
- Other computers. The Computers tab is read-only on the phone: the list and Refresh tasks work;
  Add a computer, Check and Remove are not offered, and the restricted service refuses
  `joinComputer`, `addPeerComputer`, `checkComputer` and `removeComputer` with
  `remote_read_only` without calling the Inbox. Joining and removing change this computer's
  memberships and its node's allow list, and Check declares this computer to the other one;
  these are decisions for the computer itself, like the other settings of the ANet page.
- Tasks of other computers. They are readable and answerable on the phone within the rules
  above: a high-risk request of another computer can only be declined, an answer is sent once
  with `via: "remote-control"`, and a request of another person's computer can be allowed only
  when its risk is low. Messages, cancellation and new tasks pass through, as does the panel's
  change signal.
- Collaborators. The Collaborators tab shows the grants read-only: Add a collaborator and Revoke
  are not offered, and the restricted service refuses `createGrant` and `revokeGrant` with
  `remote_read_only` without calling the Inbox, because a grant decides who may use this
  computer's agents.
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
| `listComputers`              | `GET /v1/upstreams` and `GET /v1/upstreams/tasks?state=open&limit=200`                                                                                                               |
| `joinComputer`               | `POST /v1/upstreams/join` `{text}`                                                                                                                                                   |
| `addPeerComputer`            | `POST /v1/upstreams` `{aid, name, peer: true}`, then `GET /v1/upstreams`                                                                                                             |
| `checkComputer`              | `POST /v1/upstreams/{aid}/hello`                                                                                                                                                     |
| `refreshComputer`            | `POST /v1/upstreams/{aid}/tasks/refresh`                                                                                                                                             |
| `removeComputer`             | `POST /v1/upstreams/remove` `{aid}`                                                                                                                                                  |
| `listRemoteTasks`            | `GET /v1/upstreams` and `GET /v1/upstreams[/{aid}]/tasks?state=open\|ended\|all&limit=N`                                                                                             |
| `getRemoteTask`              | `GET /v1/upstreams/{aid}/tasks/{id}[?refresh=1]` and `GET /v1/upstreams`                                                                                                             |
| `sendRemoteTaskMessage`      | `POST /v1/upstreams/{aid}/tasks/{id}/message` `{text}`                                                                                                                               |
| `cancelRemoteTask`           | `POST /v1/upstreams/{aid}/tasks/{id}/cancel`                                                                                                                                         |
| `submitRemoteTask`           | `POST /v1/upstreams/{aid}/tasks` `{thread, text}`                                                                                                                                    |
| `onDidChangePanel`           | `GET /v1/panel?since=<seq>&wait=60` (shared with Notifications)                                                                                                                      |
| `listGrants`                 | `GET /v1/grants[?all=1]` and `GET /v1/upstreams/tasks?state=open&limit=1`                                                                                                            |
| `createGrant`                | `GET /v1/status`, then `POST /v1/grants` `{aid, label, threads, may, max_risk: 0, days\|until}`                                                                                      |
| `revokeGrant`                | `POST /v1/grants/revoke` `{id}`                                                                                                                                                      |
| `listSessions` (1.2)         | `POST /v1/query` `{op: "sessions", state, since?, limit?}`; another computer: `POST /v1/upstreams/{aid}/query` with the same body                                                    |
| `getSession` (1.2)           | `POST /v1/query` `{op: "session", id, before?, limit?}` (or through `/v1/upstreams/{aid}/query`)                                                                                     |
| `getTranscript` (1.2)        | `POST /v1/query` `{op: "transcript", session, before? \| after?, limit?}` (or through `/v1/upstreams/{aid}/query`)                                                                   |
| `getTranscriptEntry` (1.2)   | `POST /v1/query` `{op: "entry", session, seq}` (or through `/v1/upstreams/{aid}/query`)                                                                                              |
| `resumeSession` (1.2)        | `POST /v1/tasks/{id}/message` `{text, resume: true}`; another computer: `POST /v1/upstreams/{aid}/tasks/{id}/message` `{text, resume: true}`                                         |
| `answerAsk`, scope session   | `POST /v1/panel/answer` with `scope: "session"`                                                                                                                                      |

Contract 1.1 is recognised from `contract` and `features` in `GET /v1/status`. ANet Inbox 0.1.0
reports neither: the task and routing methods then return `supported: false` (the Inbox's 404 or
405 is mapped to it), the task router sends nothing, and the answer body keeps only
`{id, inbox, choice, hold}` plus `via`, which 0.1.0 ignores.

ANet Inbox 0.3.0 adds other computers, their tasks and collaborator grants; no field of
`GET /v1/status` announces them, so they are recognised by their routes. ANet Inbox 0.2.0 has
`GET /v1/upstreams`, `GET /v1/grants` (scope grants only) and the panel, but answers the mirror
and join routes with 404 and `POST /v1/grants` with 405: `listComputers`, `listRemoteTasks` and
`listGrants` then return `supported: false` and every other new method reports the reason
`unsupported`. Everything else is unchanged.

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
- A request that the Inbox answers only after contacting another computer (join, hello,
  refresh, a task read with `refresh=1`) has a 25 second deadline: the Inbox itself waits at
  most 20 seconds and then refuses with `timeout`, `unreachable` or `refused`. Such a refusal is
  a result, never an offline state, and no other call waits for it.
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

The same long poll serves `onDidChangePanel`, a signal without content that fires when the
panel's sequence number changes after the first read. It runs only while either has a listener;
while the Inbox's socket is missing it only checks for the socket every 30 seconds.

- Content: the agent, the computer of an upstream Inbox, and the request's summary on one line
  of at most 120 characters. Never details, previews, commands, paths or the plan.
- Click: the ANet page opens on its Overview; a request of a task opens the task's detail with
  the request and its form, another request is brought into view in Pending approvals.

## Other computers

The Computers tab lists the computers whose ANet Inbox this computer has joined (the Inbox's
upstreams). Each row shows the name, whether it is the owner's computer or another person's
(icon and words), the node AID with a copy action, when it was joined, and the number of its
open tasks and of its requests waiting for an answer, counted from the Inbox's copy of its
tasks. The list is a local read, every 10 seconds while the tab is visible.

- Check (`hello`) contacts the computer and shows its ANet Inbox version and contract, and the
  contract it records for this computer; it also declares this computer as a contract 1.1
  device there. Refresh tasks reads the computer's task list into the copy. Both may take up to
  20 seconds, show their progress in the row and keep their result only while the page is open.
- Remove asks for a confirmation that states what happens: this computer leaves that
  computer's device group, its copy of that computer's tasks and conversations is deleted, and
  answers and messages not yet delivered are withdrawn. The other computer keeps this computer
  until it is removed there too.
- Add a computer offers two ways. For the owner's own computer: install ANet Inbox there
  (on a Linux computer without ANet One, download `install.sh` and `SHA256SUMS` of the release,
  run `sha256sum --check --ignore-missing SHA256SUMS`, read the script, run it, then
  `anet-inbox install` and enable the user service; an initialised anet node 0.3.9 or later is
  required), run `anet-inbox pair` there (a pairing window of 3 minutes, `--minutes` up to 10),
  and paste the pairing text. The text is read locally: its format, the time left, and whether
  it is this computer's own; the computer's name and AID are shown for comparison before Join,
  and the code never leaves the text. For another person's computer: this computer's AID is
  shown to be handed over; after that person has made a collaborator grant, the owner enters
  the computer's AID and a name, and it is added as a peer upstream.
- Refusals are shown by reason: `bad_pair`, `bad_aid`, `no_window`, `node_unavailable`,
  `node_refused`, `timeout`, `unreachable`, `refused`, `unknown_request`, `unsupported`, and the
  Inbox's code for any other.
- With ANet Inbox 0.2.0 the tab states that the installed Inbox does not offer other computers.

## Tasks of other computers

The Tasks section lists the tasks of the computers this computer has joined beside its own,
from the Inbox's copy (`GET /v1/upstreams/tasks`): the 50 newest open tasks every 10 seconds
and the 20 newest ended ones every 30 seconds, and at once when `onDidChangePanel` fires. A
filter offers all computers, this computer, or one computer; each row names its computer. The
copy's states map to the section's: `queued`, `running`, `waiting` (with requests still open),
and the ended states.

- Opening such a task shows the copy at once, then reads the task from that computer
  (`refresh=1`, at most about 20 seconds). The reading, its failure reason and
  "Read again from <computer>" are shown; when the computer cannot be reached, the copy stays.
- The conversation lists the agent's messages and latest status, the owner's words written on
  other devices, the requests, and what this computer sent with its delivery state (queued,
  delivered, refused with its reason, not delivered), including cancellation requests.
- An open request has the answer form of its kind (see "Answer forms"); the answer is sent with
  `POST /v1/panel/answer` naming that computer as `inbox`, and is queued for it. A settled request
  states whether the computer accepted the answer, whether it was decided or withdrawn
  elsewhere, whether it expired, or that the computer no longer accepts answers from this
  computer.
- A request of another person's computer can be allowed only when its risk is low, and only
  once (its collaborator grant allows no more, and this computer's Inbox forwards no more);
  otherwise only the deny option is offered with that reason. The scope `task` is never offered
  for it. The same rule applies in Pending approvals; the panel's upstreams carry `peer`.
- The owner can send a message (4000 characters), cancel after a confirmation, and give a
  computer a new task: a thread (empty for that computer's default thread, otherwise a thread
  name of 1 to 32 characters of `[A-Za-z0-9._:-]`) and a text. Each is queued for the computer;
  its result appears in the copy when the computer acknowledges it.
- A notification's click is unchanged: requests of other computers are shown in Pending
  approvals.
- With ANet Inbox 0.2.0 the section states that the installed Inbox does not offer the tasks of
  other computers; this computer's tasks are shown as before.

## Sessions

Contract 1.2 of ANet Inbox (design: anet-research `notes/inbox-contract-1.2.md`) groups the turns
of a Claude Code session. ANet One declares the features `session`, `transcript` and `resume`:
`checkComputer` sends `{contract: "1.2", features: [...]}` with the hello to another computer; this
computer's Inbox serves its local owner without a declaration. The queries are `inbox.query/1`
operations: this computer's Inbox answers them at `POST /v1/query`, another computer's through the
query proxy `POST /v1/upstreams/{aid}/query`, whose refusals arrive as `refused` with that Inbox's
reason (the service reports the reason). A 404, a 405 or `bad_op` means the Inbox (or its proxy)
predates 1.2: `supported: false`.

- Tasks carry `session` (read as `sessionKey`), `turn`, `prompt` and `origin` when the Inbox
  sends them; a task of contract 1.1 is unchanged.
- The Tasks section reads `sessions` (state `recent`) every 5 seconds for this computer and every
  30 seconds for each of the owner's other computers (not another person's), and again on the
  panel's change signal at most every 10 seconds per computer; an Inbox without sessions is asked
  again after 5 minutes. A task is a turn of a listed session when it carries the session's key,
  is its latest turn (`task`), or is a Claude Code task in the thread of a session its computer
  listed (a mirror without keys); turns of a session not listed are grouped into a session built
  from them. Rows: title, computer and directory label, status (Working, Waiting for you, Idle,
  Ended, "<computer> not reachable since <time>" after a failed read), the running tool or the
  last reply, and the time.
- An opened session is read with `session` every 4 seconds (10 for another computer); older
  turns with `before`. Turns show the prompt, the milestones, the result, the running tool and
  open requests with their answer forms; Details opens the turn as a task.
- The conversation view reads `transcript` only while it is open and the window is visible: the
  newest page on opening, `before=first` when scrolled to the top, and `after=last` every 3
  seconds (6 for another computer) while the session is `working`, with up to five pages in a row
  when the Inbox reports more. Tool lines are collapsed; expanding one reads `entry` once (input,
  diff, output). `sub` entries are folded under the preceding Task or Agent line. What was read is
  kept in memory while the page is open, labelled with its time when the computer cannot be
  reached, and dropped for a computer whose Inbox answers `transcript_off`. A session with
  `transcript: false`, or the refusals `transcript_off`, `transcript_gone` and `unknown_session`,
  show one line instead; for the switch, with the command that turns it on:
  `anet-inbox policy set transcripts compact`.
- The message box sends a message to the latest turn; for a session that is `resumable` it offers
  "Continue on <computer>", which sends the text with `resume: true`. The refusals `resume_off`,
  `session_busy` and `unknown_session` are explained in one line; for another computer the text is
  queued and its result appears with the next reading.
- "Allow for this session" (scope `session`) is offered for approvals and confirmations that name
  the scope, at medium risk at most, on the computer only; the phone's restricted service never
  forwards a scope.

## Collaborators

A collaborator grant lets another person's computer work with the agents of named threads on
this computer. The Collaborators tab lists the grants in force (newest first) with the
collaborator's name and AID, the threads, the permissions and the time the grant ends; "Show
all" adds expired and revoked grants, each state told in words. Scope grants created by answers
("Allow for this task") are not listed.

- The tab shows what the collaborator does on their side: in ANet One, Add a computer for
  another person's computer with this computer's AID; with ANet Inbox alone,
  `anet-inbox upstreams add <AID> --name '<name>' --peer`.
- Add a collaborator: one AID, a name, 1 to 16 threads, the permissions (`view`, `answer`,
  `message`, `submit`, each explained) and a duration of 1, 7, 14 or 30 days; `max_risk` is
  always 0. The form applies the Inbox's rules before sending: AID format (59 characters,
  `bafy`, base32), not this computer's node, not a device of the owner's group, a name of 1 to
  32 bytes after control characters are removed, thread names one by one (no patterns), at
  least one permission, 1 to 30 days (or a time within the next 30 days, not both). The Host
  service applies the same rules (`grantRequestProblems`) with the current status, and the
  Inbox checks again. Refusals are shown by reason: `bad_grant` with the Inbox's explanation,
  `node_unavailable`, `node_refused`, `unknown_request`, `unsupported`.
- Revoke asks for a confirmation that states what ends: access to the threads, deliveries still
  waiting for the collaborator, and the collaborator's place on the node's allow list when no
  other grant needs it.
- With ANet Inbox 0.2.0 the tab states that the installed Inbox does not offer collaborators.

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
12. Other computers against a fake Inbox on a Unix socket, with replies shaped as ANet Inbox
    0.3.0 encodes them: the pairing text check, join and its refusals, peer add, check, refresh,
    remove, an unreachable and a hanging computer (other reads not held), ANet Inbox 0.2.0, a
    stopped Inbox (no connection) and the phone's refusals.
13. Tasks of other computers against the same fake Inbox: the copy's list and detail (requests,
    deliveries, cancellation, relayed owner texts, status), message, cancel and new task with
    their checks and refusals, the answer to another computer's request, read-again failures,
    0.2.0, the change signal with and without a running Inbox, and the phone's pass-through and
    high-risk refusal; domain tests for the merged list and filter, states, outcomes, timeline
    and the rule for another person's requests.
14. Collaborators against the same fake Inbox: listing and states, request cleaning, every local
    rule without contacting the Inbox, the Inbox's refusals, revoke, 0.2.0 (405) and the
    phone's refusals; domain tests for the form, the collaborator command and the copy.
15. Sessions of contract 1.2 against a fake Inbox on a Unix socket: the four queries locally and
    through the proxy, 404, `bad_op` and proxied refusals, flat and nested session answers,
    transcript bounds, entry detail, resume with its refusal codes and for another computer,
    the task fields, scope `session` and the phone's pass-through; domain tests for grouping by
    session, transcript paging, polling rules, resume feedback, scope `session`, the notice for
    the transcript switch and the rendering of rows, transcript lines and the answer form.
16. Not covered by automation: the page in a running desktop application and on a phone
    (layout, both themes, narrow widths); answering, sending, the permission bridge, task routing
    and notifications, joining, collaborator grants and other computers' tasks against a real
    Inbox, real devices and a second computer.
