# ANet components carried by ANet One

## Product rules

- The desktop package of ANet One carries what connects a computer to the ANet network: the anet
  daemon (`anet`) and ANet Inbox (`anet-inbox`), which are installed for the user, and, on macOS,
  the local core, which is not installed anywhere. Nothing is downloaded, neither by the build nor
  by the application.
- The local core is an internal background part of ANet One, not a second application. Its
  bundle stays inside ANet One at `Contents/Resources/anet-components/ANet Local.app` and is never
  copied to `/Applications`. launchd runs it as a per-user LaunchAgent (`chat.anet.one.core`);
  ANet One writes that agent, loads and unloads it, and asks the core to quit through its local
  interface. ANet One never sends a signal to the core. The interface calls it "the local core"
  and its functions "the local services" (本机核心, 本机服务); it never presents ANet Local as a
  separate application. See "Local core (macOS)".
- On first launch, and after an update of ANet One that carries newer versions, the Host
  installs each carried component that is absent or older than the carried copy, and sets up the
  local core (first setup, migration from the standalone application, or a newer core). The run
  starts in the background a few seconds after the Host is ready; the window is never delayed.
  A notice shows the progress and links to the Components section of the ANet page.
- In the Components section the owner sees the local core (state, version, Start, Stop,
  Restart, the keep-running switch, permissions, and Restore while a migration backup is kept)
  and, per installable component, the installed version, the carried version, the state and the
  location, with install, update, repair and uninstall. A switch "Install and update ANet
  components automatically" (on by default) turns the automatic installation off; it does not
  affect the local core, which ANet One checks at every start.
- A component uninstalled through ANet One is not installed again automatically. Installing it
  again through the section lifts that hold.
- ANet Inbox's connections to Claude Code (its hooks and its MCP server) change Claude Code's
  settings. They are never installed automatically: the section's Agent connections card plans
  each change with ANet Inbox, shows exactly that change and applies it only after one
  confirmation (see "Agent connections").
- An installed version that is equal to or newer than the carried one is never replaced by the
  automatic run. Install leaves an equal version alone; Repair replaces an equal version whose
  files differ from the carried copy. No action ever replaces a newer version.
- Every location belongs to the current user. No step asks for administrator rights; a target
  folder that is not writable is reported and the action stops before anything is changed.
- ANet One does not create the node identity, does not start or stop the anet daemon and does not
  write `~/.anet/config.json`. It does not talk to the daemon; it only runs `anet --version`.
- A build made without components (`ANET_ONE_COMPONENTS_DIR` unset) reports that they are not
  included in this build. Components installed earlier are still listed and can be uninstalled.
- Supported: macOS (`anet`, `anet-inbox` and the local core), Linux (`anet` and `anet-inbox`)
  and Windows (`anet` only). Linux and Windows have no local core; its status is `unsupported`
  and the Components section shows no local core card. ANet Inbox does not run on Windows: anet
  refuses a service backend on the same Windows computer (neither a Unix socket nor a loopback
  port can be checked there), and ANet Inbox's local interface is a Unix socket, which Node.js
  cannot open on Windows. Its row there reads "Not available on this system" and the Agent
  connections card is absent. See "Windows".

## Ownership and boundaries

| State                                                            | Owner                                                                | ANet One keeps                                                                   |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Carried files, versions, digests                                 | `manifest.json` inside the package                                   | Nothing; read on every status call.                                              |
| Installed programs and their versions                            | The file system                                                      | Nothing; every status call probes again.                                         |
| Inbox registration (login service, capability claim)             | The `install --service` and `uninstall` commands of Inbox            | Nothing.                                                                         |
| Local core data, settings, devices, keys                         | The local core (`~/Library/Application Support/ANetLocal`, keychain) | Nothing.                                                                         |
| Local core LaunchAgent                                           | ANet One (`~/Library/LaunchAgents/chat.anet.one.core.plist`)         | The file; launchd keeps the loaded job.                                          |
| Migration backup and record                                      | ANet One (`component-backups/`)                                      | `ANet Local.app`, `secrets.json`, `migration.json` (see below).                  |
| Automatic switch, uninstalled components, keep-running, restored | `<app config dir>/anet-components.json`                              | `version`, `automatic`, `uninstalledByOwner`, `coreKeepRunning`, `coreRestored`. |
| Progress of the current run, last core run and failure           | Host memory                                                          | Until the Host exits.                                                            |
| Claude Code hooks and MCP registration                           | Claude Code's settings files, changed only by ANet Inbox's commands  | Nothing; every read runs `anet-inbox hooks status claude --json`.                |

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
`resources/anet-components/` on Linux and Windows:

