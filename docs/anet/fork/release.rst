==============
macOS releases
==============

ANet One is published for macOS on Apple silicon (arm64); there is no
Intel build. The Windows build is described in :doc:`windows-release`. Upstream signed and notarised its builds in its own CI, which is
not part of the source tree. The fork signs, notarises and staples on a build
Mac with the scripts ``scripts/mac-*.sh`` (patch
``0040-macos-signing.patch``). The full procedure, the variables and the
messages the scripts print are described in
``packages/desktop/docs/macos-signing.md``.

Signing material
================

All material stays on the build Mac under ``~/.config/anet-one/signing``
(directory mode 700, files mode 600) and never enters the repository:

* ``developer-id.p12`` (or ``developer-id-application.p12``): the Developer ID
  Application identity, with its export password in ``p12-password``;
* ``keychain-password``: a random password for the dedicated build keychain
  ``~/Library/Keychains/anet-one-build.keychain-db``;
* ``AuthKey_<Key ID>.p8`` and ``notary.env`` (``NOTARY_KEY_ID``,
  ``NOTARY_ISSUER_ID``, ``APPLE_TEAM_ID``): the App Store Connect API key used
  for notarisation. A notarytool keychain profile is accepted instead
  (``ANET_ONE_NOTARY_AUTH=profile``).

The build keychain is unlocked by the scripts, so signing and notarisation
also work over ssh, where the login keychain is locked.

Before tagging
==============

The task states fixture is shared with ANet Hi (:doc:`../task-states`). Before
the version tag is set, the SHA-256 checksum of
``packages/ui/test/fixtures/task-states.json`` is compared with that of
``Packages/HiKit/Tests/HiCoreTests/Fixtures/task-states.json`` in the ANet Hi
release that ships with it, for example with ``shasum -a 256`` on both files.
Different checksums stop the release until both repositories carry the same
file.

Steps
=====

1. ``scripts/mac-signing-keychain.sh setup`` creates or unlocks the build
   keychain, imports the identity and the Developer ID G2 intermediate, and
   sets the key partition list. ``status --check-notary`` checks the
   notarisation credentials.
2. ``ANET_ONE_ENV=production ANET_ONE_AUTO_UPDATE=1
   ANET_ONE_RELEASE_FEED_URL=https://github.com/ANetResearch/ANet-One/releases/latest/download/latest-mac.yml
   scripts/mac-build.sh --notarize`` builds the
   desktop application,
   pre-signs the executables and libraries that electron-builder does not sign
   (derived from the electron-builder configuration by
   ``scripts/mac-signing-plan.mjs``), signs the application with hardened
   runtime, submits the disk image to Apple, staples the ticket to the disk
   image and the application, verifies the result with ``stapler``,
   ``spctl`` and ``codesign``, and refreshes the size and checksum in
   ``latest-mac.yml``.
3. ``scripts/mac-sign-cli.sh --notarize`` signs and notarises the command-line
   executable.

Without ``ANET_ONE_ENV=production`` the build carries the preview identity
(``chat.anet.one.preview``, product name "ANet One Preview") and its files end
in ``_TEST``; release builds always set it.

The release assets are the disk image, the ZIP archive and ``latest-mac.yml``
from ``packages/desktop/dist``. They are uploaded from the build Mac to the
GitHub release of the version tag.

``scripts/mac-build.sh --ad-hoc`` produces an unsigned (ad-hoc) build that runs
only on the Mac that built it and needs no Apple credentials. Every script
accepts ``--dry-run``, which prints the commands without reading any password
file.

ANet components
===============

From 4.4.0 the desktop package carries the anet daemon and ANet Inbox, which
ANet One installs for the owner on first launch, and from 4.5.0, on macOS, the
local core, which runs in place inside the application as a launchd agent and
is never installed elsewhere (see ``specs/anet-components.md``). The build downloads nothing: the release
manager prepares the inputs on the build Mac and points
``ANET_ONE_COMPONENTS_DIR`` at them. Without the variable the build carries no
components and the application reports that they are not included.

Input layout (one directory per target):

.. code-block:: text

   $ANET_ONE_COMPONENTS_DIR/
     versions.json              {"anet": "0.3.9", "anet-inbox": "0.3.2"} (optional)
     darwin-arm64/
       anet
       anet-inbox
       ANet Local.app/

Preparing the inputs:

