===============
Online services
===============

Upstream connects to the vendor's servers for sign-in, subscription plans,
usage quotas, configuration, updates, telemetry, feedback, sharing, remote
control, the plugin marketplace and plugin icons. ANet One sends nothing to the
vendor. Each service is either removed or reads its address from the product
module, where it is empty by default; an empty address turns the feature off.

The product module
==================

``packages/shared/src/anetOneProduct.ts`` holds:

* the product identity and links: name, homepage (the repository), releases,
  documentation, issues, maintainer; ``config/product.json`` is the same data
  for build scripts;
* the service addresses, each settable through an environment variable:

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
     - ``ANET_ONE_RELEASE_FEED_URL``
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
   * - Feedback form
     - ``feedbackFormUrl``
     - ``ANET_ONE_FEEDBACK_FORM_URL``

``isEndpointConfigured`` decides whether an address is set (an absolute
``http``, ``https``, ``ws`` or ``wss`` address); code that may only run with a
configured service calls ``requireConfiguredEndpoint``.

Configuration
=============

Client configuration (rollouts, plugin store order and recommendations, the
vulnerability report link), scenes and the built-in model catalogue are read
from ``<configServiceUrl>/api/v1/client/configs`` and ``.../client/scenes``; a
path in the address is kept. The requests carry no credential and no device
identifier.

With ``ANET_ONE_CONFIG_SERVICE_URL`` empty, nothing is requested: rollouts keep
their default values, the force-update guard does not block, scenes are empty,
and the built-in model catalogue is the copy bundled with the application,
which is never refreshed. The address is read at run time from the
environment, so a packaged application needs the variable at launch; the
setting for the backend address does not change it.

Updates
=======

The desktop application checks for updates only when three conditions hold:
the build is the production identity, updates were enabled at build time
(``ANET_ONE_AUTO_UPDATE=1``), and a release feed was given at build time
(``ANET_ONE_RELEASE_FEED_URL``). Otherwise the updater does not start and the
Help menu has no "Check for Updates" entry. A packaged build reads no other
source: command-line arguments, environment variables and the backend address
cannot change where an installer is downloaded from. An unpackaged development
build may override the feed with ``--anet-one-update-feed-url`` or
``ANET_ONE_UPDATE_FEED_URL``.

The feed is the address of an electron-builder manifest (``latest.yml``,
``latest-mac.yml``, ``latest-linux.yml``). ``{platform}`` (for example
``darwin-aarch64``) and ``{channel}`` (``stable`` or ``preview``) in the
address are replaced, and both are also sent as query parameters, so the
manifests can be served as static files, for example
``https://updates.example.com/{channel}/{platform}/latest.yml``. Files named in
a manifest are resolved relative to it. The request carries no credential and
no device identifier. Installers are still verified as before: the hash in the
manifest, and the code signature on Windows and macOS.

Help > Changelog opens the releases page of the repository.

Sharing
=======

Conversation sharing (publishing a conversation, importing a shared one, and
Settings > Shares) is available only when both ``ANET_ONE_SHARE_SERVICE_ORIGIN``
(the API, requested under ``<origin>/api/v1``) and ``ANET_ONE_SHARE_WEB_URL``
(the root of the public share pages) are set, at build time or in the
environment at launch. Otherwise the share menu and Settings > Shares are
hidden and every share operation is refused without a request.

Requests carry no credential; upstream's sign-in to the vendor's share service
is removed. A share service that requires authorization answers with HTTP 401,
which the application shows as a refusal with a retry action. The public share
page requests previews anonymously from the configured share origin, or from
its own origin when none is set.

The protocol has no moderation step. The upload acknowledgement carries no
review status, publishing sends a single confirm request and does not wait for
a review result, and a refusal with a code the application does not recognise
is shown as a generic failure that can be retried. Any content policy belongs to
whoever operates the share service. The privacy confirmation before publishing
and the structural, path and SVG checks on shared content remain.

Remote control
==============