```
anet-components/
  manifest.json
  anet                   (anet.exe on Windows)
  anet-inbox             (not on Windows)
  ANet Local.app/        (macOS only: the local core, run in place, display name "ANet One Core")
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
      "version": "0.3.0",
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
  (`binary` for the two executables, `app` for the local core). `path` is a single name inside the
  directory: no separator, no `..`, no control character. `version` is a semantic version.
- A manifest without components is valid and means "not included in this build". The Host
  ignores entries for another platform or architecture, and the local core outside macOS. A
  local core older than 0.3.0 (the first version with background mode, single instance and
  `POST /api/app/quit`) is reported as `core-too-old` and not started.
- `sha256` of a binary is the SHA-256 of its bytes. `sha256` of an application bundle is the
  SHA-256 of a listing of the bundle: the header line `anet-components-tree/1`, then one line per
  entry, sorted by the UTF-8 bytes of its relative path, `d<TAB>path` for a folder,
  `f<TAB>path<TAB>x|-<TAB>sha256` for a file (with its executable bit), `l<TAB>path<TAB>target`
  for a symbolic link. The build script and the Host compute it with the same rules.

## Packaging and signing

1. `scripts/components-bundle.mjs stage` (run by `prepare:anet-components` before every desktop
   build) reads `$ANET_ONE_COMPONENTS_DIR/<os>-<arch>/` with `anet`,
   `anet-inbox` and, for macOS, `ANet Local.app` (for Windows only `win32-x64/anet.exe`), plus the optional
   `$ANET_ONE_COMPONENTS_DIR/versions.json` (`{"anet": "0.3.9", "anet-inbox": "0.1.0"}`). It
   checks that each binary is an executable for the target (Mach-O CPU type, ELF machine or PE
   machine type),
   takes binary versions from `--version` / `version` when the build computer can run them and
   otherwise from `versions.json` (both must agree when both exist), takes the local core version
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
   - the local core inside-out: every Mach-O file and nested bundle, deepest first, then the
     bundle, each keeping its own entitlements (`--preserve-metadata=entitlements`). The core
     must be signed by the same Developer ID team as ANet One: after a migration the Host
     accepts only a running core whose `signature` is `team` (`adhoc` only in development runs);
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

- Target `~/.local/bin/anet`, mode 755; the folder is created when absent. On Windows
  `%LOCALAPPDATA%\Programs\anet\anet.exe`, the per-user folder that anet's own installer
  prefers.
- The installed version is read with `anet --version` (first semantic version in the output).
- An upgrade keeps the previous file as `~/.local/bin/anet.anet-one-prev`. A running daemon keeps
  running the previous program until it is restarted by its owner (the local core or the owner).
- anet 0.4.0 converts the store of each identity at its first start (`user_version` 5); anet 0.3
  refuses the converted directory (`datadir_too_new`). The conversion needs free space of twice
  the store's size, which anet checks itself. Before an installed version older than 0.4.0 is
  replaced by 0.4.0 or later, the step `check-space` compares the free space on the anet home's
  file system (`$ANET_HOME`, `$ANET_DATA_DIR`, else `~/.anet`) with twice the largest
  `interactions/interactions.db` (with its WAL) of the home's identities (the root and
  `ids/<name>`): when it is short, the step fails with `insufficient-space` and nothing is
  replaced, so the node keeps running anet 0.3; otherwise the step is done with the code
  `converts-data`. ANet One never puts an anet 0.3 back in place of 0.4.0 or later: a newer
  installed version is never replaced, and the previous file is restored only when the same
  operation fails before the new program has run.

### ANet Inbox

- Target `~/.local/bin/anet-inbox`, mode 755; previous file kept as `anet-inbox.anet-one-prev`.
- The installed version is read with `anet-inbox version`.
- After the copy the Host runs `anet-inbox install --service --yes`, adding
  `--anet ~/.local/bin/anet` when that file exists. Inbox's own installer then claims its
  capabilities and registers its login service. When the build carries the local core, the Host
  first waits up to 15 s for the core's data folder or capability socket to appear.
- When that command fails on a first installation, the Host runs `anet-inbox uninstall --yes`
  and removes the program; on an upgrade it puts the previous program back.
- The automatic run installs Inbox only when it can register: on macOS when the local core is
  carried or its data folder exists, otherwise when an `anet` process is running. Otherwise Inbox
  stays in the section for the owner to install.

### Uninstall

- anet: the program is moved to `anet.anet-one-prev`; the node data in `~/.anet` is kept and a
  running daemon is not stopped.
- ANet Inbox: `anet-inbox uninstall --yes [--anet ~/.local/bin/anet]` first (it withdraws its
  claim and its login service), then the program is moved to `anet-inbox.anet-one-prev`; its data
  in `~/.anet-inbox` is kept.
- Uninstall needs no carried copy and works in builds without components. The component is added
  to `uninstalledByOwner`.

## Windows

- Only `anet.exe` is carried and installed; ANet Inbox and the local core are absent (see
  "Product rules"). The node data stays in `%USERPROFILE%\.anet`. As on Linux, ANet One does not
  create the identity and does not start or stop the node; the owner runs `anet init`,
  `anet hub-register` and `anet up --all` (or anet's own `install.ps1`, which also starts the node
  at logon), and `anet stop --all`.
- Windows cannot replace or delete a program file that is running, only rename it. An upgrade
  therefore renames the current `anet.exe` to `anet.exe.anet-one-prev` (the running node keeps
  using it until it is restarted) and then renames the verified staging copy to `anet.exe`; if
  that rename fails, the previous file is renamed back. A previous file that is still running and
  cannot be removed is renamed to `anet.exe.old-<milliseconds>`, the name anet's own installer
  uses and later removes. Uninstall renames in the same way.
- Commands run without a shell and with a short environment: `SystemRoot` (which Go programs
  need), `PATH` with the install folder first and then `System32`, the Windows folder, `Wbem` and
  Windows PowerShell, and `USERPROFILE`, `HOMEDRIVE`, `HOMEPATH`, `LOCALAPPDATA`, `APPDATA`,
  `ProgramData`, `SystemDrive`, `windir`, `ComSpec`, `PATHEXT`, `TEMP`, `TMP`, `USERNAME`,
  `USERDOMAIN`, the locale variables, `ANET_HOME` and `ANET_DATA_DIR` when set.
- Whether anet runs is read from the process list of Windows PowerShell 5.1
  (`Get-Process | ForEach-Object { $_.Path }`, read only, with `PSModulePath` limited to the
  system modules); paths are compared without regard to case.
- File modes do not apply: the install folder inherits the private access control list of the
  user's profile. No step asks for administrator rights.
- The ANet page reads ANet Inbox and the local core through Unix sockets; on Windows both report
  that they are not supported, and the Inbox-dependent tabs say so.

## Local core (macOS)

The local core serves the owner's cards and phones, the local models, the personal data stores
and the anet node of this computer (`specs/anet-local-core-link.md`). It is the carried
`ANet Local.app` (display name "ANet One Core", version 0.3.0 or later), run in place by launchd.
The implementation is `coreLifecycle.ts`, `coreSupport.ts`, `coreAgent.ts` and `standaloneApp.ts` in
`packages/services/src/anet-components`.

### Launch agent

`~/Library/LaunchAgents/chat.anet.one.core.plist`, mode 644, written atomically (temporary file
in the same folder, then rename). `<executable>` is
`<ANet One.app>/Contents/Resources/anet-components/ANet Local.app/Contents/MacOS/<CFBundleExecutable>`.
`RunAtLoad` follows the keep-running choice. `AssociatedBundleIdentifiers` is present only when
ANet One runs from an application bundle (not in a development run), so that System Settings
lists the login item under ANet One.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>chat.anet.one.core</string>
	<key>ProgramArguments</key>
	<array>
		<string><executable></string>
		<string>--background</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
	<key>KeepAlive</key>
	<dict>
		<key>SuccessfulExit</key>
		<false/>
	</dict>
	<key>ThrottleInterval</key>
	<integer>10</integer>
	<key>ProcessType</key>
	<string>Interactive</string>
	<key>LimitLoadToSessionType</key>
	<string>Aqua</string>
	<key>StandardErrorPath</key>
	<string>/Users/<user>/Library/Logs/ANet One/local-core.log</string>
	<key>AssociatedBundleIdentifiers</key>
	<array>
		<string>chat.anet.one</string>
	</array>
</dict>
</plist>
```