1. **anet**: the official release binary for darwin-arm64, from the npm package
   ``@agentnetwork/anet-darwin-arm64`` of the release version (the tarball
   ``anet-darwin-arm64-<version>.tgz`` from the registry mirror). Check the
   tarball against the ``dist.integrity`` value (SHA-512) of the registry
   metadata, as recorded in ``~/anet-node/pkg/meta.txt`` on the build Mac. The
   package contains ``dl/anet-darwin-arm64.gz`` and ``dl/release.json``: check
   the compressed file against ``assets.anet-darwin-arm64.gz_sha256``,
   decompress it and check the result against
   ``assets.anet-darwin-arm64.sha256``, then save it as ``darwin-arm64/anet``
   with mode 755. ``release.json`` and its signature ``release.json.sig`` are
   kept with the inputs; the signature is not checked by these scripts.
2. **anet-inbox**: built from the ANet Inbox repository at the release tag:
   ``CGO_ENABLED=0 GOOS=darwin GOARCH=arm64 go build -trimpath
   -ldflags "-X main.version=<version>" -o anet-inbox ./cmd/anet-inbox``.
   Without ``-ldflags`` the binary reports ``0.1.0-dev``.
3. **Local core** (``ANet Local.app``, version 0.3.0 or later, display name
   "ANet One Core"): built on the build Mac from ``apps/anet-local`` of the
   ANet Card repository with ``scripts/build_app.sh`` and signed with the same
   Developer ID team as ANet One, with its entitlements. The release copy is
   staged on the build Mac at
   ``~/anet-one-build/components/darwin-arm64/ANet Local.app``; copy it with
   ``ditto``. Check it before the build:
   ``codesign --verify --strict --deep "ANet Local.app"``,
   ``codesign -dvv "ANet Local.app"`` (the ``TeamIdentifier`` must be ANet
   One's) and ``"ANet Local.app/Contents/MacOS/ANetLocal" --version``. After a
   migration ANet One accepts only a running core whose signature is ``team``;
   an ad-hoc core is accepted only in a development run, so an ad-hoc release
   build would put the standalone application back.
4. Write ``versions.json`` when the binaries cannot report their version on the
   build computer; when they can, both values must agree.

The build then runs as described under *Steps*:

* ``pnpm --filter @anet-one/desktop run build`` (part of ``mac-build.sh``)
  stages the inputs with ``scripts/components-bundle.mjs stage`` into
  ``packages/desktop/bundled-components/darwin-arm64/anet-components`` and
  writes ``manifest.json`` (id, kind, version, platform, architecture, path,
  SHA-256). ``node scripts/components-bundle.mjs stage --os darwin --arch arm64``
  runs the step alone.
* ``scripts/mac-presign.sh`` signs the two binaries with the Developer ID
  identity, hardened runtime and a secure timestamp (identifier
  ``cn.org.agentnetwork.<name>``), signs the local core inside-out (nested code
  first, then the bundle, keeping its entitlements), checks the signatures and
  refreshes the manifest so that it records the signed files.
* electron-builder copies the directory to
  ``Contents/Resources/anet-components`` without re-signing it, and its
  ``afterPack`` step verifies the copy against the manifest.
* ``scripts/mac-build.sh`` verifies the copy inside the built application with
  ``scripts/components-bundle.mjs verify --codesign`` before notarisation; the
  notarisation covers the carried programs with the application.

``node scripts/components-bundle.mjs verify --dir <directory> --codesign``
repeats the check on any staged or packaged directory.

Release check of the local core (on a test account of the build Mac, with the
notarised build installed in ``/Applications``):

* After the first start, ``launchctl print gui/$(id -u)/chat.anet.one.core``
  shows the program
  ``/Applications/ANet One.app/Contents/Resources/anet-components/ANet Local.app/Contents/MacOS/ANetLocal``
  with the argument ``--background``, and
  ``~/Library/LaunchAgents/chat.anet.one.core.plist`` exists.
* No copy of the core is in ``/Applications``; when the account had the
  standalone application, it is in
  ``~/Library/Application Support/ANet One/component-backups`` and the
  Components section lists the steps of the migration.
* Components shows the local core as running with its version, and Stop,
  Start and Restart work. With the keep-running switch off, quitting ANet One
  stops the core; with it on, the core keeps answering and starts at the next
  login.

Entitlements
============

The application runs with hardened runtime. ``build/entitlements.mac.plist``
and its inherited counterpart allow JIT and unsigned executable memory (V8),
disable library validation and allow DYLD environment variables (native
modules and bundled runtimes), and grant the microphone, the camera and Apple
Events. The camera and Apple Events entitlements and the camera usage
description were added by the fork: the plugin sandbox requests the camera,
and the application sends Apple Events for local automation.
