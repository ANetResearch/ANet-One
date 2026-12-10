# ANet page and the local ANet Inbox

## Product rules

- ANet One is the desktop surface of the ANet ecosystem. It never talks to the anet daemon or
  the hub. Its only partner is ANet Inbox, a resident program on the same computer that links
  the owner's devices (ANet Card, ANetHi, other computers), the agents that run on the computer
  and the anet daemon.
- The main navigation has an entry "ANet" below the plugin marketplace. It opens the ANet page
  in the workspace main area, like Automations and the plugin marketplace. The back command
  returns to the conversation. The entry is shown only when the window's local Host offers the
  ANet Inbox service (desktop application, and the web client served by `anet-one --web`); it
  is hidden in mobile remote control.
- The page has four sections:
  1. Connection: whether ANet Inbox answers, its name, version and node AID, and whether the
     anet node is running.
  2. Devices: the owner's devices known to the Inbox (cards, phones, computers, registrars),
     with kind and when each was last seen.
  3. Pending approvals: requests that wait for the owner. Approvals offer Allow and Deny;
     choices offer their options. Allowing a high-risk request needs a second, explicit
     confirmation. Requests decided in the last minute stay visible with their outcome.
  4. Conversations: this computer's recent messages grouped by thread, and the recent messages
     of each Inbox this computer belongs to, with a message box that sends to an agent (on this
     computer or on such an Inbox) or to all of the owner's devices.
- When the Inbox is not installed, the page shows a short explanation, the install command
  `anet-inbox install --service` and a "Check again" action, and nothing else. On Windows the
  page states that the Inbox is not supported. When the Inbox exists but does not answer, the
  page shows the reason and "Check again".
- Status is told by shape and text (solid dot, hollow ring, words), never by colour alone.
  Copy is formal, without exclamation marks, in all ten interface languages.

## Ownership and boundaries

| State                                                 | Owner                                                               | ANet One keeps                               |
| ----------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------- |
| Devices, requests, messages, threads, decisions       | ANet Inbox (its own database)                                       | Nothing. Each poll reads the current state.  |
| Connection state                                      | ANet Inbox service in the Host (`packages/services/src/anet-inbox`) | Nothing; every call checks the socket again. |
| Page state (last replies, polling, in-flight answers) | `useANetInbox` in `packages/ui/src/anet-link`                       | Memory of the open page only.                |

ANet One stores no Inbox data: no file, no database row, no setting.

- The Host service is registered by `createLocalServices` for the `desktop-local` and
  `standalone-server` authority modes, on channel `anet-inbox`. A desktop-attached remote Host
  does not register it: the remote computer's Inbox is not the owner's desktop Inbox.
- The renderer and the web client create the proxy only when the connection declares the
  capability (`anetInboxService: true`): the desktop base attachment and the `anet-one --web`
  connection. Remote workspace scopes and the phone relay do not.
- The channel is not in the mobile remote-control allowlist
  (`windowHostAttachmentRpcPolicy.ts`). An answer given through the Host counts as an answer
  of this computer, which may approve high-risk requests; a phone must answer as itself
  through its own application so that the Inbox applies the phone's limits.
- Windows named pipes are out of scope; the service reports `unsupported` on Windows.

## Interface to ANet Inbox

HTTP/1.1 with JSON over the Unix socket `<inbox dir>/run/inbox.sock`, where the Inbox
directory is `$ANET_INBOX_DIR` (made absolute) or `~/.anet-inbox`. Requests used:

| Service method               | Requests                                            |
| ---------------------------- | --------------------------------------------------- |
| `getStatus`                  | `GET /v1/status`                                    |
| `listDevices`                | `GET /v1/devices`                                   |
| `getPanel`                   | `GET /v1/panel` and `GET /v1/messages?limit=100`    |
| `answerAsk`                  | `POST /v1/panel/answer` `{id, inbox, choice, hold}` |
| `sendMessage` to an agent    | `POST /v1/panel/send` `{inbox, text}`               |
| `sendMessage` to all devices | `POST /v1/notify` `{text, kind: "text"}`            |

Every method returns either `{state: "connected", ...data}` or an offline state:
`not-installed` (the socket does not exist), `unsupported` (Windows) or `unavailable` with a
reason (`connection-failed`, `timeout`, `bad-response`, `inbox-error`). A refusal of an answer
or a message by the Inbox (HTTP 422, or an acknowledgement with `accepted: false`) is a result
(`outcome: "refused"` with the Inbox's reason), not an offline state.

- Before each call the service checks that the socket exists. If not, it returns
  `not-installed` without connecting, logs nothing and does not retry on its own.
- `unavailable` is logged once per change of reason; repeated polls do not repeat the log.
- Each request has a 5 second deadline and a 4 MiB response limit; no connection is kept
  open between requests.
- Replies are validated; unknown fields are ignored, malformed list entries are skipped.
- Text is trimmed and limited to 4000 characters; a choice is an integer from 0 to 7.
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

## Acceptance

1. Client tests against a fake HTTP server on a Unix socket: paths, methods and bodies of
   every request; reply validation with unknown fields and null lists; HTTP 422 refusals;
   missing socket, refused connection, timeout and oversized or malformed replies.
2. Service tests: `not-installed` without a connection attempt and without a log, `unsupported`
   on Windows, mapping of status, devices, panel, asks and messages, answer and send outcomes,
   input validation, one log per change of the unavailable reason.
3. Interface logic tests: polling plan per connection state and visibility, the reply
   reducer, ask actions (approval, choice, high-risk confirmation, expired), conversation
   grouping and device kinds.
4. Read-only live check against a development Inbox: `GET /v1/status`, `/v1/devices`,
   `/v1/panel`, `/v1/messages` through the client.
5. `pnpm typecheck`, `pnpm architecture:check` (and `--changed`), the tests above and
   `oxfmt --check` on the changed files; `node scripts/anet-checks.mjs` does not exceed its
   baseline.
6. Not covered by automation: the page in a running desktop application (layout, both themes,
   narrow widths); answering and sending against a real Inbox.