- Output paths follow Settings > Security and control > Records on this computer > Application and
  agent log files (docs/anet/control.rst). On: `StandardErrorPath` is
  `~/Library/Logs/ANet One/local-core.log`, as shown above, and ANet One creates the directory when
  it writes the agent. Off (the default): `StandardOutPath` and `StandardErrorPath` are both
  `/dev/null`, and no directory is created. When the switch changes, the Host rewrites an existing
  agent that belongs to this copy of ANet One, without reloading it; the paths apply from the next
  load, at the latest at the next login.
- `KeepAlive {SuccessfulExit: false}`: launchd restarts the core after a crash, never after it
  quit normally through its interface. The core is started only through this agent, in the GUI
  domain `gui/<uid>`.
- External commands, all with fixed paths and short time limits:
  `/bin/launchctl print gui/<uid>/chat.anet.one.core` (state: pid, last exit code, program),
  `/bin/launchctl bootstrap gui/<uid> <plist>`, `/bin/launchctl bootout gui/<uid>/chat.anet.one.core`,
  `/bin/launchctl kickstart gui/<uid>/chat.anet.one.core` (without `-k`, so a running core is never
  ended; with `-k` only when launchd reports the agent's own process running while its interface has
  not answered for 15 s after a start, see Start), `<executable> --version`, `/bin/ps -p <pid> -o pid=` and `/bin/ps -Ax -o comm=` (read the
  process table only). Every request to the core is a complete HTTP request on its socket; the Host
  never connects and closes without a request.
