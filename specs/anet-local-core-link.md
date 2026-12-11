# ANet page and the local core

## Product rules

- The local core is the part of ANet One that runs in the background on a Mac: it serves the
  owner's cards and phones, runs the services that cards and other ANet users call (voice,
  chat, summaries, recognition, memory and others), the local language model and the anet node
  through which services are offered on the network. It is the carried core started by launchd
  (`specs/anet-components.md`, "Local core (macOS)"). The windows of ANet One do not run any of
  this; they show the core's state and send the owner's changes to it.
- Wording: "local core" and "local services" (本机核心, 本机服务) in all ten interface languages.
  The interface never presents ANet Local as a separate application, and no control opens
  another application. The Components section states once that the local services run in the
  background as part of ANet One.
- The ANet page has sections, shown as tabs: Overview (the ANet Inbox content of
  `specs/anet-inbox-link.md`, unchanged), Devices, Services, Models, Data, Diagnostics and
  Components (`specs/anet-components.md`). Sections are added through one extension point
  (`ANetPageSection` in `packages/ui/src/anet-link/contract.ts`); `useANetLocalSections` returns
  Devices to Diagnostics and the Shell (`WorkspaceShellLayout.tsx`) appends Components. A section
  appears only where the window's local Host offers its service: the core sections with the local
  core service, Components with the components service (the desktop's local Host only).
  Elsewhere a section is absent, not empty. Without any of these services the page has only the
  overview and shows no tabs.
- Other platforms: the core exists only on macOS. Where the Host reports `unsupported`, the page
  offers only Services, whose notice says once that the local services of ANet One run on macOS;
  Devices, Models, Data and Diagnostics are absent.
- Every change is sent to the core, and the page then shows the value read back from the core,
  never a value of its own. A refusal by the core is shown as a short notice and the page shows
  the core's current value again. Removing a device, removing a provider key, deleting a memory
  entry or a file, and stopping the node each need a confirmation whose single sentence states
  the consequence.
- When the core in use predates local core interface 1.0, the controls it does not support are
  hidden and the page states that the core is older.
- When the core is not running, the page explains this and offers "Check again" and, on the
  computer, "Open Components" (where the core is started). When the socket exists but the core
  does not answer, the page shows the reason and "Check again".
- Status is told by shape and text (solid dot, secondary dot, hollow ring, spinner, words), never
  by colour. Usage is shown as numbers and plain lists. Copy is formal, without exclamation
  marks, in all ten interface languages.

## Devices section

1. Paired devices: cards and phones, cards first. Each row shows the name (and the card's own
   display name when it differs), the kind, connected, not connected (with the last contact) or
   never connected, the address, calls in the last 24 hours and whether changes wait for the
   device. Actions: Rename (1 to 40 characters, no control characters), Remove (confirmed), and
   for cards Settings.
2. Card settings (a dialog): the name shown on the card (up to 16 characters), read replies aloud
   (always, when the screen is off, never), network use (ask, allow, do not allow), screen off on
   battery and while charging (0, 15, 30, 60, 120, 300 or 600 s), lock after (never, 1, 5, 15 or
   60 min) and volume (1 to 10). Only changed values are sent; a value the core reports outside
   the choices is shown as it is.
3. Pair a card: the pairing window opens for 180 s with a countdown and can be closed. Each
   pairing request shows the card and its six-digit code; the owner confirms only when the code
   on the card matches, or rejects it. A confirmed request waits for the card.
4. Pair a phone (when the core supports phones): an optional phone name, then a one-time pairing
   code valid for 300 s. The QR code is shown only as an image: the Host accepts only plain SVG
   (`svg`, `g`, `rect`, `path`, `title`, `desc`; no script, event attribute, link, style, entity,
   `url(` or processing instruction; at most 256 KiB) and the window checks it again and passes it
   to an `<img>` as a `data:` URI, never as markup. The offer shows a countdown and the states
   waiting, used, withdrawn and expired, and can be withdrawn. The QR code exists only in the reply
   to its creation and in the dialog's memory; the offer list carries no secret.
5. "Wake cards over the local network" and the card gateway address. When the local network
   permission is denied, one sentence explains where to allow it.

## Services section

1. Local inference: the state of the local model (not installed, installing with phase and
   percentage, stopped, starting, running, failed with the core's reason), Start or Stop,
   Install when no runnable model is present, "Load the model when the local core starts"
   (`llm.autostart`) and "Use the local model for the chat service". Start at login is not a
   setting here: it follows the keep-running switch in Components.
2. Offer on ANet: the node AID, the hub and whether the node is registered and running, the
   capabilities offered, and one action "Set up and go online" that shows the outcome of each
   step the core reports (anet installed, identity, hub registration, node running,
   capabilities declared). An outcome is "already in place", "done", "action needed",
   "failed" or "skipped"; "action needed" is a neutral notice, not an error. When the hub step
   needs a hub address and a node name, the section asks for both (the hub address prefilled
   with the core's suggestion) and runs the setup again with them. A command or piece of
   advice that a step carries is shown verbatim in a code block with a copy button.
3. The list of services. Each service has a switch, its engine (an engine that is not ready is
   marked, and the core's readiness note is shown), its sharing scope (My cards
   only, Named users, Everyone), its named users (add by AID with a label and an expiry,
   enable or disable, revoke, own limits that override the limits for other ANet users), its
   limits per caller class (my cards, other ANet users) with "Restore defaults", its usage in
   the last 24 hours by caller (calls, failed, refused, limited, with the caller's name and,
   for other ANet users, the state of their grant) and a one-off local try-out for text
   capabilities.

Limits are rolling windows: the two minute limits count the calls of the last 60 seconds, the
day quota those of the last 24 hours. "All callers together" and "Concurrent calls" count every
caller of the class at once. 0 means no limit.

A service that holds personal data (the core reports `publicAllowed: false`) can never be
offered to Everyone. The option is disabled and the reason is stated beside it, before any
attempt; such services also have no try-out. Widening a scope to Everyone and revoking a named
user each need a confirmation whose single sentence states the consequence.

## Models section

1. Local model: the catalogue with download size and memory, download and selection (confirmed
   when a running model would be stopped) with the progress of the current download, the
   download source and how downloads are verified.
2. Model providers: MiniMax (key, chat model, voice), the OpenAI-compatible interface (interface
   address, model, key) and speech synthesis on this computer (voice). Keys are write-only: the
   input is cleared before the key is sent, the key passes once through the Host to the core,
   and it is never read back, shown, logged or kept in the window's state. A configured key can
   be replaced or removed (confirmed). OpenAI-compatible services found on this computer are
   listed per model with "Use", which fills in the address and model. "Test" makes one call and
   shows the time and the start of the reply.
3. Other engines: intent recognition and text embeddings (load, unload), speech recognition on
   this computer (install where macOS supports it) and the number of synthesis voices.

## Data section

Storage use (memory entries and characters, files and bytes, database, local models, the data
folder), personal memory (add an entry of up to 4000 characters, run one search on this computer
without saving it, delete an entry) and recordings and attachments (delete a file). Deletions are
confirmed.

## Diagnostics section

1. Run state: the node (running or not, AID) with Start, Stop (confirmed), Restart and "Sync
   configuration"; the card gateway (listening port or error), the capability interface, the
   last configuration sync, the uptime and the addresses; the items that need attention, in the
   interface language (a card asks to pair, local network denied, node not running, sync failed,
   gateway not listening, capability interface not available, a service not ready).
2. Usage of all callers for the last 24 hours or 7 days: totals, per capability, per caller and
   the recent calls.
3. System permissions of the core (local network, speech recognition, keychain). A permission
   the core marks as not needed shows "Not needed" and is never requested; speech recognition is
   never prompted for. Guidance appears only for a needed permission that is denied.
4. Access policy (read only): mode, public capabilities, allowed callers, managed peers.
5. File locations: data folder, log, local interface, capability interface, anet command, node
   data, and where keys are kept (keychain or file).

## Ownership and boundaries

| State                                                                                                      | Owner                                                               | ANet One keeps                                |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------- |
| Devices, pairing, card settings, services, scopes, named users, limits, usage, models, node, memory, files | The local core (its settings and stores)                            | Nothing. Each read returns the current state. |
| Provider keys                                                                                              | The local core (keychain)                                           | Nothing. Only "configured" is read.           |
| Pairing QR code of a new phone offer                                                                       | The local core                                                      | The open dialog's memory only.                |
| Connection state                                                                                           | Local core service in the Host (`packages/services/src/anet-local`) | Nothing; every call checks the socket again.  |
| Section state (last replies, reading timers, in-flight changes)                                            | `useANetLocal` in `packages/ui/src/anet-services`                   | Memory of the open section only.              |
| Selected section of the ANet page                                                                          | `anetPageNavigation.ts` in `packages/ui/src/anet-link/app`          | Window memory only; no file or setting.       |

ANet One stores no data of the core: no file, no database row, no setting.

- The Host service is registered by `createLocalServices` for the `desktop-local` and
  `standalone-server` authority modes, on channel `anet-local`. A desktop-attached remote Host
  does not register it: the remote computer's core is not the owner's local core.
- The renderer and the web client create the proxy only when the connection declares the
  capability (`anetLocalService: true`).
- All wire shapes, routes and request bodies live in the mapping files of
  `packages/services/src/anet-local`: `coreWire.ts` (routes, core, services, models, node), with
  `coreWireSections.ts` (devices, providers, engines, storage, diagnostics, changes) and
  `coreWireShared.ts` (shared validators), both exported through `coreWire.ts`. The rest of ANet
  One sees only the service contract (`contract.ts` with `sectionContract.ts`, `types.ts`).
- Windows named pipes are out of scope; the service reports `unsupported` on Windows.

## Interface to the local core

HTTP/1.1 with JSON over the Unix socket `api.sock` in the core's run directory:
`$ANET_LOCAL_DIR/run` (a test override), else `$ANETLOCAL_RUN` (the core's own run-directory
variable), else `~/.anet-local/run`; relative paths are made absolute. The shapes follow core
0.3.0 and its "local core interface 1.0" document (`api` stays "1.0"; 0.3.0 adds `mode` and the
`app` identity to `GET /api/core`, and the features `attention`, `changes` and `permissions`). Routes marked "0.1" already existed in core 0.1.x, "0.2" and "0.3" in those versions. Routes marked "1.0" are new
in that interface; the service uses them only when
`GET /api/core` lists the matching feature (`services.limits`, `services.grants`,
`services.usage`, `node.setup`).

| Service method                 | Requests                                                                                                  | Source |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- | ------ |
| `getCore`                      | `GET /api/core` (404 on older cores), else `GET /api/settings` for the version                            | 1.0    |
| `getServices`                  | `GET /api/services`                                                                                       | 0.1    |
| `getServiceUsage`              | `GET /api/services/{key}/usage?hours=24` (404 means no usage by caller)                                   | 1.0    |
| `getInference`                 | `GET /api/engines` (local model only) and `GET /api/settings`                                             | 0.1    |
| `getNode`                      | `GET /api/node`                                                                                           | 0.1    |
| `getProviders`                 | `GET /api/providers` (only each entry's `configured`)                                                     | 0.1    |
| `changeService` settings       | `POST /api/services/{key}` `{enabled?, scope?, engine?}`                                                  | 0.1    |
| `changeService` limits         | `POST /api/services/{key}` `{limits: {<class>: four fields or null}}`                                     | 1.0    |
| `changeService` grant add      | `GET /api/services/{key}`, then `POST /api/services/{key}/grants` `{aid, …}`                              | 1.0    |
| `changeService` grant change   | `GET /api/services/{key}`, then `POST /api/services/{key}/grants` with changes                            | 1.0    |
| `changeService` revoke         | `POST /api/services/{key}/grants/{aid}/revoke`                                                            | 1.0    |
| `changeInference` model        | `POST /api/engines/mlx/{install,select,start,stop}` `{model?}`                                            | 0.1    |
| `changeInference` settings     | `POST /api/settings` `{"llm.autostart"}` or `{"llm.source"}`                                              | 0.1    |
| `setupNode`                    | `POST /api/node/setup` `{hub?, name?}`; the reply carries the node                                        | 1.0    |
| `tryService`                   | `POST /api/try` `{capability, args}`                                                                      | 0.1    |
| `getEngines`                   | `GET /api/engines` (detected servers, intent, embedding, recognition, voices)                             | 0.1    |
| `getDevices`                   | `GET /api/cards` (devices, pairing window, offers, gateway, local network)                                | 0.1    |
| `getCardSettings`              | `GET /api/cards/{id}/state` (404 means no settings)                                                       | 0.2    |
| `getStorage`                   | `GET /api/storage`                                                                                        | 0.1    |
| `getDiagnostics`               | `GET /api/status`, `GET /api/permissions` (0.3.0; older: from `/api/cards`)                               | 0.1    |
| `getUsage`                     | `GET /api/usage?hours={1..2160}`                                                                          | 0.1    |
| `waitForChanges`               | `GET /api/changes?since={seq}&wait=20` (long poll; 404 means none)                                        | 0.3    |
| `changeDevices` pairing        | `POST /api/cards/pair` `{seconds}`, `/api/cards/pair/close`, `/api/cards/pair/{session}` `{accept}`       | 0.1    |
| `changeDevices` phone offer    | `POST /api/devices/pair-offer` `{name, seconds}`, `/api/devices/pair-offer/{id}/withdraw`                 | 0.2    |
| `changeDevices` rename, revoke | `POST /api/devices/{id}/rename` `{name}`, `/api/devices/{id}/revoke` (older: `/api/cards/…`)              | 0.1    |
| `changeDevices` wake cards     | `POST /api/settings` `{"inbox.wakeCards"}`                                                                | 0.1    |
| `changeCardSettings`           | `POST /api/cards/{id}/state` `{name?, settings?}`                                                         | 0.2    |
| `changeProvider`               | `POST /api/providers/{id}` `{key?, chatModel?, voice?, baseURL?, model?}`                                 | 0.1    |
| `testProvider`                 | `POST /api/providers/{id}/test`                                                                           | 0.1    |
| `changeEngine`                 | `POST /api/engines/{intent,embedding}/{start,stop}`, `/api/engines/asr/install`                           | 0.1    |
| `changeStorage`                | `POST /api/storage/memory` `{text}`, `/api/storage/memory/{id}/delete`, `/api/storage/blobs/{cid}/delete` | 0.1    |
| `searchMemory`                 | `POST /api/storage/recall` `{query}`                                                                      | 0.1    |
| `changeNode`                   | `POST /api/node/{start,stop,restart,sync}`                                                                | 0.1    |

Shapes read from the core:

- Core: `{api, app: {name, version, build}, platform, os, features}`.
- Service: `limits` (`{card, peer}`, each `perCallerPerMinute`, `perCallerPerDay`,
  `totalPerMinute`, `concurrent`; defaults filled in), `limitDefaults` (same shape) and
  `grants` (`{aid, label, addedAt, expiresAt|null, enabled, limits|null, state}`, `state` being
  `active`, `disabled` or `expired`). A grant's `limits` holds only the fields it overrides;
  the contract gives them merged into the class limits for other ANet users. `peers` is not
  read.
- Usage: `{key, hours, since, callers: [{caller, kind, name, grant, calls, failures, refused,
limited, avgMs, units, lastCall}], totals}`; at most 200 callers, so totals come from the
  core's `totals`.
- Node setup: `{ok, steps: [{id, outcome, reason, detail, command?, advice?: {detail, command},
suggestedHub?, hub?}], node}`; `outcome` is `ok`, `done`, `needs_action`, `failed` or
  `skipped`. The hub step needs a hub address and a name when its reason is `hub_required`,
  `name_required`, `bad_hub` or `bad_name`.
- Errors: `{error, detail, retry_after?}`; an empty `detail` is treated as none.

Every method returns either `{state: "connected", ...data}` or an offline state:
`not-installed` (the socket does not exist on macOS), `unsupported` (Windows, or another system
without the socket) or `unavailable` with a reason (`connection-failed`, `timeout`,
`bad-response`, `core-error`). A refusal of a change by the core (any `{error, detail}` reply)
is a result (`outcome: "refused"` with the core's code), not an offline state. A change the
installed core cannot carry is `outcome: "unsupported"`.

- Before each call the service checks that the socket exists. If not, it returns the offline
  state without connecting, logs nothing and does not retry on its own. `unavailable` is
  logged once per change of reason.
- Each request has a deadline (10 s; node 25 s; node setup 360 s, since the core may run
  `anet up` up to three times and `hub-register` once; try-out 150 s) and a 4 MiB response
  limit; no connection is kept open between requests.
- Replies are validated; unknown fields are ignored and malformed list entries are skipped.
  An unknown scope is shown as the narrowest scope; an unknown model state as failed.
- Limits are written for one caller class; the core merges them field by field, and `null`
  restores the class's defaults. Named users go through the grant routes, never as a whole
  list. Because the core's grant route both adds and changes, the service reads the service
  first: adding a listed AID is refused as `duplicate_grant`, changing an AID that is no
  longer listed as `no_such_grant`, without a write. Older cores ignore unknown fields
  silently, so the service checks the declared features before any limit or grant write.
- The core's validation and call errors have their own messages in all ten languages:
  `bad_limits`, `bad_grants`, `duplicate_grant`, `too_many_grants`, `aid_required`, `bad_aid`,
  `bad_label`, `bad_expires_at`, `bad_enabled`, `bad_name`, `bad_settings`, `bad_key`, `bad_cid`,
  `text_required` (400), `no_such_card`, `no_such_session`, `no_such_offer`, `no_such_provider`
  (404), `not_allowed`, `grant_expired` (403), `rate_limited` (429, with the wait from
  `retry_after`) and the Host's `unsafe_qr`. Other codes are shown with the code.
- Input is checked in the Host as the core checks it: service keys, AIDs (`bafy` followed by
  ASCII letters and digits, 41 to 128 characters), labels up to 60 characters without control
  characters, expiry as a positive whole number of seconds, limits as whole numbers from 0 to
  1,000,000, try-out text up to 4000 characters, usage windows up to 90 days, a hub address
  (https, or http on the loopback address, without user information or query), a node name of
  1 to 64 characters without control characters, and known capability and page identifiers.
- "Load the model when the local core starts" sets only the core's model autostart; the core's
  start at login belongs to the launch agent. "Use the local model for the chat service" sets the
  chat service's engine; turning it off selects the first ready other engine, or the first other
  engine when none is ready.
- Provider keys: the Host checks a key (1 to 512 characters, no whitespace or control
  characters), sends it once and returns only the provider's state read back. The key never
  appears in a reply, a log line, an error detail or a refusal; the Host's request log records the
  route and the outcome only.
- The phone QR code is checked in the Host as described under "Devices section"; an unsafe code
  is withdrawn at once and the change is refused with `unsafe_qr`.

## Reading

```mermaid
sequenceDiagram
    participant Section as Core section (useANetLocal)
    participant Host as Host: local core service
    participant Core as Local core (Unix socket)
    Note over Section: section visible (current tab, workspace shown, document visible)
    Section->>Host: getCore and the reads of this section
    Host->>Host: socket exists?
    alt socket missing
        Host-->>Section: not-installed or unsupported
        Note over Section: core check every 10 s only
    else socket present
        Host->>Core: GET /api/core and the section's routes
        Core-->>Host: JSON
        Host-->>Section: connected + data
        Section->>Host: waitForChanges(since)
        Host->>Core: GET /api/changes?since=N&wait=20
        Core-->>Host: {seq, changed, attention}
        Host-->>Section: changes; a change reloads the section's reads
    end
    Section->>Host: change (owner action)
    Host->>Core: POST ...
    Host->>Core: read back
    Host-->>Section: outcome + current value
    Note over Section: section hidden: every timer and the long poll stop
```

- Reads per section: Devices reads the core and the devices (15 s, 3 s while a pairing window or
  phone offer is open); Services the core (60 s), services (10 s), the local model (10 s, 2 s
  while installing or starting) and the node (15 s), and each expanded service its usage (30 s);
  Models the core, the local model, the providers (60 s) and the engines (30 s); Data the core
  and the storage (30 s); Diagnostics the core, the diagnostics (15 s), the node and the usage
  report (60 s).
- When the core declares `changes`, the section keeps one long poll open while visible and
  reloads its reads when the core reports a change or a restart (a lower sequence number); the
  fixed intervals are then four times longer, except the fast reads of a download and of an open
  pairing window. After an error the long poll waits 5 s. The attention items of each reply are
  shown in Diagnostics.
- Each timer is a timeout that is armed again after its call settles, so reads of one kind
  never overlap; a reply to an older request is dropped.
- Switching tabs, hiding the workspace or hiding the window stops every timer. When a section
  is shown again, a read whose interval has already passed runs at once; the others wait for
  the rest of their interval. An offline reply clears the section data; when the core answers
  again every read runs at once.

## Section navigation

- The selected section is kept in the memory of the window (`anetPageNavigation.ts`). Leaving
  the ANet page and returning to it shows the same section; closing the window forgets it.
- `requestANetPageOpen(section?)` (exported by `anet-link`) opens the ANet page, optionally at a
  given section; the Shell listens with `addANetPageOpenListener` and switches the main view.
  This is the in-application deep link used by the components notice ("components"). Section
  identifiers are lower-case words (`[a-z][a-z0-9-]{0,31}`); an invalid identifier opens the
  page and keeps the previous selection.
- When the selected section is not offered in the window (for example Components on the phone),
  the page shows the overview and keeps the selection.
- There is no operating-system URL (`anet-one://`) for a section.

## Mobile remote control

The ANet page is shown on the phone with Overview (as in `specs/anet-inbox-link.md`) and the
core sections of the computer it controls, all read-only. Components is not shown: the phone
connection does not declare the components service and the Shell does not add the section in
remote control.

- Host. The channel is in the mobile allowlist (`windowHostAttachmentRpcPolicy.ts`) but wrapped
  for the phone by `scopeANetLocalServiceForMobile`: only the read methods (`getCore`,
  `getServices`, `getServiceUsage`, `getInference`, `getNode`, `getProviders`, `getEngines`,
  `getDevices`, `getCardSettings`, `getStorage`, `getDiagnostics`, `getUsage`,
  `waitForChanges`) pass through, and `getDevices` drops the pairing window and its codes. Every
  other method, including any method added later, is refused in the Host with
  `anet-local.read-only` and never reaches the core: no key is set, no device paired, renamed or
  removed, nothing deleted. For a remote workspace scope the Host registers the read-only
  instance of this computer's service, as for ANet Inbox, so the phone always sees the core of
  the computer it controls.
- Connection. The mobile remote-control connection declares `anetLocalService: true`
  (`webRemoteControlWorkspaceBridgeSession.ts`).
- Interface. Every core section is read-only (`useANetLocalSections({ readOnly: true })`):
  switches, selections and fields are disabled and show the core's values; buttons that only
  change something are not shown; key fields, card pairing, phone pairing, memory input and
  search are absent. One sentence at the top of each section states that settings of the local
  services can be changed only on the computer itself. Reading timers are the same as on the
  desktop.

## Functions of the former standalone interface

| Former page    | Function                                                           | In ANet One                                                                                                                       |
| -------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Overview       | Attention items, engine, network and node summary                  | Diagnostics (run state and attention)                                                                                             |
| Devices        | Pairing window, codes, phone offers, rename, revoke, card settings | Devices                                                                                                                           |
| Services       | Services, sharing, named users, limits, usage, try-out, node setup | Services                                                                                                                          |
| Models         | Local model, providers and keys, detected servers, engines, test   | Models                                                                                                                            |
| Data           | Storage, memory, recall, recordings                                | Data                                                                                                                              |
| Diagnostics    | Node actions, gateway, sync, usage, policy, files                  | Diagnostics                                                                                                                       |
| General        | Model autostart, wake cards                                        | Services (autostart), Devices (wake cards)                                                                                        |
| General        | Start at login                                                     | Components: keep-running switch (launch agent)                                                                                    |
| General        | Reduce motion                                                      | Not carried: ANet One follows the system setting                                                                                  |
| Devices        | Manual enrollment over the serial console                          | Not carried: needs a serial console and shows a secret; the pairing window covers enrollment                                      |
| Comms          | Message archive with audio, task archive, card contacts            | Not carried in this version: needs new read routes and audio playback; pending requests appear in the Overview through ANet Inbox |
| Menu-bar panel | Agent requests                                                     | Overview (ANet Inbox)                                                                                                             |

## Acceptance

1. Client tests against a fake core on a Unix socket: paths, methods and bodies of every
   request; reply validation with unknown fields and malformed entries; refusals with
   `retry_after`; missing socket, refused connection, timeout and oversized or malformed
   replies; an older core without `GET /api/core`; the socket location from `$ANET_LOCAL_DIR`
   and `$ANETLOCAL_RUN`; the 0.3.0 identity, permissions and change notification.
2. Service tests: offline states without connection attempts, mapping of every read, writes
   with read-back, limits per class and their reset, the grant routes with their refusals,
   the older-core result, node setup, try-out including a rate limit, devices and pairing,
   phone offers with QR checks (an unsafe code is withdrawn and refused), rename and revoke on
   older and newer cores, card settings, provider keys that never appear in replies or logs,
   provider test, engines, storage and recall, diagnostics and permissions, change
   notifications, input validation and one log per change of the unavailable reason.
3. Interface logic tests: reading plan per section, pairing and change notifications; the reply
   reducer with attention; scope options and confirmations; device rows, countdowns, offer
   states and QR image safety; name and card settings checks; key submission that clears the
   input; permission rows that never ask for an unneeded permission; attention messages and run
   state; refusal messages; key and placeholder parity of the ten message tables and no message
   naming a separate application.
4. Mobile policy test: reads pass, every write and any unknown method is refused in the Host,
   also on a remote workspace scope; the pairing window is withheld; no channel is published
   when the Host has no service; the components channel is never published to the phone.
5. Section navigation tests: the section shown for a selection and the sections offered,
   identifier validation, the selection kept for the window session, and opening the page at a
   requested section.
6. `pnpm typecheck`, `pnpm architecture:check`, the tests above and `oxfmt` on the changed
   files; `node scripts/anet-checks.mjs` does not exceed its baseline.
7. Not covered by automation: the sections in a running desktop application and on a phone
   (layout, both themes, narrow widths, the read-only state), pairing a real card and phone, and
   changes against a real core 0.3.0.
