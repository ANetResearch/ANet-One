==========================
Network use and local data
==========================

This page states what ANet One sends over the network, to whom and when, and
what it keeps on the computer. It describes the current source tree; the
upstream services that were removed are listed at the end.

Principles
==========

* **No tracking.** The application records no usage events. There is no event
  sink, no analytics, no user-action tracing, no performance or timing
  report, no crash reporter and no metrics pipeline, and no code path that
  would send such data if a variable were set.
* **No telemetry transport.** Neither the desktop application nor the
  command-line agent contains an OpenTelemetry exporter or any other
  telemetry client. No build setting, environment variable or project
  ``.env`` file enables one. ``OTEL_*`` variables are passed unchanged to the
  commands and MCP servers the agent starts, for the use of those programs.
* **No device or installation identifier.** The application creates no
  persistent identifier for the computer, the installation or the user, and
  sends none: not to model providers, not with the update check, not to
  configured services. No request carries a per-request identifier such as
  ``x-request-id``. The only identifiers sent are those a protocol needs,
  each random and limited to its use: the conversation's session identifier
  for the OpenCode Go service, and the registration identifier at a remote
  control relay.
* **No service of its own.** Every request goes to an address that the user
  configured, that a distribution configured at build time, or that the user
  or the agent addressed in a conversation. An empty address turns the
  feature off without a request.
* **No content restriction of its own.** The application adds no content
  policy to system prompts, tools, skills or sharing. A refusal or content
  filter applied by a model provider is reported as the provider's decision.
* **Records are off by default.** Log files, usage records, the record of
  model requests and responses and session debug snapshots are each kept only
  while their switch in Settings > Security and control > Records on this
  computer is on; every switch is off for new installations and after the
  upgrade to this version (:doc:`../control`). No start-up timing is logged
  and no periodic sampling runs.
* **Logs stay local.** Logs are written on the computer and leave it only
  when the user exports them (:ref:`export-logs`).

Requests the application makes
==============================

.. list-table::
   :header-rows: 1
   :widths: 22 30 48

   * - Request
     - When
     - Recipient and content
   * - Model requests
     - When a conversation runs a turn; for auxiliary steps such as
       compaction, the session title and memory; for commit message
       suggestions; and for the provider connection test.
     - The address configured for the provider. Prompts, history, tool
       results and attachments, with the headers listed in
       :ref:`model-requests`.
   * - Update check
     - Only in builds made with an update feed. The released macOS build
       checks at startup and then every 15 minutes (every 2 minutes while
       an update is offered or downloaded).
     - The feed given at build time; for the released macOS build, the
       ``latest-mac.yml`` asset of the latest GitHub release. Platform and
       release channel only. An update is downloaded when the user chooses
       to, or automatically if the user turned that on.
   * - Configured services
     - Only while the corresponding address is set (:ref:`service-addresses`).
     - Configuration and scenes, conversation sharing, the remote control
       relay and phone page, the plugin marketplace catalogue and icons,
       preinstalled tools, remote server packages, the ANet model service.
   * - MCP servers
     - When a server added by the user, by a workspace or by a plugin is
       enabled and the agent starts.
     - The server's own address or process. Protocol negotiation, tool
       discovery, OAuth when the server declares it, and the tool name and
       arguments of each call.
   * - Web fetch and web search
     - When the user or the agent asks for them in a conversation.
     - Web fetch requests the given address and identifies itself as
       ``ANet-One-WebFetch/0.1`` with the repository address; the page
       content may then be passed to the configured model. Web search runs
       through the configured provider's own search tool.
   * - Browsing
     - When the user opens a page in the embedded browser, or the agent
       uses the browser tool.
     - The sites opened, as in any browser.
   * - Plugins from added sources
     - When the user adds, refreshes or installs from a marketplace or a
       repository.
     - The marketplace or repository host, for example GitHub.
   * - Remote hosts and bots
     - SSH hosts the user adds; bot channels only while remote control is
       configured and a bot is set up.
     - The host, or the chosen chat platform (Telegram, Feishu, Lark,
       WeChat), with the content the bot is set to deliver.
   * - Document skills
     - On the first PDF compile with Tectonic; Chromium, LibreOffice and
       Python packages only after the user agrees to install them.
     - Tectonic downloads its TeX bundle; installers use the platform
       package manager or the package index, and package mirrors in China
       only when requested.
   * - Remote images
     - When the user selects the placeholder of an image in Markdown.
     - The image host.
   * - Links
     - When the user selects a link such as Help > Report an issue or
       Help > Changelog.
     - Opened in the system browser.

