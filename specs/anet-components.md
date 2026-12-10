# ANet components carried by ANet One

## Product rules

- The desktop package of ANet One carries the three programs that connect a computer to the
  ANet network: the anet daemon (`anet`), ANet Inbox (`anet-inbox`) and, on macOS, the
  application ANet Local. Installing ANet One therefore makes them available without a separate
  download. Nothing is downloaded, neither by the build nor by the application.
- On first launch, and after an update of ANet One that carries newer versions, the Host
  installs each carried component that is absent or older than the carried copy. The run
  starts in the background a few seconds after the Host is ready; the window is never delayed.
  A notice shows the progress and links to the Components section of the ANet page.
- In the Components section the owner sees, per component, the installed version, the carried
  version, the state and the location, and can install, update, repair or uninstall it. A switch
  "Install and update ANet components automatically" (on by default) turns the automatic run off.
- A component uninstalled through ANet One is not installed again automatically. Installing it
  again through the section lifts that hold.
- An installed version that is equal to or newer than the carried one is never replaced by the
  automatic run. Install leaves an equal version alone; Repair replaces an equal version whose
  files differ from the carried copy. No action ever replaces a newer version.
- Every location belongs to the current user. No step asks for administrator rights; a target
  folder that is not writable is reported and the action stops before anything is changed.
- ANet One does not create the node identity, does not start or stop the anet daemon and does not
  write `~/.anet/config.json`. It does not talk to the daemon; it only runs `anet --version`.
- A build made without components (`ANET_ONE_COMPONENTS_DIR` unset) reports that they are not
  included in this build. Components installed earlier are still listed and can be uninstalled.
- Supported: macOS (all three) and Linux (`anet` and `anet-inbox`). Windows reports
  `unsupported`.

## Ownership and boundaries

| State                                                 | Owner                                                     | ANet One keeps                                                        |
| ----------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| Carried files, versions, digests                      | `manifest.json` inside the package                        | Nothing; read on every status call.                                   |
| Installed programs and their versions                 | The file system                                           | Nothing; every status call probes again.                              |
| Inbox registration (login service, capability claim)  | The `install --service` and `uninstall` commands of Inbox | Nothing.                                                              |
| ANet Local start at login, its data and settings      | ANet Local (its own settings)                             | Nothing.                                                              |
| Automatic switch, components uninstalled by the owner | `<app config dir>/anet-components.json`                   | These two values only (`version`, `automatic`, `uninstalledByOwner`). |
| Progress of the current run                           | Host memory                                               | Until the Host exits.                                                 |

- The Host service `anet-components` (`packages/services/src/anet-components`) is registered by
  `createLocalServices` only in the `desktop-local` authority mode. Remote Hosts, the web server
  and the phone relay do not offer it, and the channel is not in the mobile allowlist.
- The renderer creates the proxy only when the base attachment declares the capability
  (`anetComponentsService: true`). The interface lives in `packages/ui/src/anet-components`.
- The main process passes the carried directory to the Host as `ANET_ONE_COMPONENTS_BUNDLE_DIR`.
  A packaged build always sets `<resources>/anet-components` and overrides an inherited value,
  so that a local environment variable cannot make a release install programs from elsewhere.
  A development run uses the developer's own value or none.
- `<app config dir>` is the ANet One configuration folder, `~/.anet-one/v2` by default.
- Operations that change components run one at a time per Host and are serialised across the
  windows' Hosts by the lock file `<app config dir>/anet-components.lock` (created exclusively,
  considered stale after ten minutes). A second request while one runs is answered `busy`.

## Bundle layout and manifest

The carried directory is `Contents/Resources/anet-components/` on macOS and
`resources/anet-components/` on Linux:

```
anet-components/
  manifest.json
  anet
  anet-inbox
  ANet Local.app/        (macOS only)
```

`manifest.json` (schema 1, at most 64 KiB):

```json
{
  "schema": 1,
  "platform": "darwin",
  "arch": "arm64",
  "components": [
    {
      "id": "anet",
      "kind": "binary",
      "version": "0.3.9",
      "platform": "darwin",
      "arch": "arm64",
      "path": "anet",
      "sha256": "<64 hex>"
    },
    {
      "id": "anet-local",
      "kind": "app",
      "version": "0.5.0",
      "platform": "darwin",
      "arch": "arm64",
      "path": "ANet Local.app",
      "sha256": "<64 hex>"
    },
    {
      "id": "anet-inbox",
      "kind": "binary",
      "version": "0.1.0",
      "platform": "darwin",
      "arch": "arm64",
      "path": "anet-inbox",
      "sha256": "<64 hex>"
    }
  ]
}
```

- `id` is one of `anet`, `anet-inbox`, `anet-local`, each at most once; `kind` is fixed per id
  (`binary` for the two executables, `app` for ANet Local). `path` is a single name inside the
  directory: no separator, no `..`, no control character. `version` is a semantic version.