- Only one core runs. The core holds `~/.anet-local/run/anet-local.lock`; a second start exits 0.
  Before an update, a move of ANet One or a migration, the Host asks the running core to quit
  (`POST /api/app/quit`) and waits until its process has ended before it loads the agent again.
  When the core does not answer, the Host unloads the agent with `bootout`; it never signals.
- An agent written by another copy of ANet One that points at a newer core which still exists is
  left alone (`newer-elsewhere`): two copies of ANet One never replace each other's core or
  downgrade it. ANet One running from a disk image or a translocated path does not register the
  core (`temporary-location`).

### States

| State              | Meaning                                                                                | Actions       |
| ------------------ | -------------------------------------------------------------------------------------- | ------------- |
| `not-included`     | The build carries no core.                                                             | None          |
| `stopped`          | The core does not answer and launchd has no process for it.                            | Start         |
| `starting`         | launchd has a process; the interface does not answer yet.                              | None          |
| `running`          | The interface answers (with its version).                                              | Stop, Restart |
| `failed`           | The last setup or action failed (step code and detail), or the core exited abnormally. | Start         |
| `needs-permission` | Running, but a permission the core needs is denied (local network, keychain locked).   | Stop, Restart |
| `unsupported`      | Not macOS.                                                                             | None          |

- Permissions come from the core's `GET /api/permissions`. Only items the core marks as needed
  and that are denied or restricted are listed. Speech recognition is never needed and never
  requested. A denied local network permission offers "Open System Settings", which runs
  `/usr/bin/open x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork`
  (the only permission with a pane; other identifiers are refused).
- Start verifies the carried core (`--version`), writes the agent when it differs, bootstraps it
  when not loaded and kickstarts it when the core does not answer, then waits up to 15 s for the
  interface. When launchd still reports the agent's process running and the interface stays silent
  (a process left from before an update of ANet One, or one stopped during its start), the Host
  restarts the agent once with `kickstart -k`, which ends only that process, and waits again. A core
  that still does not answer is reported as failed with the agent's PID and, when another process
  holds `anet-local.lock`, that process's PID, version and executable (`other-instance`); the status
  is no longer "starting" once that run has failed. Stop asks the core to quit through its interface and waits; Restart is Stop, then
  Start. Each action returns its steps and is serialised with the installations.

### Keep running

"Keep the local services running when ANet One is closed" (`coreKeepRunning`, default on):

- On: `RunAtLoad` is true, so the core starts at login and keeps serving cards and phones while
  ANet One is closed.
- Off: `RunAtLoad` is false, and when ANet One quits the main process asks the core to quit
  (`POST /api/app/quit`, at most 2 s; only a core whose `mode` is `background` is asked). The core
  starts again when ANet One starts.
- Changing the switch rewrites the agent file only; launchd reads `RunAtLoad` at the next login.
  On macOS closing the last window keeps ANet One running, so "closed" means that ANet One quits.

### Setup at every start