Remote control from a phone needs a relay (``ANET_ONE_REMOTE_RELAY_WS_URL``,
``ws`` or ``wss``) and the phone page (``ANET_ONE_REMOTE_WEB_URL``, ``http`` or
``https``), set at build time or in the environment at launch. Without both, the
remote control manager does not start or poll, and no part of the interface
offers remote control; the bot integrations (WeChat, Feishu, Lark, Telegram),
which are set up from the remote control dialog, are hidden with it.

Upstream paired a phone through the vendor's account: the phone signed in to
the vendor, and the relay matched both sides by the vendor's user id. That
sign-in is removed and no other pairing method exists yet, so even with both
addresses configured, pairing reports that it is not available and no request
reaches the relay. The phone page shows the same notice. The phone no longer
sends usage reports to the desktop application.

The desktop identifies itself to a relay with a random identifier created when
it registers there and stored with that registration; no installation
identifier is reused. A registration saved by an earlier version without such
an identifier is replaced by a new one on the next connection.

The Android shell (``packages/android``) has the application id
``chat.anet.one.mobile``. Its default remote control address is the Gradle
property ``remoteControlDefaultUrl``, empty by default; only ``https``
addresses on that host are opened.

Plugin marketplace
==================

The official marketplace (``anet-one-plugins-official``) always contains the
plugins bundled with the application. A remote catalogue is added to it only
when ``ANET_ONE_PLUGIN_MARKETPLACE_URL`` (an ``http`` or ``https`` address) is
set; otherwise refreshing the official marketplace makes no request and records
no failure. A marketplace record left by an earlier build that still points at
upstream's catalogue is switched to the configured source, or to the bundled
plugins alone. Marketplaces added by the user, and the Claude Code marketplace
on GitHub, are fetched from their own sources as before.

The marketplace has two segments, Public (the official marketplace) and
Personal (marketplaces added by the user). Upstream's Community segment is
removed: entries that a configured catalogue marks as community-published are
not offered for installation, neither in the marketplace nor among the plugins
recommended in a side pane. Plugins already installed from such entries remain
in the list of installed plugins and keep working. The resource manager groups
plugin processes as built-in plugins and as third-party plugins and MCP
servers.

Plugin icons that are not bundled (for the official plugins and the Claude Code
marketplace) are loaded from ``ANET_ONE_PLUGIN_ASSETS_BASE_URL``; without it the
interface shows a default icon and no icon list is requested. Suggested prompts
on an empty conversation use Lucide icons, and those that needed plugins from
upstream's catalogue (financial data, Feishu and similar services) are removed.

Downloads
=========

Two features download archives, and both use only configured addresses:

* SSH remote servers: the runtime installed on a remote host is downloaded
  from the release roots given at build time (``CDN_DOMAIN`` and
  ``OSS_PATH_PREFIX``) or from ``ANET_ONE_REMOTE_ASSET_RELEASE_ROOTS``, with the
  version appended; ``ANET_ONE_REMOTE_ASSET_CDN_BASE_URL`` overrides both.
  Without any of them nothing is downloaded and only a local release
  directory is used. Upstream chose between two vendor CDNs by language and
  time zone; that choice is removed.
* Preinstalled tools: downloaded from ``ANET_ONE_PREINSTALLED_TOOLS_BASE_URL``
  (or the ordered candidates in ``ANET_ONE_PREINSTALLED_TOOLS_CDN_BASE_URL``).
  Without either, the tools have no download target and are not installed.

Pages generated by the visualize plugin may load resources only from public
library and font CDNs; the vendor host is removed from that list.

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

The vendor's provider templates, plans and account providers are removed
(:ref:`removed-services`).

Model requests
==============

Requests to model providers go to the address configured for the provider; no
address is rewritten. They carry three headers of their own:

* ``User-Agent: ANetOne/<version>``;
* ``X-Title: ANet One`` and ``HTTP-Referer`` with the repository address, by
  which some model aggregators identify the application.

