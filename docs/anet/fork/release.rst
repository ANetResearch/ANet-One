==============
macOS releases
==============

ANet One is published for macOS on Apple silicon (arm64) only; there is no
Intel build. Upstream signed and notarised its builds in its own CI, which is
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

Steps
=====

1. ``scripts/mac-signing-keychain.sh setup`` creates or unlocks the build
   keychain, imports the identity and the Developer ID G2 intermediate, and
   sets the key partition list. ``status --check-notary`` checks the
   notarisation credentials.
2. ``ANET_ONE_ENV=production scripts/mac-build.sh --notarize`` builds the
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

Entitlements
============

The application runs with hardened runtime. ``build/entitlements.mac.plist``
and its inherited counterpart allow JIT and unsigned executable memory (V8),
disable library validation and allow DYLD environment variables (native
modules and bundled runtimes), and grant the microphone, the camera and Apple
Events. The camera and Apple Events entitlements and the camera usage
description were added by the fork: the plugin sandbox requests the camera,
and the application sends Apple Events for local automation.