The automatic run checks the core at every Host start, independent of the automatic switch. It
does nothing when the agent file matches, the core answers, the core is not older than the
carried one and `/Applications/ANet Local.app` is absent. Otherwise it runs, in order:
`verify-core`, the migration when the standalone application is present, `stop-core` when the
running core is older (update path: quit through the interface, wait for the socket to go, then
load again), `write-agent`, `load-agent`, `start-core`, and `verify-running` after a migration or
a fresh start (the interface answers with `mode` `background`, `app.path` equal to the carried
bundle, `signature` `team`). The notice announces only a first setup, a migration, a newer core or
a failure; a plain start of a stopped core is silent.

### Migration from the standalone application

When `/Applications/ANet Local.app` exists, the setup moves the owner from the standalone
application to the embedded core. Every step is reported; running it again gives the same state.
Nothing is moved unless the carried core passed `verify-core` first.

1. `find-standalone`: read its version. A standalone application newer than the carried core is
   not migrated (`newer-standalone`) and the carried core is not started on its data.
2. `read-standalone`: when it is not running, ANet One first stops its own background core if one
   answers, then opens the application hidden (`/usr/bin/open -g -j`) to read it. With complete
   requests it reads `GET /api/core`, the login item (`GET /api/app/login-item`, else
   `GET /api/settings`) and the comparison baseline: paired devices, services
   (`key:on|off:scope:engine`) and the node AID.
3. `backup-secrets`: copy `~/Library/Application Support/ANetLocal/secrets.json` to
   `component-backups/secrets.json`, mode 600.
4. `login-item`: when the login item is on, turn it off through the application's own interface
   (`POST /api/app/login-item {"enabled":false}`, else `POST /api/settings {"launchAtLogin":false}`).
5. `quit-app`: `POST /api/app/quit`, then wait up to 10 s until the process (`app.pid`) has ended,
   both sockets are gone and `127.0.0.1:47300/healthz` no longer answers. Otherwise the Apple event
   `tell application id "<bundle id>" to quit` (`/usr/bin/osascript`), then the same wait. If it
   still runs, the login item is turned on again and the migration stops (`still-running`).
6. `backup`: move the bundle to `~/Library/Application Support/ANet One/component-backups/ANet Local.app`.
   Its data folder is not moved; the core uses the same data.
7. `write-agent`, `load-agent`, `start-core`: as in the setup.
8. `verify-running`: as above. When the core does not start or the check fails, the bundle is put
   back in `/Applications`, the agent is unloaded and the application is reopened when it was
   running before.
9. `keychain`: read from `GET /api/permissions`: keychain `ok` with `fileItems` 0 means the keys
   moved into the keychain (`moved`); `file-store`, `pending`, `locked` or `error` are reported.
10. `compare`: read devices, services and the node again. When they match (`matched`), the backup
    is kept for 30 days and then removed at a later start; when they differ (`mismatch`, the
    setup is reported as failed while the core keeps running), the backup is kept until the owner
    restores or removes it.

`component-backups/migration.json` records `{version: 1, movedAt, fromVersion, matched, secrets,
loginItem}`.

### Restore the earlier version

While a migration backup exists, the local core card offers "Restore the earlier version" with a
confirmation. The dialog states that the core stops and the earlier version is put back and
opened, and that cards paired and keys entered since the move are unknown to it; when no copy of
`secrets.json` was kept, that the earlier version needs cards paired again and provider keys
entered again. The steps: `stop-core`, `unload-agent` (`bootout`), `remove-agent`,
`restore-secrets` (an existing `secrets.json` is renamed to `secrets.json.before-restore-<time>`),
`restore` (the bundle back to `/Applications`), `open-app`, and `login-item` turned on again when
it was on before. `migration.json` is removed; the `secrets.json` copy is kept. The choice
`coreRestored` stops the setup at later starts until the owner chooses "Use the local core again",
which migrates again.

## First launch

```mermaid
sequenceDiagram
  participant Main as Main process
  participant Host as Host (anet-components)
  participant Disk as Home, /Applications, launchd
  participant UI as Window (notice)
  Main->>Host: start with ANET_ONE_COMPONENTS_BUNDLE_DIR
  Host->>Host: schedule automatic run in 5 s (pending)
  UI->>Host: getActivity (every 1.5 s while pending or running)
  Host->>Disk: read manifest, choices, installed versions, local core state
  Host->>Disk: anet, then the local core setup, then ANet Inbox
  Host-->>UI: activity: items with pending, running, done, failed
  UI->>UI: notice with progress, then the result with a link to Components
```