ANet Inbox and the local core are reached through Unix sockets on the same
computer. ANet One sends no request to a hub. The local core and the anet
daemon are separate programs with their own network behaviour; ANet One asks
the local core to set up a node only when the owner does so on the ANet page.

With no provider configured and no address set, a build from source makes no
network request of its own at startup; the released macOS build makes only the
update check.

.. _agent-coordination:

Agents, ANet Inbox and other computers
======================================

The Host of this computer (the desktop application's local Host, or a
standalone server) coordinates its agents in
``<application configuration directory>/agent-host/coordinator.sqlite``
(directory mode 700, file mode 600): which sessions follow which, the
messages waiting for a session, the creations waiting for a free place (at
most four working subtasks per task and eight working agents per computer),
the map from ANet Inbox tasks to sessions and the subtasks sent to other
computers. Nothing in it leaves the computer. Held messages are deleted
after 7 days, subscriptions that have not changed for 30 days and task links
after 30 days.

With ANet Inbox 0.4.0 or later (contract 1.3), ANet One registers with the
computer's ANet Inbox and gives it, over the same Unix socket:

* its version;
* the names of the projects opened or worked in within 30 days, at most 200,
  with tokenised identifiers and never their paths, at start and every 10
  minutes when the list has changed;
* while the Inbox's policy shares transcripts, copies of the task
  conversations in the entry form of contract 1.2: no reasoning, tool output
  only when that policy allows it, texts of at most 4,000 characters;
* while a window is visible, whether it is focused and which task it shows,
  on each change and every 60 seconds; phone remote control and remote
  projects report nothing;
* on macOS and Windows, whether the owner is at this computer
  (``POST /v1/presence``): ``{"present":true,"ttl_s":45}`` every 30 seconds
  while the owner is present, and ``{"present":false}`` once when the owner
  leaves.

The owner counts as present while the screen is not locked, the computer is
not suspended, and the time since the last keyboard or pointer input is below
the Inbox's away threshold (``away_after_s`` of ``GET /v1/routing``, read when
ANet One registers, at every status check and after the policy is saved in
ANet One; 120 seconds when it cannot be read; with 0, input does not count and
the owner is never reported present). The desktop application's main process
reads the input idle time every 15 seconds and follows the lock-screen,
unlock-screen, suspend and resume events, and passes ``{idleS, locked}`` to
each window's Host; the idle time of the latest sample grows with its age, so
that samples that stop arriving turn into absence at the threshold. A lock or
unlock event decides the lock state until the second sample after it, since
the system may still report the state before the event. While
owner presence is read, a window counts as visible only while the owner is
present, so that an open window no longer keeps the owner's phones silent
after the owner has left. The input idle time and the lock state themselves
never leave the computer; ANet Inbox learns only present or not present.
While the owner is reported present, ANet Inbox counts the owner as at the
computer for every agent except background runs without a terminal: requests
routed *When away from the computer* are asked at the computer, and results
do not alert phones. On Linux, in a standalone
server, and until the first sample has arrived, owner presence is not read,
nothing is reported and windows report their visibility as in ANet One 5.0.0.

What ANet Inbox passes on to the owner's devices and computers follows its own
policy. Work that a paired device or another computer starts here runs in the
chosen project or in ``~/Documents/ANet Tasks`` (mode 700, created when first
needed), and its origin is kept in ``<application configuration
directory>/anet-inbox/work-origins.json`` (mode 600, at most 500 entries).
With ANet Inbox 0.3 only the status is read.

A subtask that an agent creates on another of the owner's computers is handed
to ANet Inbox as a delegation: the prompt with its brief (at most 12 KiB
together), a title of at most 120 characters, whether the creator wants to be
notified, and a reference to the creating session. No project, role or file of
this computer is sent; the other computer runs the subtask in its own ANet
Tasks folder. ANet Inbox delivers the delegation to the other computer, which
accepts it only while *Accept subtasks from <computer>* is on there (off by
default). The subtask's state is kept in the coordinator's store (ended
subtasks for 7 days, open ones for 30 days).

Run on reads the projects of another of the owner's computers, and starts a
task there, through this computer's ANet Inbox (``POST /v1/computers/projects``
and ``POST /v1/computers/tasks``). The names and identifiers of that
computer's projects come back; the task text (at most 4,000 characters), the
chosen project's identifier and a title are sent. Only computers whose ANet
Inbox this computer joined are offered.

