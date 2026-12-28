================
The patch series
================

``patches/anet/`` holds the changes that the rename cannot express. The
patches apply in the order of their numbers to the renamed tree, after the
fork's own files have been added.

Removed upstream files
======================

``patches/anet/remove.txt`` lists the upstream files that ANet One does not
carry, one path per line; a path ending in ``/`` is a directory, and a line
starting with ``!`` keeps a path inside a removed directory. The entries at
the top of the list belong to no patch: the sync script deletes them right
after the rename. The entries under a heading ``# NNNN-name: subject`` belong
to that patch: the script deletes them just before it applies the patch, so an
earlier patch may still change a file that a later patch deletes. Either way a
patch never has to carry the full text of a deleted file. Every line must
match at least one file; when an upstream release moves or deletes a listed
path, the script stops.

The list currently removes:

* ``docs/``, except ``docs/testing/`` and
  ``docs/conversation-session-case-catalog.md``: upstream's internal
  engineering documents (about 2,500 files), which describe the vendor's
  services and plans and are not part of the product. The two exceptions stay
  because the end-to-end tooling and its coverage audit read and update them.
  The unchanged documents remain on the ``upstream`` branch.
* ``apps/anet-one-cli/docs/``: the same for the command-line application.
* ``.agents/skills/guide-coding-plan/``: a development skill about the vendor's
  subscription plans.

A patch that deletes upstream files lists them in ``remove.txt`` instead of
carrying their text: ``scripts/anet-make-patch.mjs`` appends them under a
heading with the patch's name, a directory whose files are all deleted as one
line.

Rules
=====

* One topic per patch: the derivation notice, one brand item, the removal of
  one vendor service, one feature. A reviewer can read a patch without the
  others.
* The file name is ``NNNN-topic.patch``; numbers are not reused.
* The header has a subject line, a short explanation and a ``Files:`` line that
  lists every file the patch changes. Apache License 2.0 section 4 (b) asks
  that modified files carry a notice of the change; the ``Files:`` lines and the
  derivation statement in ``NOTICE.md`` serve that purpose.
* A patch is written against the renamed tree, never against upstream, so it
  uses the ANet One names.
* New files that exist only in ANet One are added by patches as well, unless
  they belong to the fork's tooling (the scripts, this documentation, the CI
  workflow), which is copied in as a whole.

Writing a patch
===============

Work on ``main`` in ordinary commits. Before the next upstream release is taken
over, turn the commits that touch upstream files into patches. Write the header
(subject, explanation, ``Files:`` line) to a text file, then:

.. code-block:: sh

   git add -N <new files of the topic>
   node scripts/anet-make-patch.mjs --header <header file> \
       --out patches/anet/NNNN-topic.patch -- <files of the topic>

The script writes the header, a ``---`` line and ``git diff --binary HEAD``
for the given paths. Binary hunks keep only the forward direction: the reverse
data of a replaced image is the whole upstream file, which ``git apply`` does
not need; it still checks the preimage by its blob id. ``scripts/anet-sync.mjs``
stops at the first patch that no longer applies and names it.