- A manifest without components is valid and means "not included in this build". The Host
  ignores entries for another platform or architecture, and ANet Local outside macOS.
- `sha256` of a binary is the SHA-256 of its bytes. `sha256` of an application bundle is the
  SHA-256 of a listing of the bundle: the header line `anet-components-tree/1`, then one line per
  entry, sorted by the UTF-8 bytes of its relative path, `d<TAB>path` for a folder,
  `f<TAB>path<TAB>x|-<TAB>sha256` for a file (with its executable bit), `l<TAB>path<TAB>target`
  for a symbolic link. The build script and the Host compute it with the same rules.

## Packaging and signing

1. `scripts/components-bundle.mjs stage` (run by `prepare:anet-components` before every desktop
   build for macOS and Linux) reads `$ANET_ONE_COMPONENTS_DIR/<os>-<arch>/` with `anet`,
   `anet-inbox` and, for macOS, `ANet Local.app`, plus the optional
   `$ANET_ONE_COMPONENTS_DIR/versions.json` (`{"anet": "0.3.9", "anet-inbox": "0.1.0"}`). It
   checks that each binary is an executable for the target (Mach-O CPU type or ELF machine),
   takes binary versions from `--version` / `version` when the build computer can run them and
   otherwise from `versions.json` (both must agree when both exist), takes the ANet Local version
   from `CFBundleShortVersionString`, copies everything to
   `packages/desktop/bundled-components/<os>-<arch>/anet-components/` and writes the manifest.
   Without the variable it writes an empty manifest. Missing files, a wrong format or an unknown
   version fail the build.
2. electron-builder copies that directory to `anet-components` through `extraResources`. On
   macOS the directory is in `mac.signIgnore`: electron-builder does not re-sign it, so the
   bytes recorded in the manifest stay unchanged. `afterPack` verifies the packaged copy against
   its manifest and fails when components were staged but are missing from the package.
3. macOS: `scripts/mac-signing-plan.mjs` treats the directory as its own pre-sign root and
   `scripts/mac-presign.sh` signs it before electron-builder runs, with the identity, hardened
   runtime and timestamp of the ANet One build:
   - each binary with the identifier `cn.org.agentnetwork.<name>`;
   - ANet Local inside-out: every Mach-O file and nested bundle, deepest first, then the
     application, each keeping its own entitlements (`--preserve-metadata=entitlements`);
   - then `components-bundle.mjs refresh` records the digests of the signed files in the
     manifest, and the signatures are checked with `codesign --verify --strict` (`--deep` for
     the application).
4. `scripts/mac-build.sh` checks the copy inside the built application with
   `components-bundle.mjs verify --codesign` (manifest digests, platform, architecture and
   `codesign --verify --strict`) before notarisation.

## Installation

Common rules for every action:

- The carried file is verified against the manifest digest before it is copied. The copy is
  written to a staging name next to the target (`.<name>.anet-one-new-<random>`), verified again,
  then renamed over the target; the target is verified once more after the rename. Stale staging
  entries from an interrupted run are removed first.
- A failed step leaves the previous state: the previous program is put back and the staging copy
  removed. The result lists every step with `done`, `skipped` or `failed`, a code and a detail.
- Running steps again gives the same state (idempotent). Commands run with a short environment
  (`HOME`, `PATH` with `~/.local/bin` first, locale, `TMPDIR`, `ANET_INBOX_DIR`, `ANET_DATA_DIR`)
  and time limits: 5 s for a version query, 120 s for an Inbox command.

### anet

- Target `~/.local/bin/anet`, mode 755; the folder is created when absent.
- The installed version is read with `anet --version` (first semantic version in the output).
- An upgrade keeps the previous file as `~/.local/bin/anet.anet-one-prev`. A running daemon keeps
  running the previous program until it is restarted by its owner (ANet Local or the owner).

### ANet Inbox

- Target `~/.local/bin/anet-inbox`, mode 755; previous file kept as `anet-inbox.anet-one-prev`.
- The installed version is read with `anet-inbox version`.
- After the copy the Host runs `anet-inbox install --service --yes`, adding
  `--anet ~/.local/bin/anet` when that file exists. Inbox's own installer then claims its
  capabilities and registers its login service. When ANet Local has just been installed, the
  Host first waits up to 15 s for ANet Local's data folder or socket to appear.
- When that command fails on a first installation, the Host runs `anet-inbox uninstall --yes`
  and removes the program; on an upgrade it puts the previous program back.
- The automatic run installs Inbox only when it can register: on macOS when ANet Local is present
  or part of the same run, otherwise when an `anet` process is running. Otherwise Inbox stays in
  the section for the owner to install.

### ANet Local (macOS)

- Target `/Applications/ANet Local.app`. `/Applications` is not created; when it is not
  writable for the user the action stops at `prepare-target`.
- The installed version is `CFBundleShortVersionString` of its `Info.plist` (binary plists are
  converted with `/usr/bin/plutil -convert xml1 -o -`).