.. _service-addresses:

Service addresses
=================

``packages/shared/src/anetOneProduct.ts`` holds the product identity and
links (name, homepage, releases, documentation, issues, maintainer;
``config/product.json`` is the same data for build scripts) and the service
addresses. Each address is empty by default and can be set at build time or
through the environment at launch:

.. list-table::
   :header-rows: 1
   :widths: 30 35 35

   * - Service
     - Field
     - Environment variable
   * - Configuration, scenes, built-in model catalogue
     - ``configServiceUrl``
     - ``ANET_ONE_CONFIG_SERVICE_URL``
   * - Update feed
     - ``releaseFeedUrl``
     - ``ANET_ONE_RELEASE_FEED_URL`` (build time only)
   * - Sharing
     - ``shareServiceOrigin``, ``shareWebUrl``
     - ``ANET_ONE_SHARE_SERVICE_ORIGIN``, ``ANET_ONE_SHARE_WEB_URL``
   * - Remote control
     - ``remoteRelayWsUrl``, ``remoteWebUrl``
     - ``ANET_ONE_REMOTE_RELAY_WS_URL``, ``ANET_ONE_REMOTE_WEB_URL``
   * - Plugin marketplace and icons
     - ``pluginMarketplaceUrl``, ``pluginAssetsBaseUrl``
     - ``ANET_ONE_PLUGIN_MARKETPLACE_URL``, ``ANET_ONE_PLUGIN_ASSETS_BASE_URL``
   * - Preinstalled tools
     - ``preinstalledToolsBaseUrl``
     - ``ANET_ONE_PREINSTALLED_TOOLS_BASE_URL``
   * - Remote server packages
     - ``remoteAssetReleaseRoots``
     - ``ANET_ONE_REMOTE_ASSET_RELEASE_ROOTS`` (comma-separated)

The ANet model service preset reads ``ANET_ONE_MODEL_SERVICE_URL`` and
``ANET_ONE_MODEL_SERVICE_MODELS`` (:ref:`model-providers`).

``isEndpointConfigured`` decides whether an address is set (an absolute
``http``, ``https``, ``ws`` or ``wss`` address); code that may only run with a
configured service calls ``requireConfiguredEndpoint``.

.. _model-requests:

Model requests
==============

Requests to model providers go to the address configured for the provider; no
address is rewritten and no request is routed through another service. Apart
from the protocol headers of the provider's API (authentication, content type,
API version), a request carries:

* ``User-Agent: ANetOne/<version>``, exactly. A ``User-Agent`` configured for
  the provider is sent unchanged instead;