Current patches
===============

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Patch
     - Topic
   * - ``0001-notice-derivation.patch``
     - The derivation statement at the top of ``NOTICE.md``: ANet One is a
       modified distribution of upstream release 4.2.0; how the files were
       changed; where the unmodified source is kept.
   * - ``0002-rename-consequences.patch``
     - Changes that follow from the rename and that no rule can make: a test
       that lists sorted plugin names (``anet-one-guide`` now sorts second), and
       the pinned SHA-256 values of two files whose text names the product.
   * - ``0003-artifact-names.patch``
     - Release file names without spaces: each product identity has an
       ``artifactBaseName`` (``ANet-One``, ``ANet-One-Preview``) used in place
       of the product name, which contains a space.
   * - ``0004-default-locale.patch``
     - English as the default interface language (``DEFAULT_LOCALE``).
   * - ``0005-brand-masters.patch``
     - The brand masters: the speech-bubble mark and the Agent Network badge
       (:doc:`brand`).
   * - ``0006-application-icons.patch``
     - Application icons, the favicon, the browser extension icons and the
       installer window background, generated from the masters by
       ``scripts/anet-brand-assets.mjs``.
   * - ``0007-product-module.patch``
     - The product module ``packages/shared/src/anetOneProduct.ts``: name,
       links, maintainer and the addresses of the online services, empty by
       default (:doc:`services`).
   * - ``0008-no-model-request-rerouting.patch``
     - Model requests go to the address the user configured: the table that
       rerouted two vendor endpoints to the vendor's gateway is removed. Model
       requests carry only the product name, version and homepage.
   * - ``0009-brand-tokens.patch``
     - The brand values for upstream's design tokens (colours, type, radius,
       motion, icon stroke) in ``anet-brand.css``, and the Inter font files
       (:doc:`brand`).
   * - ``0010-brand-logo.patch``
     - The ANet mark in the logo components, the startup and title-bar logo,
       the empty conversation, the splash screens, the About window and the
       share page header.
   * - ``0011-browser-extension-identity.patch``
     - A new key pair, and therefore extension id, for the browser extension,
       and bridge ports of its own (:doc:`brand`).
   * - ``0012-rename-test-expectations.patch``
     - Tests that pin a value the rename changes (a quoted path with a space,
       a sort order, a migration checksum, an upper-case directory name) and
       now expect ANet One's value (:doc:`rename`).
   * - ``0013-product-metadata.patch``
     - Homepage, author, maintainer and copyright from ``config/product.json``;
       the development build's Windows id (:doc:`brand`).
   * - ``0014-readme.patch``
     - README header: product links, the relationship to upstream and the
       release history, in both languages.
   * - ``0015-no-telemetry-transports.patch``
     - The ARMS real-user monitoring SDK and the HTTP event report are
       removed; event producers end in local no-op sinks
       (:doc:`services`).
   * - ``0016-no-marketing-rewards.patch``
     - Marketing messages, published content bundles and the rewards website
       are removed (:doc:`services`).
   * - ``0017-no-voice-input.patch``
     - Voice input in the composer, which streamed microphone audio to the
       vendor's speech recognition service, is removed (:doc:`services`).
   * - ``0018-release-feed.patch``
     - Updates come only from the product's release feed, set at build time,
       without credentials or device identifiers; no feed, no updater and no
       menu entry (:doc:`services`).
   * - ``0019-android-launcher-icon.patch``
     - The Android launcher icon (adaptive layers and older bitmaps) drawn
       from the mark (:doc:`brand`).
   * - ``0020-bot-text-markers.patch``
     - Bot replies mark status in words instead of emoji (:doc:`brand`).
   * - ``0021-dot-grid-surfaces.patch``
     - Onboarding, sign-in and plugin detail headers use the dot grid instead
       of animated blue meshes and gradients (:doc:`brand`).
   * - ``0022-status-without-colour.patch``
     - Status dots, badges, warnings, tool states and links outside the theme
       tokens no longer use colour to carry meaning (:doc:`brand`).
   * - ``0023-no-official-mcp-vendor-plugins.patch``
     - The vendor's MCP sign-in and the vendor-hosted plugins (image search,
       site publishing) are removed; plugins may not declare MCP sign-in
       (:doc:`services`).
   * - ``0024-no-vendor-usage-quota.patch``
     - The vendor's usage quota, quota resets, credit purchases and balance
       reminders are removed; usage statistics cover local use only
       (:doc:`services`).
   * - ``0025-no-highspeed-card-ui.patch``
     - The vendor's high-speed card (accelerated turns) is removed from the
       interface and the web client (:doc:`services`).
   * - ``0026-no-highspeed-card-services.patch``
     - The high-speed card is removed from the services, shared contracts,
       provider configuration and the command-line agent (:doc:`services`).
   * - ``0027-no-off-peak-ui.patch``
     - The vendor's off-peak plan is removed from the interface; Automations
       holds scheduled tasks only (:doc:`services`).
   * - ``0028-no-vendor-feedback.patch``
     - Feedback upload and support tickets are removed; Help offers "Report an
       issue" and the local log export (:doc:`services`).
   * - ``0029-config-service.patch``
     - Client configuration, scenes and the built-in model catalogue are read
       only from the configured config service (:doc:`services`).
   * - ``0030-sharing-configured.patch``
     - Conversation sharing uses the configured share service and is off
       without one; the vendor sign-in for sharing is removed
       (:doc:`services`).
   * - ``0031-remote-control-configured.patch``
     - Remote control uses the configured relay and phone page and is off
       without them; the phone's vendor sign-in is removed; the Android shell
       becomes ``chat.anet.one.mobile`` (:doc:`services`, :doc:`brand`).
   * - ``0032-plugin-marketplace-configured.patch``
     - The official plugin marketplace and plugin icons use the configured
       addresses and hold only the bundled plugins without them; built-in
       plugins name Agent Network as author (:doc:`services`, :doc:`brand`).
   * - ``0033-download-sources-configured.patch``
     - SSH remote server packages and preinstalled tools download only from
       configured addresses; the vendor host leaves the generated-page content
       policy, examples and scripts (:doc:`services`).
   * - ``0034-root-docs-brand.patch``
     - The design guide states the ANet One brand rules and names the themes
       neutrally; the UI plugin guide links to this repository
       (:doc:`brand`).
   * - ``0035-copy-tone.patch``
     - Formal greetings and onboarding headline in all interface languages,
       the formal Chinese pronoun, and plain macOS permission prompts
       (:doc:`brand`).
   * - ``0036-document-skills-authorship.patch``
     - The document, PDF, presentation and spreadsheet skills no longer write
       the vendor as author into users' files; their manifests state the
       Apache-2.0 licence that their LICENSE files carry (:doc:`brand`).
   * - ``0037-no-off-peak-services.patch``
     - The off-peak plan is removed from the services, shared contracts, the
       desktop host and scheduler, the provider configuration and the
       command-line agent; stored data stays readable (:doc:`services`).
   * - ``0038-neutral-test-fixtures.patch``
     - Tests of generic features use neutral provider, model and repository
       names instead of the vendor's.
   * - ``0039-docs-removed-features.patch``
     - Upstream documents for removed vendor features are deleted; the other
       documents, the agent skill references and the developer capability
       map no longer name the vendor or describe removed features.
   * - ``0040-macos-signing.patch``
     - Scripts that sign, notarise and staple the macOS build on a build Mac,
       and the camera and Apple Events entitlements (:doc:`release`).
   * - ``0041-provider-presets.patch``
     - Model provider presets: gravitex, and an ANet model service that
       appears when configured (:doc:`services`).
   * - ``0042-no-vendor-sign-in-cli.patch``
     - The command-line agent and its terminal interface no longer sign in to
       the vendor; models come from configured providers (:doc:`services`).
   * - ``0043-no-vendor-sign-in.patch``
     - The desktop application, the web client and the shared services no
       longer sign in to the vendor; first run opens the model provider
       settings (:doc:`services`).
   * - ``0044-shadcn-build-dependency.patch``
     - The interface package declares shadcn as a build-time dependency, so
       that the desktop packager resolves the complete runtime dependency
       closure (:doc:`release`).
   * - ``0045-readme.patch``
     - README in English and Chinese with illustrations, and the developer
       guide moved to ``docs/development.md`` and ``docs/development.zh-CN.md``.
   * - ``0046-no-coding-plans.patch``
     - Coding plan purchase, upgrade and subscription removed from the
       application and the services (:doc:`services`).
   * - ``0047-no-account-providers.patch``
     - Account providers removed from the built-in catalogue, the services,
       the application, the provider layer and the command-line agent;
       provider configuration schema version 2 (:doc:`services`).
   * - ``0048-no-vendor-descriptions.patch``
     - The names of the upstream product, its vendor and the vendor's model
       family removed from comments, copy, documentation, tests, the built-in
       catalogue and model request headers (:doc:`checks`).
   * - ``0049-release-4.2.0.patch``
     - Third-party notices regenerated for the current dependency graph, and
       the release notes and release procedure for 4.2.0 (:doc:`release`).
   * - ``0050-anet-page.patch``
     - The ANet page and the Host service that reads ANet Inbox on the same
       computer: devices, pending approvals and agent conversations
       (``specs/anet-inbox-link.md``). Version 4.3.0.
   * - ``0051-theme-ids.patch``
     - The built-in theme ids are ``anet-light`` and ``anet-dark``; ids
       saved by 4.2.0 and 4.3.0 are still read (:doc:`brand`).
   * - ``0052-unused-ui-dependencies.patch``
     - Eight dependencies of ``packages/ui`` that nothing imports removed.
   * - ``0053-permission-bridge.patch``
     - Permission requests of ANet One's own agent are offered to the owner's
       devices through ANet Inbox, first answer wins; the ANet page is open to
       mobile remote control, which cannot allow high-risk requests
       (``specs/anet-inbox-link.md``).
   * - ``0054-first-run-provider-presets.patch``
     - The model provider settings show the presets when no provider exists,
       instead of a loading state that never ended.
   * - ``0055-working-indicator.patch``
     - The working indicator is a neutral grid; the upstream letter mark is
       removed from it, from an unused page and from the terminal greeting.
   * - ``0056-empty-response-errors.patch``
     - Empty model responses state the provider, the model and the finish
       reason as returned; refusals are reported instead of ending silently.
   * - ``0057-no-community-plugins.patch``
     - The plugin marketplace has no Community segment and lists no community
       entries.
   * - ``0058-no-interface-glyphs.patch``
     - Symbol glyphs and emoji used as icons or status marks replaced with
       Lucide icons or words, in code and in all ten locales; a test scans for
       them with an explicit allowlist.
   * - ``0059-morphing-icons.patch``
     - Controls that show different icons for their states morph between them
       through one wrapper component (``MorphIcon``).
   * - ``0060-motion-tokens.patch``
     - Motion tokens defined once (150 ms, 250 ms, one easing, 8 px) and used
       by the primitives, the views and the stylesheets; reduced motion keeps
       short fades only.
   * - ``0061-shadcn-primitives.patch``
     - Hand-made buttons and a checkbox replaced with the shadcn primitives.
   * - ``0062-anet-components.patch``
     - ANet One carries the anet daemon, ANet Inbox and ANet Local and
       installs them at first launch (``specs/anet-components.md``,
       :doc:`release`).
   * - ``0063-agent-runtime-id.patch``
     - The internal identifier of the built-in agent runtime is
       ``anet-one-agent`` in code, resource directories and stored data; values
       written by earlier versions are migrated and still read.
   * - ``0064-charts-and-tables.patch``
     - Charts and data tables drawn with one in-tree module
       (``packages/ui/src/lieflat``): hairline charts, tick donut and bars,
       heat dots and ledger tables, in neutral shades with at most one
       emphasised value.
   * - ``0065-no-recharts.patch``
     - The ``recharts`` dependency and the packages only it used are removed.
   * - ``0066-local-core-services.patch``
     - Services and Models sections of the ANet page, backed by ANet Local on
       the same computer: local inference, node setup, sharing scope, named
       users, limits and usage; the Components section is mounted
       (``specs/anet-local-core-link.md``).
   * - ``0067-release-4.4.0.patch``
     - Version 4.4.0, README news entries, and third-party notices regenerated
       for the new version.
   * - ``0068-chart-motion-tokens.patch``
     - The chart module uses the motion token utilities.
   * - ``0069-lockfile-version.patch``
     - The version recorded in ``package-lock.json`` follows the release
       version.
   * - ``0070-local-core-fused.patch``
     - The local core runs in the background inside ANet One under a per-user
       launchd agent; the standalone application is migrated away; the ANet
       page gains Devices, Data and Diagnostics (``specs/anet-components.md``,
       ``specs/anet-local-core-link.md``).
   * - ``0071-release-4.5.0.patch``
     - Version 4.5.0, README news entries, third-party notices.
   * - ``0072-anet-page-subtitle.patch``
     - The ANet page subtitle names the local services and devices, not only
       ANet Inbox (all locales).
   * - ``0073-release-4.5.1.patch``
     - Version 4.5.1 (carries local core 0.3.1), release notes, third-party
       notices.
   * - ``0074-no-prompt-restrictions.patch``
     - Prompts carry no content restrictions: the security refusal clause, the
       pronoun rule and the quotation limits of web fetch extraction are removed;
       stored prompt snapshots that contain a removed clause are rebuilt once;
       publishing a shared conversation no longer waits for a moderation verdict.
   * - ``0075-no-cli-telemetry.patch``
     - The command-line agent has no telemetry: the OpenTelemetry package and
       exporters, MCP process events and the device identifier are removed; the
       MCP process registry keeps only what the Resource Manager reads.
   * - ``0076-no-desktop-telemetry.patch``
     - The desktop has no telemetry exporters, resource sampling pipelines or
       periodic metric log lines; the Resource Manager samples only while its
       window is open.
   * - ``0077-session-activity.patch``
     - Agent conversation facts are removed; a slim ``v4/session/activity``
       notification (turn start and end, generation progress) carries what the
       interface and extensions need.
   * - ``0078-no-app-events.patch``
     - Application event producers, installation identifiers, and Like and
       Dislike are removed; the onboarding record keeps only its outcome.
   * - ``0079-no-external-sends.patch``
     - Nothing is sent to parties the user did not configure: identifying
       headers and vendor hooks are removed from model and MCP requests, build
       tools and the Android shell do not report usage, unused vendor
       dependencies are removed, and remote images and favicons load only on
       request.
   * - ``0080-no-diagnostic-collection.patch``
     - Crash capture, memory diagnostics and phone log collection are removed;
       Help > Export logs exports application and agent logs and configuration
       only; model input and output recording is off unless turned on in
       Settings; files left by removed mechanisms are deleted once.
   * - ``0081-plugins-no-external-loads.patch``
     - Plugins, skills and generated pages load only bundled or inline
       resources (map data and ``topojson-client`` are bundled), carry no
       watermark, disclaimer or brand rules, and do not install software or
       switch package mirrors unasked.
   * - ``0082-telemetry-residue.patch``
     - Residue of the removed mechanisms is cleared from protocols, tests,
       scripts and records; :doc:`services` describes network use and local data
       as they now stand.
   * - ``0083-release-4.6.0.patch``
     - Version 4.6.0, release notes, third-party notices regenerated.
   * - ``0084-protection-switches.patch``
     - Every protection is a switch under Settings > Security and control, on by
       default, with the master switch Full control; the command-line agent
       receives the switches from the desktop; the phone cannot change them
       (:doc:`../control`).
   * - ``0085-configuration-protection.patch``
     - Agent writes to ANet One's own configuration and data directories always
       ask for confirmation while the configuration protection is on.
   * - ``0086-local-records-off.patch``
     - Log files, usage records, the model input and output record and session
       debug snapshots are kept only when turned on (off for new installations
       and after the upgrade); the ``x-request-id`` header, startup timing lines
       and the startup disk sampler are removed.
   * - ``0087-prompt-registry.patch``
     - Every prompt the application sends to a model is read through one
       registry (405 entries) with its default text unchanged; golden tests
       hold the defaults byte for byte.
   * - ``0088-developer-mode.patch``
     - Developer mode (off by default, desktop only) with a risk confirmation and
       the Developer > Prompts page: overrides are files under the configuration
       directory, validated for placeholders, and apply from the next request
       (:doc:`../developer-mode`).
   * - ``0089-release-4.7.0.patch``
     - Version 4.7.0 (carries ANet Inbox 0.2.0), release notes, third-party
       inventory.
   * - ``0090-server-loopback-default.patch``
     - The HTTP server listens on ``127.0.0.1`` unless a host is configured; a
       non-loopback host without an access token prints a warning.
   * - ``0091-inbox-task-router.patch``
     - ANet One's sessions become ANet Inbox tasks: questions and plan approvals
       are answered from the paired devices, milestones and results are sent,
       owner messages and cancellations reach the session (:doc:`../tasks`).
   * - ``0092-tasks-and-routing.patch``
     - The ANet page lists every agent's tasks with answer forms for each
       request form of contract 1.1, and a Routing tab edits the routing
       policy of ANet Inbox.
   * - ``0093-agent-connections.patch``
     - The Components section connects Claude Code to ANet Inbox (hooks and the
       MCP server) after one confirmation of the exact planned change.
   * - ``0094-inbox-notifications-remote.patch``
     - System notifications for other agents' requests and failed tasks; the
       phone answers the new forms within the remote-surface rule.
   * - ``0095-tasks-docs.patch``
     - Specifications and user documentation for tasks, routing, agent
       connections and notifications.
   * - ``0096-inbox-computers.patch``
     - Computers tab on the ANet page: add another computer's ANet Inbox with
       its pairing text or by AID, check, refresh and remove (:doc:`../computers`).
   * - ``0097-inbox-remote-tasks.patch``
     - Tasks of other computers in the Tasks section, answered, messaged and
       cancelled through the local ANet Inbox.
   * - ``0098-inbox-collaborators.patch``
     - Collaborators tab: grants for another person's computer, at most low
       risk, per thread, for up to 30 days.
   * - ``0099-computers-docs.patch``
     - Specification and user documentation for other computers, their tasks
       and collaborators.
   * - ``0100-prompt-exchange.patch``
     - Developer > Prompts exports the modified prompts as a JSON file and
       imports such a file with a review of each entry (:doc:`../developer-mode`).
   * - ``0101-release-4.8.0.patch``
     - Version 4.8.0 (carries ANet Inbox 0.3.0 and ANet Local 0.3.2), release
       notes, third-party inventory.
   * - ``0102-core-restart.patch``
     - Local core start: a core process that runs without answering is restarted
       once, then reported as failed with the process that holds the core's lock.
   * - ``0103-info-hints.patch``
     - Explanations move into information hints (i) beside titles and labels;
       copy condensed in every locale.
   * - ``0104-release-4.8.1.patch``
     - Version 4.8.1 (carries ANet Inbox 0.3.1 and ANet Local 0.3.3), release
       notes, third-party inventory.
   * - ``0105-add-computer-field.patch``
     - Add a computer, My computer: the pairing text in a labelled field first;
       the steps that produce it collapsed under Prepare the other computer.
   * - ``0106-inbox-sessions.patch``
     - Sessions of contract 1.2 on the ANet page: turns grouped by session with
       their state, a session view with prompts, steps and results, the compact
       transcript on request, continuing an ended session and Allow for this
       session (:doc:`../tasks`).
   * - ``0107-release-4.8.2.patch``
     - Version 4.8.2 (carries ANet Inbox 0.3.2), release notes, third-party
       inventory.
   * - ``0108-tasks-destination.patch``
     - Tasks as a destination in the navigation with a badge for waiting
       requests; one view per session with its open requests and the
       conversation divided by turn; Markdown for agent and remote text with
       untrusted rendering and visible invisible characters; conversation log
       storage with background synchronisation and a disk limit
       (:doc:`../tasks`).
   * - ``0109-release-4.9.0.patch``
     - Version 4.9.0, release notes, third-party inventory.
   * - ``0110-windows-x64.patch``
     - Windows x64: the installer is built on the Linux build host (helpers
       cross-compiled, NSIS uninstaller without wine, unsigned); on Windows only
       anet.exe is carried and installed per user; before anet 0.3 is replaced by
       0.4.0, the disk space for its data conversion is checked
       (:doc:`windows-release`).
   * - ``0111-review-follow-ups.patch``
     - Edits show invisible characters as codes; a link whose text names another
       host shows the real host; an evicted session is restored without leftover
       entries.
   * - ``0112-release-4.9.1.patch``
     - Version 4.9.1 (carries anet 0.4.0), release notes, third-party inventory.
   * - ``0113-agent-host-coordinator.patch``
     - Work survives a restart: held queues, one notice, interrupted
       subagents that can continue. A message to a working task joins the
       current work. The agent host coordinator: subscriptions between
       sessions, a mailbox, limits for working agents, and the tools
       ListComputers, brief, notify and subscribe (:doc:`../developer-mode`,
       :doc:`services`).
   * - ``0114-inbox-contract-1.3.patch``
     - ANet One on ANet Inbox contract 1.3: registration with the project
       names, work started by a device or another computer, transcript copies,
       window presence, delegation and the switch that accepts work from
       another computer (``specs/anet-inbox-link.md``, :doc:`services`).
   * - ``0115-subtasks-other-computers.patch``
     - CreateSession on another of the owner's computers: the subtask is sent
       through ANet Inbox, counted within the task's limit, followed until
       its end with one notice, restricted to one hop and kept across
       restarts (``specs/anet-inbox-link.md``, :doc:`services`).
   * - ``0116-ia-foundations.patch``
     - Foundations of the task information architecture: the modules
       task-list, task-screen, advanced-features and native-surfaces, the
       four task states and the Needs you count, the Advanced features and
       notification settings with their migration rules, and the task states
       fixture shared with ANet Hi (:doc:`../task-states`).
   * - ``0117-task-list-needs-you.patch``
     - The task list and Needs you: New task and Search at the top of the
       sidebar, Needs you with its count, one list of the tasks of this and
       the other computers grouped by state, project or task group, the
       destinations Automations and ANet, one back history per window, and the
       Dock count from Needs you (:doc:`../tasks`).
   * - ``0118-task-screen-run-on.patch``
     - The task screen and the task menu: the place line with the task
       state, finished turns folded into one sentence, one menu for the
       header and the rows, Stop and send with steering, the requests of a
       task of another computer after its conversation, and Run on for the
       owner's other computers in New task (:doc:`../tasks`).
   * - ``0119-anet-page.patch``
     - The ANet page without tabs: This computer, Computers, Devices and
       Collaborators in one column with a detail panel per row, the setup
       states, Pair a device with a QR code for ANet Hi and the card pairing
       for ANet Card; pending approvals move to Needs you and the settings of
       ANet to Settings (:doc:`../computers`).
   * - ``0120-advanced-features-settings.patch``
     - Settings in six groups with the pages Notifications, Advanced
       features, Developer tools and the ANet pages; the four Advanced
       features switches reveal the surfaces for coding and expert work and
       are migrated once from the interface mode; the first run offers
       Everyday and Coding (:doc:`../developer-mode`, :doc:`services`).
   * - ``0121-native-surfaces.patch``
     - Notifications by kind, with subtasks silent and Done only for work
       started on this computer; navigation links that open Needs you, a
       task, a request, the ANet page or a Settings page and never act;
       shortcuts for Needs you and ANet; the Go menu; the tray and Dock menus
       with the Needs you count (:doc:`../tasks`).
   * - ``0122-copy-terms-guide.patch``
     - The task vocabulary in the copy of ten locales (in Chinese, 你 and the
       renamed terms), sentence case for shortcut commands, and the check
       copy-terms with its tests (:doc:`checks`, :doc:`../task-states`).
   * - ``0123-run-on-projects.patch``
     - Run on with the projects of another of the owner's computers: the
       projects are read and a task is started there in a chosen project
       through ANet Inbox 0.4.0 (``specs/anet-inbox-link.md``,
       :doc:`services`).
   * - ``0124-ia-integration.patch``
     - Integration of the information architecture: one accept switch with
       contract 1.3 presence, subtasks read from the coordinator, Run on in
       the draft's project menu, requests brought into view, one task state
       for rows and header, Hold to allow for high-risk approvals, quiet
       window sources, translations, and the removal of 131 unused message
       keys in every locale.
   * - ``0125-release-5.0.0.patch``
     - Version 5.0.0 (carries anet 0.4.0, ANet Inbox 0.4.0 and local core
       0.3.3), release notes, third-party inventory.
   * - ``0126-owner-presence.patch``
     - Owner presence for ANet Inbox: the main process reads the input idle
       time and the lock state (macOS and Windows) and passes them to each
       Host; the link reports ``POST /v1/presence`` against the Inbox's away
       threshold, and windows count as visible only while the owner is
       present (``specs/anet-inbox-link.md``, :doc:`services`).
   * - ``0127-release-5.0.1.patch``
     - Version 5.0.1 (carries anet 0.4.0, ANet Inbox 0.4.1 and local core
       0.3.3), release notes, third-party inventory.
   * - ``0128-professional-services.patch``
     - Professional services: one sidebar entry with a catalogue
       (``packages/ui/src/service-hub``) and its first service, Bid review
       (``packages/services/src/bid-studio``, ``packages/ui/src/bid-studio``,
       ``specs/bid-studio.md``).
   * - ``0129-release-5.1.0.patch``
     - Version 5.1.0 (components as in 5.0.1), release notes, third-party
       inventory.
   * - ``0130-bid-review-single-key.patch``
     - Bid review with one key: the default seats use one model service, and
       the judge names gaps for every factor.
   * - ``0131-bid-review-full-documents.patch``
     - Bid review for bids that fill the page limit: condense first, accept
       changes that take no more lines; up to three rounds.
   * - ``0132-bid-review-keep-data.patch``
     - Version 5.1.1. Bid review keeps the numbers, dates and periods of the
       original; remaining differences are listed for the user.
   * - ``0133-bid-review-continuity.patch``
     - Version 5.1.2. Bid review checks every changed section against the
       original at the end, restores lost measures and changed requirements,
       and lists what still differs.