- A running older copy is asked to quit through its normal quit path: `POST /api/app/quit` on
  its local socket `~/.anet-local/run/api.sock` when present, otherwise the Apple event
  `tell application id "<bundle id>" to quit`. The Host waits up to 20 s; if it still runs, the
  action stops at `quit-app` and nothing is replaced. No signal is ever sent.
- The previous copy is moved to `~/Library/Application Support/ANet One/component-backups/ANet
Local.app` (one backup is kept).
- After the replacement the new copy is started with `/usr/bin/open` on a first installation and
  when the previous copy was running before.
- Start at login is requested only on a first installation and only through ANet Local's own
  setting: `POST /api/settings {"launchAtLogin": true}`. Without its local interface the step is
  skipped. An upgrade keeps the owner's choice.

### Uninstall

- anet: the program is moved to `anet.anet-one-prev`; the node data in `~/.anet` is kept and a
  running daemon is not stopped.
- ANet Inbox: `anet-inbox uninstall --yes [--anet ~/.local/bin/anet]` first (it withdraws its
  claim and its login service), then the program is moved to `anet-inbox.anet-one-prev`; its data
  in `~/.anet-inbox` is kept.
- ANet Local: start at login is turned off through its own setting when its interface answers,
  the application is asked to quit as above, then it is moved to the backup folder. Its data and
  settings are kept; the section says so before and after.
- Uninstall needs no carried copy and works in builds without components. The component is added
  to `uninstalledByOwner`.

## First launch

```mermaid
sequenceDiagram
  participant Main as Main process
  participant Host as Host (anet-components)
  participant Disk as Home and /Applications
  participant UI as Window (notice)
  Main->>Host: start with ANET_ONE_COMPONENTS_BUNDLE_DIR
  Host->>Host: schedule automatic run in 5 s (pending)
  UI->>Host: getActivity (every 1.5 s while pending or running)
  Host->>Disk: read manifest, choices, installed versions
  Host->>Disk: install absent or older components, one by one
  Host-->>UI: activity: items with pending, running, done, failed
  UI->>UI: notice with progress, then the result with a link to Components
```

- The run is skipped when the switch is off, when nothing is carried, when another operation is
  in progress, or when every carried component is installed at an equal or newer version or was
  uninstalled by the owner. In those cases no notice appears.
- Each window has its own Host; the lock file makes the first one do the work, the others find
  nothing to do or report `busy`.
- A run that finished less than a minute before a window opens is still announced once.

## Components section

`ANetComponentsSection` renders the list (name, state in words with a shape, version, location,
whether it is running, a short description) with Install or Update, Repair and Uninstall, and
the automatic switch. Uninstall asks for confirmation and states where the program goes and
which data stays. After each action the section shows the result and, on request, the steps.
`ANetComponentsNotice` shows the first-launch notice and opens the section through
`onOpenComponents`. Both take the service from `useANetComponentsService()`.

Mounting (`packages/ui/src/app-shell/WorkspaceShellLayout.tsx`):

- The section is the fourth tab of the ANet page, "Components", after Models, added through the
  `sections` extension point of `anet-link` (`specs/anet-local-core-link.md`). It is added only
  when the window's base attachment offers the components service (the desktop's local Host)
  and never in mobile remote control; elsewhere the tab is absent, not empty.
- The notice is mounted once per window, beside the workspace shell, when the window offers
  both the components service and the ANet page (the ANet Inbox service). Its action calls
  `requestANetPageOpen("components")`, which selects the Components tab and opens the ANet page.
  The selected tab is kept for the window session.

## Acceptance

1. Installer tests against a temporary home directory, fake `anet` and `anet-inbox` scripts that
   print a version and record their arguments, a fake application bundle with `Info.plist`, a fake
   process list and a fake ANet Local interface on a Unix socket: fresh installation, equal
   version, newer version present, older version with backup, checksum mismatch, unwritable
   target, uninstall followed by no automatic reinstallation, build without components, Inbox
   rollback, ANet Local replacement with quit and backup, ANet Local that does not quit,
   concurrent requests, invalid requests.
2. Packaging tests: staging with and without `ANET_ONE_COMPONENTS_DIR`, format and version
   checks, refresh and verify, the same tree digest in the build script and the Host, the
   pre-sign root derived from the electron-builder configuration and the inside-out order.
3. Interface tests: row states and actions, result summaries, notice polling and announcement,
   the strings in all ten languages with the same placeholders.
4. `pnpm typecheck`, `pnpm architecture:check`, the tests above, `oxfmt --check` on changed
   files; `node scripts/anet-checks.mjs` does not exceed its baseline.
5. Not covered by automation, and checked only with a signed macOS build on a test account:
   signatures and notarisation of the carried programs, installation into `/Applications`, the
   quit, start and start-at-login steps of ANet Local, Gatekeeper on first start of the installed
   copies, and Inbox registration with a real node.