* the headers configured for the provider;
* ``x-opencode-session`` with the conversation's session identifier, only
  for the OpenCode Go service (``https://opencode.ai/zen/go``), which uses it
  to keep a conversation on one session.

Beyond these, no request, trace, session, query or device identifier,
application title, referrer, operating system, language, time zone or release
channel is sent, and Anthropic requests carry no ``metadata.user_id``. Request identifiers stay
in the local log. A model is always bound to a configured provider; a bare
model name is refused rather than resolved through a default hosted gateway.

Tool calls to MCP servers carry the session, turn, trace and workspace context
in ``_meta`` only for the built-in servers (``node_repl`` and the official
plugins' servers), which use it to return results to the right conversation.
Servers added by the user, by a workspace or by a third-party plugin receive
only the tool name and arguments.

When a provider ends a response without any output and states the reason as a
content filter (``content_filter``, ``content-filter``, ``sensitive``) or a
refusal (``refusal``), the turn ends with an error that names the model, the
finish reason exactly as the provider returned it and the number of input
tokens the provider reported. Such a turn is not retried automatically.

Updates
=======

The desktop application checks for updates only when three conditions hold:
the build is the production identity, updates were enabled at build time
(``ANET_ONE_AUTO_UPDATE=1``), and a release feed was given at build time
(``ANET_ONE_RELEASE_FEED_URL``). Otherwise the updater does not start and the
Help menu has no "Check for Updates" entry. The released macOS build is made
with the feed
``https://github.com/ANetResearch/ANet-One/releases/latest/download/latest-mac.yml``
(:doc:`release`). A packaged build reads no other source: command-line
arguments, environment variables and the backend address cannot change where
an installer is downloaded from. An unpackaged development build may override
the feed with ``--anet-one-update-feed-url`` or ``ANET_ONE_UPDATE_FEED_URL``.

The feed is the address of an electron-builder manifest (``latest.yml``,
``latest-mac.yml``, ``latest-linux.yml``). ``{platform}`` (for example
``darwin-aarch64``) and ``{channel}`` (``stable`` or ``preview``) in the
address are replaced; both are also sent as the ``platform`` and ``channel``
query parameters and the ``X-Platform`` and ``X-Release-Channel`` headers, so
the manifests can be served as static files. Files named in a manifest are
resolved relative to it. The request carries no credential and no
identifier: electron-updater's per-installation staging identifier
(``x-user-staging-id`` and the ``.updaterId`` file) is held in memory for the
running process only and never sent or written. The updater library sends
``User-Agent: electron-builder``. Installers are verified by the hash in the
manifest and, on Windows and macOS, by the code signature.

Help > Changelog opens the releases page of the repository.

Configuration
=============

Client configuration (rollouts, plugin store order and recommendations, the
vulnerability report link), scenes and the built-in model catalogue are read
from ``<configServiceUrl>/api/v1/client/configs`` and ``.../client/scenes``; a
path in the address is kept. The requests carry the ``app_version`` and
``platform`` query parameters and a random ``X-Request-Id`` per request, and
no credential, device identifier, operating system version, release channel,
interface language or time zone. The read made by the desktop main process
goes through Electron and carries Chromium's default ``User-Agent``.

With ``ANET_ONE_CONFIG_SERVICE_URL`` empty, nothing is requested: rollouts keep
their default values, the force-update guard does not block, scenes are empty,
and the built-in model catalogue is the copy bundled with the application,
which is never refreshed. The address is read at run time from the
environment, so a packaged application needs the variable at launch; the
setting for the backend address does not change it.

Sharing
=======

Conversation sharing (publishing a conversation, importing a shared one, and
Settings > Shares) is available only when both ``ANET_ONE_SHARE_SERVICE_ORIGIN``
(the API, requested under ``<origin>/api/v1``) and ``ANET_ONE_SHARE_WEB_URL``
(the root of the public share pages) are set, at build time or in the
environment at launch. Otherwise the share menu and Settings > Shares are
hidden and every share operation is refused without a request.

Requests carry no credential. A share service that requires authorization
answers with HTTP 401, which the application shows as a refusal with a retry
action. The public share page requests previews anonymously from the
configured share origin, or from its own origin when none is set.

The protocol has no moderation step. The upload acknowledgement carries no
review status, publishing sends a single confirm request and does not wait for
a review result, and a refusal with a code the application does not recognise
is shown as a generic failure that can be retried. Any content policy belongs to
whoever operates the share service. The privacy confirmation before publishing
and the structural, path and SVG checks on shared content remain.

Remote control and bots
=======================

Remote control from a phone needs a relay (``ANET_ONE_REMOTE_RELAY_WS_URL``,
``ws`` or ``wss``) and the phone page (``ANET_ONE_REMOTE_WEB_URL``, ``http`` or
``https``), set at build time or in the environment at launch. Without both, the
remote control manager does not start or poll, and no part of the interface
offers remote control; the bot integrations (WeChat, Feishu, Lark, Telegram),
which are set up from the remote control dialog, are hidden with it, and bots
stored by an earlier configuration neither poll their channels at startup nor
resume polling when the bot configuration changes.

No pairing method exists yet, so even with both addresses configured, pairing
reports that it is not available and no request reaches the relay. The phone
page shows the same notice. The phone sends no usage reports, logs or device
information to the desktop application, and the desktop pushes no
notifications to the phone.

The desktop identifies itself to a relay with a random identifier created when
it registers there and stored with that registration; no installation
identifier is reused. A registration saved by an earlier version without such
an identifier is replaced by a new one on the next connection.

The Android shell (``packages/android``) has the application id
``chat.anet.one.mobile``. Its default remote control address is the Gradle
property ``remoteControlDefaultUrl``, empty by default; only ``https``
addresses on that host are opened. A link is opened by entering it or by
following an ``anet-one://remote`` or matching ``https`` link. The shell has no
QR code scanner and no camera permission. The WebView runs with Safe Browsing
off and with ``android.webkit.WebView.MetricsOptOut`` set, so visited
addresses and usage metrics are not sent to Google, and the application opts
out of Android backup (``android:allowBackup="false"``), so remote control
links and cookies are not copied to a cloud backup.

Plugin marketplace
==================

The official marketplace (``anet-one-plugins-official``) always contains the
plugins bundled with the application. A remote catalogue is added to it only
when ``ANET_ONE_PLUGIN_MARKETPLACE_URL`` (an ``http`` or ``https`` address) is
set; otherwise refreshing the official marketplace makes no request and records
no failure. A marketplace record left by an earlier build that still points at
upstream's catalogue is switched to the configured source, or to the bundled
plugins alone. No third-party marketplace is registered for new profiles; the
Claude Code marketplace on GitHub (``claude-plugins-official``) can be added as
a source, and a profile that already lists it keeps the record. Marketplaces
added by the user are fetched from their own sources.

The marketplace has two segments, Public (the official marketplace) and
Personal (marketplaces added by the user). Entries that a configured catalogue
marks as community-published are not offered for installation, neither in the
marketplace nor among the plugins recommended in a side pane. Plugins already
installed from such entries remain in the list of installed plugins and keep
working. The resource manager groups plugin processes as built-in plugins and
as third-party plugins and MCP servers.

Plugin icons that are not bundled are loaded from
``ANET_ONE_PLUGIN_ASSETS_BASE_URL``; without it the interface shows a default
icon and no icon list is requested. Suggested prompts on an empty conversation
use Lucide icons.

Downloads
=========

Two features download archives, and both use only configured addresses:

* SSH remote servers: the runtime installed on a remote host is downloaded
  from the release roots given at build time (``CDN_DOMAIN`` and
  ``OSS_PATH_PREFIX``) or from ``ANET_ONE_REMOTE_ASSET_RELEASE_ROOTS``, with the
  version appended; ``ANET_ONE_REMOTE_ASSET_CDN_BASE_URL`` overrides both.
  Without any of them nothing is downloaded and only a local release
  directory is used.
* Preinstalled tools: downloaded from ``ANET_ONE_PREINSTALLED_TOOLS_BASE_URL``
  (or the ordered candidates in ``ANET_ONE_PREINSTALLED_TOOLS_CDN_BASE_URL``).
  Without either, the tools have no download target and are not installed.

Generated pages and document skills
===================================

Pages generated by the visualize plugin load only files bundled with the
plugin (Floating UI, Lucide, D3, topojson-client and the world and United
States map topologies) and inline content. Their content security policy names
no external origin, the desktop host cancels every network request such a page
makes, and standalone exports embed the bundled files.

The design plugin's skeletons and examples use system font stacks and draw
charts with inline SVG; they link no web fonts and no script CDNs. Its page
audit aborts every request outside the audited page's own origin and reports
it as an external resource.

The document skills render offline. The HTML-to-PDF, poster and cover
renderers block network requests; math is typeset with a locally installed
KaTeX, or left as LaTeX source with a warning. Chromium and LibreOffice are
installed only after the user agrees, and package mirrors in China are used
only when requested (``USE_CN_MIRROR_FORCE`` or ``-UseChinaMirror``). The LaTeX
engine Tectonic downloads its TeX bundle on the first compile; the PDF skill
states this beforehand and names TeX Live as the offline alternative. Document
metadata carries a title, and an author only when the user names one; the
application's name is not written into documents.

Content shown in the application
================================

The application does not contact third parties to display content:

* Images in Markdown (assistant replies, previews) whose address is ``http``,
  ``https`` or protocol-relative are not loaded automatically. Each is shown as
  a placeholder naming the host, and loads only when the user selects it.
  Workspace files, attachments and ``data:`` images are shown directly. Raw
  HTML ``img`` elements in Markdown go through the same placeholder.
* The new-tab page shows the icons of recently visited sites from a copy taken
  while the site was open: the page's icon is read by the page itself, reduced
  to a 32-pixel PNG and stored with the visit. Icon addresses stored by
  earlier versions are ignored and a default icon is shown.
* The spellchecker uses the operating system on macOS. On Windows and Linux,
  where Chromium would download Hunspell dictionaries from a Google server,
  spellchecking is off in the application, plugin and recorder sessions.

Content policy
==============

The application adds no content restriction of its own:

* The system prompts of the main agent, subagents and workflow children
  contain no refusal clause about the kind of work requested and no rule on
  how to refer to people. A session saved by an earlier version whose stored
  system prompt still contains either clause is given a prompt built from
  the current code on its next request.
* Web fetch passes every page to the model with the same neutral extraction
  instruction; there are no quotation limits or refusal instructions by host.
  The list of preapproved hosts only decides whether a fetch needs approval.
* Sharing has no moderation step (see Sharing).
* The document and design skills require no disclaimers, simulation labels,
  attribution footers or warnings, do not ask to keep or refuse to remove
  watermarks or AI labels, and state no rule about brand logos.

These protections remain, because they guard the user's own system and data:
tool permission prompts and risk classification, secret redaction, egress and
SSRF guards, sandboxing and content security policies, the framing of
untrusted content against prompt injection, the share privacy confirmation,
signature and checksum checks, and the repetition guard of the agent loop.

.. _model-providers:

Model providers
===============

ANet One needs no account. On first run, while no usable model provider
exists, the application opens Settings at the model provider section. There a
user adds a provider from the "Presets" group and enters only an API key, or
chooses a custom provider (group "Other") for any OpenAI-compatible or
Anthropic-compatible service with its base URL and key. While no provider is
configured, the section shows these choices as soon as the local configuration
is read; it makes no network request to do so.

* gravitex: always offered. It uses the OpenAI-compatible Chat Completions API
  at ``https://api.gravitex.ai/v1``; keys are managed at
  ``https://maas.gravitex.ai``. The preset lists claude-sonnet-5-5,
  claude-opus-5-5, gpt-5.6-terra, gpt-5.6-sol, deepseek-v4.1-flash,
  qwen3.8-max and kimi-k3; each was checked with a tool call through the
  gateway. Further models are added to the provider in the usual way.
* ANet: offered first, only when ``ANET_ONE_MODEL_SERVICE_URL`` names an
  ANet-operated model service (an absolute http or https base URL including
  the version path; OpenAI-compatible). ``ANET_ONE_MODEL_SERVICE_MODELS``
  lists its default model IDs, separated by commas. Both are empty by
  default: the preset is then absent and nothing is contacted. A provider
  created from this preset reports a missing template while the variable is
  unset.

Local logs and records
======================

Everything in this section stays on the computer. The data directory is
``~/.anet-one`` unless a custom data directory is set. Each record below is
written only while its switch in Settings > Security and control > Records on
this computer is on, and every switch is off by default; turning a switch off
offers to delete what it recorded (:doc:`../control`). Conversations,
settings, credentials and paired devices are not records and are not affected
by the switches.

.. list-table::
   :header-rows: 1
   :widths: 28 32 40

   * - Record (switch)
     - Location and retention
     - Content
   * - Desktop application log (Log files)
     - ``<data directory>/v2/logs/<date>.log``, one file per day; files
       older than 14 days are deleted at startup.
     - Operational events, warnings and errors of the desktop processes,
       including errors caught by the interface. A renderer, child process
       or unresponsive window that fails writes one line without page
       addresses; an unexpected agent exit is logged with its exit code and
       a redacted stderr excerpt.
   * - Agent log (Log files)
     - ``~/.anet-one/cli/log``; files older than 7 days are deleted.
     - Operational events, warnings and errors of the agent, including
       the identifiers that model providers return. Credentials in
       structured fields are redacted.
   * - Local core log (Log files)
     - ``~/Library/Logs/ANet One/local-core.log`` on macOS, the standard
       error of the LaunchAgent ``chat.anet.one.core``. With the switch off,
       the LaunchAgent's standard output and standard error are
       ``/dev/null``.
     - Diagnostic output of the local core.
   * - Skill and extension activity (Log files)
     - ``~/.anet-one/v2/skills-audit.log`` and
       ``<data directory>/v2/extensions/audit/<date>.jsonl``; extension
       activity is kept for 30 days.
     - The skills activated in a workspace, and each extension's grants and
       actions without prompts or content.
   * - Usage records (Usage records)
     - The tables ``model_usage``, ``turn_usage`` and ``tool_usage`` of the
       local session database.
     - Token counts, durations and outcomes per model call, tool call and
       turn, shown in Settings > Usage and in the summary of a task.
   * - Model I/O record (Model input and output record)
     - ``~/.anet-one/cli/rollout``, at most three session files of 64 MB
       each.
     - Full model requests and responses, with sensitive request headers
       and inline image and video data redacted. See below.
   * - Session debug snapshots (Session debug snapshots)
     - The memory of the agent only; never written to disk.
     - Network status, timing and cache figures of recent model requests,
       shown in the developer tools of a conversation.
   * - Resource manager
     - Nothing is kept.
     - Process figures are read only while the resource manager window is
       open and asks for them.

The redaction described in this section applies while Settings > Security
and control > Secret redaction is on, which is the default (:doc:`../control`).

Model I/O recording is opt-in. Model requests and responses are recorded
only while Settings > Security and control > Model input and output record is
on; it is off by default, and turning it off stops the recording. The model
trajectory view shows the recorded calls of a conversation, or an empty state
that points to the switch. Development builds started from source follow the
same switch and write to a debug directory; tests write none.

.. _export-logs:

Export logs
-----------

Help > Export logs (also in the tray menu, the Windows caption menu and the
startup error screen) is started only by the user, and only while Log files
is on. With Log files off, the menu items are disabled and state why in one
sentence, and the export refuses with the error code ``log-files-off``. It writes a ZIP archive to
``<data directory>/export-log/`` and reveals it in the file manager; if the
archive cannot be written, a folder with the same content is written
instead. Nothing is uploaded. The archive contains:

* the desktop application logs (``.log`` files at the top of
  ``<data directory>/v2/logs``) modified in the last three days;
* the agent logs in ``~/.anet-one/cli/log`` modified in the last three days;
* the application settings (``setting.json``) and the agent configuration
  (``~/.anet-one/cli/config.json``);
* the exit logs of the Computer Use helper (``*.exit.log``);
* ``about.txt`` with the application version and build, the Electron,
  Chromium and Node.js versions, the operating system and the host name.

Credential files are skipped, and secrets in the text files are redacted
before they are copied while Secret redaction is on
(:doc:`../control`). The model I/O record, usage records, conversations and attachments
are never part of the archive.

Data left by earlier versions
-----------------------------

On the first launch of this version the application removes once, on a
best-effort basis, the files that earlier versions left behind:
``telemetry-state.json`` and its lock (the device identifier), crash dumps,
``<userData>/.updaterId``, the model call records kept by default, agent
memory diagnostics, phone and relay logs and the feedback archive directory.
It then writes ``<userData>/retired-local-data-cleanup.json`` and logs one
line. Fields that earlier versions stored for removed features (the onboarding
occupation and upload state, Like and Dislike ratings, the mobile push and
endpoint settings, the full-retention setting of model I/O) are ignored when
read; the onboarding record is rewritten without them.

.. _removed-services:

Removed services
================

Upstream connects to the vendor's servers for sign-in, subscription plans,
usage quotas, configuration, updates, telemetry, feedback, sharing, remote
control, the plugin marketplace and plugin icons. These services are removed,
not merely left unconfigured; the patch named in an entry lists what it
deletes.

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Service
     - What remains
   * - Telemetry: the real-user monitoring SDK and the HTTP event report
       (``0015-no-telemetry-transports.patch``), the event producers, the
       OpenTelemetry exporters of the desktop and the agent, the agent's
       conversation facts, resource and heap sampling, RPC and first-token
       timings, and periodic memory log lines
     - Nothing (see Principles). The agent sends one live notification,
       ``v4/session/activity``, with turn start and end and the main turn's
       generation progress (character counts and the output token count the
       provider reports); the desktop uses it for the running task count and
       for the extension API ``models.onDidGenerate``. A remote server
       advertises no telemetry capability.
   * - Installation identifiers: the persistent device identifier of the
       desktop application, the agent and remote servers, the Help > Copy
       device MID entry, the device ID row of source server settings, and the
       phone page's stream identifier derived from screen and platform
       properties
     - Nothing.
   * - Identifying request data: attribution headers on model requests,
       ``metadata.user_id`` on Anthropic requests, the trace header on web
       fetch requests, request context sent to every MCP server, client
       headers on configuration requests, the update staging identifier, and
       the hooks that let a vendor component rewrite or verify model requests
     - The headers listed in :ref:`model-requests`.
   * - Phone input prediction: suggested next inputs for the remote-control
       composer, generated by sending recent conversation to the model
     - Nothing. A phone that asks receives no suggestions.
   * - Marketing messages, published content bundles and the rewards website
       (``0016-no-marketing-rewards.patch``)
     - Nothing. The sidebar slot that showed marketing banners is removed
       (``0026-no-highspeed-card-services.patch``).
   * - Voice input in the composer, which streamed microphone audio to the
       vendor's speech recognition service (``0017-no-voice-input.patch``)
     - Nothing. Websites in the embedded browser and plugins may still request
       the microphone; the macOS permission text says so.
   * - Vendor-hosted plugins (image search, site publishing) and the vendor's
       sign-in for MCP servers (``0023-no-official-mcp-vendor-plugins.patch``)
     - Built-in plugins run locally. A plugin whose MCP server declares a
       sign-in, or fixed MCP protocol headers, has that server disabled; a
       test checks that no built-in plugin defaults to a vendor-hosted
       service.
   * - Usage quota, quota resets, credit purchases and balance reminders of
       the vendor's plans (``0024-no-vendor-usage-quota.patch``)
     - Usage statistics show the application's local use only. A chat shows a
       quota notice only when the model provider returns a quota error.
   * - High-speed card: accelerated turns through the vendor's gateway
       (``0025-no-highspeed-card-ui.patch``,
       ``0026-no-highspeed-card-services.patch``)
     - Turns use the selected model provider. Stored conversations that contain
       accelerated turns load as ordinary turns; a stored model selection that
       names a removed card provider falls back to the session's selection.
   * - Vendor sign-in: the browser and API-key sign-in to the vendor's
       accounts, the welcome screen that required it, the endpoint switcher of
       test builds, and the ``login`` and ``logout`` commands of the
       command-line agent (``0042-no-vendor-sign-in-cli.patch``,
       ``0043-no-vendor-sign-in.patch``)
     - The application starts without an account and opens the model provider
       settings while no provider is usable. Credentials and sign-in state
       saved by earlier versions are ignored, not deleted; an account provider
       whose key came from the vendor sign-in is not entitled and drops out of
       the model list. The credential store and its recovery dialog stay.
   * - Coding plans: purchase, upgrade, payment (Stripe and PayPal), team and
       enterprise orders, free trial plans and their claim banners, the
       embedded purchase page, and the subscription service behind them
       (``0046-no-coding-plans.patch``)
     - Settings lists API-key providers only. Nothing is migrated; the
       removed screens stored no data of their own.
   * - Account providers: the vendor's Start Plan and individual and team
       Coding Plan providers, their templates and site rules in the built-in
       catalogue, the account runtime in the services, the application and the
       command-line agent, and project access tokens
       (``0047-no-account-providers.patch``)
     - Provider configuration files move to schema version 2 on first read:
       account rules, order entries and a default selection that points at an
       account provider are dropped, a vendor plan key becomes a plain API
       key, and providers created from the removed vendor templates become
       custom providers with the same endpoint and models. Builds older than
       this version cannot read schema version 2. Sessions bound to an
       account provider resume with the model reported as unavailable.
   * - Off-peak plan: tasks that the vendor's gateway ran at discounted
       hours with tickets from the vendor account
       (``0027-no-off-peak-ui.patch``, ``0037-no-off-peak-services.patch``)
     - Automations holds scheduled tasks only, and the agent does not offer
       the tools that created off-peak tasks. The database table and column
       that held them stay, unused; stored tasks and conversations that refer
       to them load as ordinary history.
   * - Onboarding survey: the occupation question and the onboarding record
       kept for upload with the device identifier and the account ID
     - First-run onboarding asks for a starting setup (Everyday or Coding,
       which sets the Advanced features switches) and the preferences only,
       and writes them to the settings. The local onboarding record notes
       only whether onboarding was completed or closed.
   * - Like and Dislike on assistant replies, kept with the conversation for
       the vendor's analytics
     - Nothing.
   * - Feedback upload, support tickets and the vendor's community links
       (``0028-no-vendor-feedback.patch``), and the feedback form entry
     - Help > Report an issue opens the issues page of the repository. Error
       banners link to the issues page.
   * - Diagnostic collection: crash dump capture with crash annotations, the
       agent's heap sampling and memory diagnostic records, the structured
       process exception line of the agent, agent lifecycle diagnostics
       (stderr tails, termination reasons, readiness and uptime), the
       feedback diagnostic archive, window screenshots, the phone log channel,
       the phone's diagnostic and device information report, and the relay
       message log
     - The local logs and Export logs described in
       :ref:`export-logs`. Phones and desktops of earlier versions that still
       send these messages are ignored.
   * - Content restrictions: the security refusal clause and the pronoun rule
       in system prompts, the quotation and refusal rules of web fetch, share
       moderation, and the mandatory disclaimers, labels, watermark rule and
       brand rules of the document and design skills
     - Nothing (see Content policy).
   * - The intranet reachability check, which requested a vendor host to
       decide which defaults to use, and the vendor endpoint origin
     - Nothing.