- Installation is skipped when the switch is off, when nothing is carried, when another
  operation is in progress, or when every carried component is installed at an equal or newer
  version or was uninstalled by the owner. The local core setup is skipped only when nothing is
  needed, or after the owner restored the earlier version. In those cases no notice appears.
- Each window has its own Host; the lock file makes the first one do the work, the others find
  nothing to do or report `busy`.
- A run that finished less than a minute before a window opens is still announced once.
- The notice never names a separate application for the core. It says "ANet One is setting up
  its local services", then "ANet One set up its local services" or "ANet One could not set up its
  local services", beside the list of installed components (`noticeMessagesOf` in
  `packages/ui/src/anet-components/domain/notice.ts`). The activity item for the core has the id
  `anet-local` and the action `setup`.

## Components section

`ANetComponentsSection` shows three cards:

- Local core (macOS only; absent where the status is `unsupported`). One sentence states that the
  local services run in the background as part of ANet One, also while no window is open; this is
  the only place where the page says so. The card shows the state in words with a shape, the
  running and the carried version, the location, Start, Stop or Restart according to the state,
  the keep-running switch, the permissions that need the owner (with "Open System Settings" for
  the local network), the failure reason, the steps of the last action or setup, and, while a
  migration backup exists, how long it is kept and "Restore the earlier version" with its
  confirmation. After a restore the card says which version is in use and offers "Use the local
  core again".
- ANet components: the rows for `anet` and ANet Inbox (name, state in words with a shape, version,
  location, whether it is running, a short description) with Install or Update, Repair and
  Uninstall, and the automatic switch. Uninstall asks for confirmation and states where the
  program goes and which data stays. After each action the section shows the result and, on
  request, the steps.
- Agent connections: Claude Code and ANet Inbox (see "Agent connections").

`ANetComponentsNotice` shows the first-launch notice and opens the section through
`onOpenComponents`. Both take the service from `useANetComponentsService()`. The section reads
the status when it becomes visible and every 2 s while a run is in progress or the core is
starting.

Mounting (`packages/ui/src/app-shell/WorkspaceShellLayout.tsx`):

- The section is the last tab of the ANet page, "Components", after Diagnostics, added through
  the `sections` extension point of `anet-link` (`specs/anet-local-core-link.md`). It is added
  only when the window's base attachment offers the components service (the desktop's local
  Host) and never in mobile remote control; elsewhere the tab is absent, not empty.
- The notice is mounted once per window, beside the workspace shell, when the window offers
  both the components service and the ANet page (the ANet Inbox service). Its action calls
  `requestANetPageOpen("components")`, which selects the Components tab and opens the ANet page.
  The selected tab is kept for the window session. The offline notice of the core sections links
  to the same tab.

## Agent connections

The Agent connections card (`ANetAgentConnectionsCard`) connects Claude Code on this computer to
ANet Inbox. The components service runs ANet Inbox's own commands (`agentConnections.ts`); ANet
One never edits a Claude Code settings file itself.

