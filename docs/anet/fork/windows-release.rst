================
Windows releases
================

From 4.9.1, ANet One is published for Windows on x64 as an NSIS installer,
``ANet-One-<version>-win-x64.exe``. The installer is built on the Linux build
host; no Windows computer, Visual Studio or wine is needed. It is not signed:
no code-signing certificate is available, so Microsoft Defender SmartScreen
asks the user to confirm the first start of the installer, and updates are not
installed automatically (the update check verifies the Authenticode signature
of a downloaded installer and refuses an unsigned one). The build is therefore
made without ``ANET_ONE_AUTO_UPDATE``.

Cross toolchain
===============

The Windows helper programs that the upstream build compiles with MSVC are
compiled with a MinGW-compatible compiler instead:

* the runtime host, the installer process helper and the update signature
  helper (``scripts/build-windows-runtime-host.mjs``) through CMake with
  ``-DCMAKE_SYSTEM_NAME=Windows`` and ``ANET_ONE_WINDOWS_CXX`` (default
  ``x86_64-w64-mingw32-g++``), statically linked;
* the preinstalled entry shim
  (``packages/desktop/scripts/build-windows-preinstalled-entry-shim.mjs``),
  which on a non-Windows host compiles ``shim.c`` directly with
  ``ANET_ONE_WINDOWS_CC`` (default ``x86_64-w64-mingw32-gcc``) when
  ``ANET_ONE_TARGET_OS`` names Windows, statically linked, with warnings as
  errors.

On the build host both names are small wrapper scripts around Zig
(``zig cc -target x86_64-windows-gnu`` and ``zig c++``), installed with CMake
from PyPI into a directory of the build account. The native search tools come
from the archives in the repository
(``NATIVE_SEARCH_TOOLS_ARTIFACT_SOURCE=repository``); their extraction needs
an ``unzip`` command.

electron-builder writes the icon and version information of ``ANet One.exe``
with its JavaScript resource editor, and ``signExecutable`` is off while
``ANET_ONE_ENABLE_WINDOWS_SIGN`` is not set. The NSIS uninstaller is normally
produced by running a stage of the installer, through wine on Linux; on a
Linux host the configuration lets electron-builder take it out of the compiled
installer with its own reader instead, as it does on macOS
(``packages/desktop/scripts/nsis-uninstaller-without-wine.mjs``).

ANet components
===============

The Windows package carries ``anet.exe`` only, in
``resources/anet-components``; ANet Inbox and the local core do not run on
Windows (see ``specs/anet-components.md``, "Windows"). The input is the
release binary of anet for windows-amd64:

1. Download ``release.json``, ``release.json.sig`` and
   ``anet-windows-amd64.gz`` from ``https://agentnetwork.org.cn/dl/`` or the
   GitHub release of anet.
2. Verify the manifest with the release key published in anet's
   ``SECURITY.md``:
   ``ssh-keygen -Y verify -f allowed_signers -I anet-release@agentnetwork.org.cn -n anet-release@agentnetwork.org.cn -s release.json.sig < release.json``.
3. Check the compressed file against ``assets.anet-windows-amd64.gz_sha256``,
   decompress it, check the result against
   ``assets.anet-windows-amd64.sha256`` and save it as
   ``$ANET_ONE_COMPONENTS_DIR/win32-x64/anet.exe``.
4. List the version in ``$ANET_ONE_COMPONENTS_DIR/versions.json``
   (``{"anet": "0.4.0"}``): the build host cannot run the program.

Build
=====

.. code-block:: console

   $ export ANET_ONE_TARGET_OS=win ANET_ONE_TARGET_ARCH=x64 ANET_ONE_ENV=production
   $ export ANET_ONE_COMPONENTS_DIR=<inputs> NATIVE_SEARCH_TOOLS_ARTIFACT_SOURCE=repository
   $ export PATH=<wrapper directory>:$PATH
   $ pnpm --filter @anet-one/desktop run build
   $ pnpm bundle:desktop --os win --arch x64 --skip-prepare --skip-build

The installer and ``latest.yml`` are written to ``packages/desktop/dist``;
``dist/win-unpacked`` holds the unpacked application.

Checks before publishing
========================

Without a Windows computer, the release is checked on the build host:

* the installer is a PE executable for x64 with the NSIS data, and the
  unpacked ``ANet One.exe`` carries the product name, the version and the
  icon in its version resource;
* the unpacked ``resources`` hold ``app.asar``, the agent runtime, the
  runtime host and the entry shim (PE files for x64), the native search tools
  and ``anet-components`` with ``anet.exe``, whose SHA-256 matches its
  manifest and the anet release manifest;
* the SHA-256 checksum of the installer is published with the release.

Only a real Windows run confirms the installation for one user and for all
users, the SmartScreen prompt, the first start, the installation of
``anet.exe`` into ``%LOCALAPPDATA%\Programs\anet``, its replacement while
the node runs, the shortcuts and the uninstallation.