No device identifier, operating system, language, time zone or release
channel is sent. The web fetch tool identifies itself as
``ANet-One-WebFetch/0.1`` with the repository address.

When a provider ends a response without any output and states the reason as a
content filter (``content_filter``, ``content-filter``, ``sensitive``) or a
refusal (``refusal``), the turn ends with an error that names the model, the
finish reason exactly as the provider returned it and the number of input
tokens the provider reported. Such a turn is not retried automatically.

.. _removed-services:

Removed services
================

These upstream services are removed, not merely left unconfigured; the patch
named in each entry lists what it deletes.

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Service
     - What remains
   * - Telemetry transports: the Aliyun ARMS real-user monitoring SDK and the
       HTTP event report (``0015-no-telemetry-transports.patch``)
     - The application records no events. The platform has no event sink, and
       nothing traces user actions or reports interface mode changes,
       suggested prompt clicks, plugin operations, onboarding progress, remote
       control use, launch and typing timings, session opening or sending
       timings, or React errors; errors are still written to the local log.
       Crash dumps are written locally and never uploaded. The desktop
       application has no OpenTelemetry exporter and collects no process
       resource samples, heap samples, RPC timings or
       periodic memory log lines; the resource manager reads process data
       only while its window requests it. A remote server advertises no
       telemetry capability. The command-line agent has no OpenTelemetry
       exporter and reports no MCP or process resource data; no build
       setting, project ``.env`` file or environment variable enables agent
       telemetry.
       ``OTEL_*`` variables pass unchanged to the commands and MCP servers the
       agent starts.
       The agent emits no conversation telemetry facts: no turn, model
       request, stream, tool or plugin-discovery facts, no tool performance
       blocks or shell command fingerprints, no skill metadata on tool
       events, no first-message or input-origin attribution, no model anomaly
       warning events, and no first-token timing logs or clock calibration
       in any layer. The desktop
       keeps no engine or collector for such facts. The agent sends one slim
       live notification, ``v4/session/activity``, with turn start and end and
       the main turn's generation progress (character counts and the output
       token count the provider reports); the host uses it for the running
       task count and for the extension API ``models.onDidGenerate``. The
       local usage ledger records token, cost and timing fields only.
   * - Phone input prediction: suggested next inputs for the remote-control
       composer, generated by sending recent conversation to the model
     - Nothing. The ``v4/conversation/inputPrediction`` method and its host
       switch are removed; a phone that asks receives no suggestions.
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
     - Automations holds scheduled tasks only, and the agent no longer offers
       the tools that created off-peak tasks. The database table and column
       that held them stay, unused; stored tasks and conversations that refer
       to them load as ordinary history.
   * - Installation identifier: the persistent device identifier that the
       desktop application and remote servers created, the Help > Copy device
       MID entry, the device ID row of source server settings, and the phone
       page's stream identifier derived from screen and platform properties
     - Nothing. The application creates no device identifier, and the phone
       page derives none from the hardware.
   * - Onboarding survey: the occupation question and the onboarding record
       kept for upload with the device identifier and the account ID
     - First-run onboarding asks for the interface mode and the preferences
       only, and writes them to the settings. The local onboarding record
       notes only whether onboarding was completed or closed. A record written
       by an earlier version is converted on first read: any answer counts as
       completed, and its occupation, account, device and upload fields are
       dropped from the file. A stored occupation setting is ignored.
   * - Like and Dislike on assistant replies, kept with the conversation for
       the vendor's analytics
     - Nothing. Ratings stored by earlier versions are ignored when a
       conversation loads.
   * - Feedback upload, support tickets and the vendor's community links
       (``0028-no-vendor-feedback.patch``)
     - Help > Export logs still writes the logs to a local archive. Help >
       Report an issue opens the issues page of the repository; a feedback
       form entry appears only when ``ANET_ONE_FEEDBACK_FORM_URL`` is set.
       Error banners link to the issues page.