| Operation                | Command (`~/.local/bin/anet-inbox`, no shell)                                                                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getAgentConnections`    | `hooks status claude --json`                                                                                                                                           |
| `previewAgentConnection` | `hooks install claude --profile <profiles> --dry-run --json`, `hooks uninstall claude --dry-run --json`, `mcp install\|uninstall claude --scope user --dry-run --json` |
| `applyAgentConnection`   | the same command with `--dry-run` again, then with `--yes --json`                                                                                                      |

- State. The card shows Claude Code's path and version (or that it was not found), the settings
  file, three switches and their state (on, partly installed, off), and notes when the hooks
  call a program that no longer exists, when the settings file cannot be read, and when ANet
  Inbox is not running.
- Switches. "Decisions on the paired devices" is the profile `decisions`; "Progress and
  messages" is the profiles `progress` and `messages`; "Tools for the agent" is the MCP server,
  registered for the user. A switch keeps the other switches as they are: turning one hook
  switch on or off installs the resulting set of profiles, and turning the last one off removes
  the hooks. When installed entries or the registration differ from those of the installed ANet
  Inbox, Update hooks or Update MCP registration is offered.
- One confirmation. A switch or Update first plans the change (`--dry-run --json`) and opens a
  confirmation that lists exactly that plan: the file, the profiles or the scope, whether a
  backup is kept, every entry removed and added with its event, matcher, profile, time limit and
  command, and every command run. Nothing else is shown and nothing is changed before the
  confirmation. When the plan is empty, the confirmation says that nothing changes and offers
  Close only.
- Every plan first reads the state. An ANet Inbox that does not report it (0.1.0, whose
  `mcp` serves MCP whatever follows) runs no other command, and the preview and the apply
  answer `unavailable`.
- Applying. The service plans the change again and compares a fingerprint of the plan (every
  field except the backup's time stamp) with the one confirmed. When they differ, nothing is
  applied and the new plan is shown for confirmation. Otherwise it runs the command with
  `--yes --json`, reads the state again and reports the result. One change runs at a time per
  Host; a second request is answered `busy`.
- Environment. The commands receive the components' command environment, Claude Code's local
  installation directory on `PATH`, and `CLAUDE_CONFIG_DIR` when the Host has it, so that ANet
  Inbox reads the same files as Claude Code.
- Availability. Without ANet Inbox the card says so; an ANet Inbox without these commands
  (before 0.2.0) is reported as too old; Windows shows no card.
- Mobile remote control. The Components tab, and with it the card, is not offered on the phone.

## Acceptance

1. Installer tests against a temporary home directory, fake `anet` and `anet-inbox` scripts that
   print a version and record their arguments, a fake process list: fresh installation, equal
   version, newer version present, older version with backup, checksum mismatch, unwritable
   target, uninstall followed by no automatic reinstallation, build without components, Inbox
   rollback, concurrent requests, invalid requests; the local core is `unsupported` on Linux.
2. Local core tests (`packages/services/test/anetLocalCoreLifecycle.test.ts`) on a simulated Mac:
   a temporary home, a fake `launchctl` (print, bootstrap, bootout, kickstart), fake `ps`, `open`
   and `osascript`, a fake `--version`, and the fake core on a Unix socket. No real `launchctl`
   runs and nothing is installed. They cover the exact plist, first setup and idempotence,
   keep-running off and the quit on app exit, a moved ANet One, a newer carried core, Start, Stop,
   Restart, busy and invalid requests, a crash, a needed permission and its settings pane, a build
   without the core, a newer core registered elsewhere, and the migration: the full order of steps
   with the exact requests, a standalone application that is not running, the Apple event
   fallback, a failing `--version` (nothing moved), a core older than 0.3.0, a newer standalone
   application, one that does not quit, a start failure (put back), a mismatch (backup kept), the
   30-day removal, an ad-hoc signature (put back), a gateway that keeps answering, and Restore
   followed by Start.
3. Packaging tests: staging with and without `ANET_ONE_COMPONENTS_DIR`, format and version
   checks, refresh and verify, the same tree digest in the build script and the Host, the
   pre-sign root derived from the electron-builder configuration and the inside-out order.
4. Interface tests: row states and actions, the local core states and actions, restore
   availability, result summaries, notice polling, announcement and wording, the strings in all
   ten languages with the same placeholders.
5. Agent connections, with a temporary home, a temporary `CLAUDE_CONFIG_DIR` and a fake
   `anet-inbox` that prints ANet Inbox's JSON and records its arguments: the state, a preview
   equal to the dry-run change, applying with `--yes`, a changed plan applied nothing, an empty
   plan, failures and invalid requests; the confirmation renders exactly the planned entries
   and commands. No test reads or writes the owner's `~/.claude` or `~/.claude.json`.
6. `pnpm typecheck`, `pnpm architecture:check`, the tests above, `oxfmt --check` on changed
   files; `node scripts/anet-checks.mjs` does not exceed its baseline.
7. Windows, simulated on Linux in the installer tests: the per-user target `anet.exe`, no ANet
   Inbox and no agent connections, the upgrade by renaming (the previous file keeps the inode of
   the installed one), the command environment and the case-insensitive process list. The
   anet 0.4.0 space check: the version rule, the largest store and the refusal when space is short.
   Not covered: a real Windows run (replacing a running `anet.exe`, Windows PowerShell's process
   list, the access control list of the install folder).
8. Not covered by automation, and checked only with a signed macOS build on a test account:
   signatures and notarisation of the carried programs, the launch agent under a real launchd,
   start at login, the migration from an installed standalone application with paired cards and
   keys, the keychain move, Restore, the local network prompt and Gatekeeper on first start.
