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
     - Code that records events still calls the same functions, which now end
       locally and send nothing. Crash dumps are written locally and never
       uploaded. Process resource samples go to a debug log in development
       builds only. The command-line application's OpenTelemetry export stays
       available for users who configure their own collector.
   * - Marketing messages, published content bundles and the rewards website
       (``0016-no-marketing-rewards.patch``)
     - Nothing. The sidebar slot that showed marketing banners shows the
       application's own notices.
   * - Voice input in the composer, which streamed microphone audio to the
       vendor's speech recognition service (``0017-no-voice-input.patch``)
     - Nothing. Websites in the embedded browser and plugins may still request
       the microphone; the macOS permission text says so.
