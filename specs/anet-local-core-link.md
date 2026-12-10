# ANet page and the local core (ANet Local)

## Product rules

- ANet Local is the local core of the ANet ecosystem on a Mac: it runs the services that the
  owner's cards and other ANet users call (voice, chat, summaries, recognition, memory and
  others), the local language model and the anet node through which services are offered on
  the network. ANet One does not run any of this. It shows the core's state and sends the
  owner's changes to it.
- The ANet page has sections, shown as tabs: Overview (the ANet Inbox content of
  `specs/anet-inbox-link.md`, unchanged), Services, Models and Components (the section of
  `specs/anet-components.md`). Sections are added through one extension point
  (`ANetPageSection` in `packages/ui/src/anet-link/contract.ts`); the Shell
  (`WorkspaceShellLayout.tsx`) appends Components after Models. A section appears only where
  the window's local Host offers its service: Services and Models with the ANet Local service,
  Components with the components service (the desktop's local Host only). Elsewhere a section
  is absent, not empty. Without any of these services the page has only the overview and shows
  no tabs.
- Every change is sent to the core, and the page then shows the value read back from the core,
  never a value of its own. A refusal by the core is shown as a short notice and the page shows
  the core's current value again.
- When the installed ANet Local predates local core interface 1.0, the controls it does not
  support (named users, limits, usage by caller, node setup) are hidden and the page states
  that the installed ANet Local is older.
- When ANet Local is not installed or its local interface is off, the page explains this and
  offers "Check again". On systems other than macOS the page states that ANet Local is not
  available, unless a socket exists at the expected path. When the socket exists but the core
  does not answer, the page shows the reason and "Check again".
- Usage is shown as numbers and a plain list; this feature draws no charts. Status is told by
  shape and text (solid dot, secondary dot, hollow ring, spinner, words), never by colour.
  Copy is formal, without exclamation marks, in all ten interface languages.

## Services section

1. Local inference: the state of the local model (not installed, installing with phase and
   percentage, stopped, starting, running, failed with the core's reason), Start or Stop,
   Install when no runnable model is present, "Start at login" and "Use the local model for
   the chat service".
2. Offer on ANet: the node AID, the hub and whether the node is registered and running, the
   capabilities offered, and one action "Set up and go online" that shows the outcome of each
   step the core reports (anet installed, identity, hub registration, node running,
   capabilities declared). An outcome is "already in place", "done", "action needed",
   "failed" or "skipped"; "action needed" is a neutral notice, not an error. When the hub step
   needs a hub address and a node name, the section asks for both (the hub address prefilled
   with the core's suggestion) and runs the setup again with them. A command or piece of
   advice that a step carries is shown verbatim in a code block with a copy button.
3. The list of services. Each service has a switch, its engine, its sharing scope (My cards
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

The section lists the local model catalogue with download size and memory, and offers
download and selection (confirmed when a running model would be stopped) with the progress of
the current download. It shows the download source, which can be changed, and how downloads are
verified. The model providers of ANet Local are shown only as configured or not configured; an
action opens ANet Local's own Models page, where provider keys are managed. ANet One never reads,
shows or sends a provider key.

## Ownership and boundaries

| State                                                           | Owner                                                               | ANet One keeps                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------- |
| Services, scopes, named users, limits, usage, models, node      | ANet Local (its own settings and stores)                            | Nothing. Each read returns the current state. |
| Provider keys                                                   | ANet Local                                                          | Nothing. Only "configured" is read.           |
| Connection state                                                | ANet Local service in the Host (`packages/services/src/anet-local`) | Nothing; every call checks the socket again.  |
| Section state (last replies, reading timers, in-flight changes) | `useANetLocal` in `packages/ui/src/anet-services`                   | Memory of the open section only.              |
| Selected section of the ANet page                               | `anetPageNavigation.ts` in `packages/ui/src/anet-link/app`          | Window memory only; no file or setting.       |

ANet One stores no ANet Local data: no file, no database row, no setting.

- The Host service is registered by `createLocalServices` for the `desktop-local` and
  `standalone-server` authority modes, on channel `anet-local`. A desktop-attached remote Host
  does not register it: the remote computer's core is not the owner's local core.
- The renderer and the web client create the proxy only when the connection declares the
  capability (`anetLocalService: true`).
- All wire shapes, routes and request bodies live in one mapping file,
  `packages/services/src/anet-local/coreWire.ts`. The rest of ANet One sees only the service
  contract (`contract.ts`, `types.ts`).
- Windows named pipes are out of scope; the service reports `unsupported` on Windows.

## Interface to ANet Local

HTTP/1.1 with JSON over the Unix socket `api.sock` in the core's run directory:
`$ANET_LOCAL_DIR/run` (a test override), else `$ANETLOCAL_RUN` (ANet Local's own run-directory
variable), else `~/.anet-local/run`; relative paths are made absolute. From ANet Local 0.2.0 the
socket is on by default. The shapes follow ANet Local 0.2.0 and its "local core interface 1.0"
document. Routes marked "0.1" already existed in ANet Local 0.1.x. Routes marked "1.0" are new
in that interface; the service uses them only when
`GET /api/core` lists the matching feature (`services.limits`, `services.grants`,
`services.usage`, `node.setup`).

| Service method               | Requests                                                                       | Source |
| ---------------------------- | ------------------------------------------------------------------------------ | ------ |
| `getCore`                    | `GET /api/core` (404 on older cores), else `GET /api/settings` for the version | 1.0    |
| `getServices`                | `GET /api/services`                                                            | 0.1    |
| `getServiceUsage`            | `GET /api/services/{key}/usage?hours=24` (404 means no usage by caller)        | 1.0    |
| `getInference`               | `GET /api/engines` (local model only) and `GET /api/settings`                  | 0.1    |
| `getNode`                    | `GET /api/node`                                                                | 0.1    |
| `getProviders`               | `GET /api/providers` (only each entry's `configured`)                          | 0.1    |
| `changeService` settings     | `POST /api/services/{key}` `{enabled?, scope?, engine?}`                       | 0.1    |
| `changeService` limits       | `POST /api/services/{key}` `{limits: {<class>: four fields or null}}`          | 1.0    |
| `changeService` grant add    | `GET /api/services/{key}`, then `POST /api/services/{key}/grants` `{aid, …}`   | 1.0    |
| `changeService` grant change | `GET /api/services/{key}`, then `POST /api/services/{key}/grants` with changes | 1.0    |
| `changeService` revoke       | `POST /api/services/{key}/grants/{aid}/revoke`                                 | 1.0    |
| `changeInference` model      | `POST /api/engines/mlx/{install,select,start,stop}` `{model?}`                 | 0.1    |
| `changeInference` settings   | `POST /api/settings` `{"llm.autostart", launchAtLogin?}` or `{"llm.source"}`   | 0.1    |
| `setupNode`                  | `POST /api/node/setup` `{hub?, name?}`; the reply carries the node             | 1.0    |
| `tryService`                 | `POST /api/try` `{capability, args}`                                           | 0.1    |
| `openCorePage`               | `POST /api/app/open-settings` `{page}` (menu-bar application only)             | 0.1    |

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
  `bad_label`, `bad_expires_at`, `bad_enabled` (400), `not_allowed`, `grant_expired` (403) and
  `rate_limited` (429, with the wait from `retry_after`). Other codes are shown with the code.
- Input is checked in the Host as the core checks it: service keys, AIDs (`bafy` followed by
  ASCII letters and digits, 41 to 128 characters), labels up to 60 characters without control
  characters, expiry as a positive whole number of seconds, limits as whole numbers from 0 to
  1,000,000, try-out text up to 4000 characters, usage windows up to 90 days, a hub address
  (https, or http on the loopback address, without user information or query), a node name of
  1 to 64 characters without control characters, and known capability and page identifiers.
- "Start at login" sets the core's model autostart and, if ANet Local is not yet opened at
  login, that setting too. Turning it off clears only the model autostart. "Use the local
  model for the chat service" sets the chat service's engine; turning it off selects the first
  ready other engine, or the first other engine when none is ready.

## Reading

```mermaid
sequenceDiagram
    participant Section as Services or Models section (useANetLocal)
    participant Host as Host: ANet Local service
    participant Core as ANet Local (Unix socket)
    Note over Section: section visible (current tab, workspace shown, document visible)
    Section->>Host: getCore and the reads of this section
    Host->>Host: socket exists?
    alt socket missing
        Host-->>Section: not-installed or unsupported
        Note over Section: core check every 10 s only
    else socket present
        Host->>Core: GET /api/core, /api/services, /api/engines, /api/node, /api/providers
        Core-->>Host: JSON
        Host-->>Section: connected + data
    end
    Section->>Host: change (owner action)
    Host->>Core: POST ...
    Host->>Core: read back
    Host-->>Section: outcome + current value
    Note over Section: section hidden: every timer stops
```

- The Services section reads the core (60 s), services (10 s), the local model (10 s, or 2 s
  while installing or starting) and the node (15 s); each expanded service reads its usage
  every 30 s. The Models section reads the core, the local model and the providers (60 s).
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

The ANet page is shown on the phone with Overview (as in `specs/anet-inbox-link.md`), Services
and Models. Components is not shown: the phone connection does not declare the components
service and the Shell does not add the section in remote control.

- Host. The channel is in the mobile allowlist (`windowHostAttachmentRpcPolicy.ts`) but wrapped
  for the phone by `scopeANetLocalServiceForMobile`: only the read methods (`getCore`,
  `getServices`, `getServiceUsage`, `getInference`, `getNode`, `getProviders`) pass through.
  Every other method, including any method added later, is refused in the Host with
  `anet-local.read-only` and never reaches the core. For a remote workspace scope the Host
  registers the read-only instance of this computer's service, as for ANet Inbox, so the phone
  always sees the core of the computer it controls.
- Connection. The mobile remote-control connection declares `anetLocalService: true`
  (`webRemoteControlWorkspaceBridgeSession.ts`).
- Interface. Both sections are read-only (`useANetLocalSections({ readOnly: true })`):
  switches, selections and limit fields are disabled and show the core's values; buttons that
  only change something (start, stop, install, download, select a model, node setup, add or
  revoke a named user, own limits, save or reset limits, try-out, opening ANet Local's window)
  are not shown. One sentence at the top of each section states that ANet Local settings can be
  changed only on the computer itself. Reading timers are the same as on the desktop.

## Acceptance

1. Client tests against a fake core on a Unix socket that answers with the ANet Local 0.2.0
   shapes: paths, methods and bodies of every request; reply validation with unknown fields
   and malformed entries; refusals with `retry_after`; missing socket, refused connection,
   timeout and oversized or malformed replies; an older core without `GET /api/core`; the
   socket location from `$ANET_LOCAL_DIR` and `$ANETLOCAL_RUN`.
2. Service tests: offline states without connection attempts, mapping of every read, writes
   with read-back, limits per class and their reset, the grant routes with their refusals,
   the older-core result, node setup with the hub step needing input and a hub that admits by
   AID, try-out including a rate limit, opening the core's page, input validation and one log
   per change of the unavailable reason.
3. Interface logic tests: reading plan per section, connection and visibility; the reply
   reducer; scope options and confirmations; the chat engine switch; named-user input, status
   and expiry; limit drafts and defaults; local model and node display; setup outcomes, reasons
   and when to ask for a hub address and name; refusal messages; key and placeholder parity of
   the ten message tables.
4. Mobile policy test: reads pass, every write and any unknown method is refused in the Host,
   also on a remote workspace scope; no channel is published when the Host has no service.
5. Section navigation tests: the section shown for a selection and the sections offered,
   identifier validation, the selection kept for the window session, and opening the page at a
   requested section.
6. `pnpm typecheck`, `pnpm architecture:check`, the tests above and `oxfmt` on the changed
   files; `node scripts/anet-checks.mjs` does not exceed its baseline.
7. Not covered by automation: the sections in a running desktop application and on a phone
   (layout, both themes, narrow widths, the read-only state) and changes against a real ANet
   Local 0.2.0.
