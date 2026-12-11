=============
Release notes
=============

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
