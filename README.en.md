# ANet One

<div align="center">
  <img src="public/logo/icons/1024x1024.png" alt="ANet One" width="128" height="128" />
</div>
<p align="center">
  <a href="https://github.com/ANetResearch/ANet-One/releases">Releases</a> ·
  <a href="docs/anet/index.rst">Documentation</a> ·
  <a href="https://github.com/ANetResearch/ANet-One/issues">Issues</a>
</p>
<p align="center">
  <a href="README.md">简体中文</a> | English
</p>

ANet One is an AI coding workspace maintained by Agent Network, with desktop, browser, and terminal interfaces. This repository contains the clients, backend services, shared UI, and Agent CLI and runtime source code.

## Relationship to upstream

ANet One is a modified distribution of ZCode. The current version is based on ZCode 4.2.0 and is released under the Apache License 2.0.

- The upstream source is first renamed by `scripts/anet-rebrand.mjs` according to fixed rules; the numbered patches in `patches/anet/` are then applied in order. `scripts/anet-sync.mjs` rebuilds this source tree from any upstream release. The rules, the patch list and the synchronisation procedure are described in [docs/anet/fork/](docs/anet/fork/).
- The unmodified upstream source is kept on the `upstream` branch, with one tag per upstream release (for example `upstream/v4.2.0`).
- The addresses of online services (updates, sharing, remote control, plugin marketplace and others) are held in the product module; their defaults and configuration are described in [docs/anet/fork/services.rst](docs/anet/fork/services.rst).

## Release history

- **4.2.0** (unreleased): based on ZCode 4.2.0. See [docs/anet/news.rst](docs/anet/news.rst) for the changes.

## Setup

Install Git, Node.js **24.14.0**, and pnpm **10.33.2**. [mise.toml](mise.toml) is the source of truth for tool versions. Run all development and packaging commands below from the repository root.

```bash
pnpm bootstrap
```

`pnpm bootstrap` installs workspace dependencies, prepares local desktop runtime assets, and runs `build:bootstrap`.

The Agent CLI and runtime source code lives in [apps/anet-one-cli/](apps/anet-one-cli/) as a regular directory included when you clone this repository. No separate checkout or Git submodule initialization is required.

Additional setup and build commands:

| Command                        | Purpose                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                 | Install dependencies                                                                                                                |
| `pnpm prepare:desktop-runtime` | Prepare desktop runtime assets, including remote assets by default                                                                  |
| `pnpm prepare:remote-assets`   | Prepare remote runtime assets separately                                                                                            |
| `pnpm bootstrap:with-remote`   | Set up dependencies and local and remote assets, then build the relevant packages sequentially; skip the desktop application bundle |
| `pnpm build`                   | Recursively run each workspace package's build script, including its asset preparation steps                                        |

The default `bootstrap` skips remote asset preparation and is suitable for local desktop development. Run the corresponding preparation command when working with remote workspaces or validating remote distribution assets.

## Development and Usage

### Desktop

```bash
pnpm dev:desktop

# Use the test environment
pnpm dev:desktop:test
```

`pnpm dev:desktop` defaults to `pnpm dev:desktop:prod` and uses production service configuration. The startup script prepares local runtime assets, builds the desktop Agent, then starts Electron and source watchers.

Set `ANET_ONE_DATA_BASE_DIR` to use a separate development data directory. For example, on macOS / Linux:

```bash
ANET_ONE_DATA_BASE_DIR="$HOME/.anet-one-dev-home" pnpm dev:desktop:test
```

### Web Development

Use development mode when editing Web or backend source code:

```bash
pnpm dev:web

# Set the backend workspace (macOS / Linux)
ANET_ONE_SERVER_WORKSPACE=/path/to/project pnpm dev:web
```

This starts both the Web development server (default: `http://localhost:5173`) and the backend (default: `http://localhost:3030`). Open the Web development server in your browser. `/ws` and general `/api` requests are proxied to the local backend; `/api/v1/oauth/token` is proxied separately to the configured product service.

After changing Agent source code, run `pnpm --filter @anet-one/cli... build` and restart the service. To validate the complete distribution, extract and run it as described under Packaging → ANet One CLI distribution below.

### ANet One CLI distribution

The command-line distribution includes the TUI, Web client, and Agent behind one `anet-one` command. With no arguments it starts the TUI; a leading `--web` starts Web mode; all other arguments go to the existing Agent CLI. Both modes run locally without Electron.

```bash
# Start the terminal UI by default
anet-one

# Start the Web interface
anet-one --web

# Set the project and port without opening a browser automatically
anet-one --web --workspace /path/to/project --port 3030 --no-open

# Show CLI or Web options
anet-one --help
anet-one --web --help
```

In Web mode, it uses the current directory as the workspace, listens on `127.0.0.1` without token authentication by default, selects an available port, and opens a browser. Use the URL printed in the terminal and press `Ctrl+C` to stop the service. For LAN access, use `--host 0.0.0.0`; listening on a non-local address generates an access token by default. Use the token-bearing URL printed in the terminal. Set a token with `--token`, or disable token authentication with `--no-token`.

When starting the general Web service's HTTP entry directly, configure API/WebSocket authentication with `ANET_ONE_SERVER_AUTH_TOKEN`. When creating the service programmatically, use the `authToken` option.

See Packaging below for build instructions. `pnpm build:anet-one` only creates the distribution; it does not replace an existing `anet-one` on `PATH`. If the command still points to an older installation or another checkout, check it with `command -v anet-one` on macOS / Linux or `where.exe anet-one` on Windows.

### CLI Source Development

See the [CLI usage guide (Chinese)](apps/anet-one-cli/docs/usage/README.md) for model configuration, non-interactive runs, tools and extensions, batch evaluation, and trajectory capture.

Use the source entry when developing the TUI or Agent:

```bash
pnpm --filter @anet-one/cli dev --help
pnpm --filter @anet-one/cli dev

# Build the CLI and its workspace dependencies
pnpm --filter @anet-one/cli... build
node apps/anet-one-cli/packages/cli/dist/anet-one.cjs --help
```

This entry runs the Agent CLI directly and does not handle the distribution's `--web` switch. Use `pnpm dev:web` for Web development, or the extracted `bin/anet-one.mjs` shown below to test the unified command.

### UI Plugin development

See the [UI Plugin guide](UI_PLUGIN.en.md) for the Excalidraw workflow, supported APIs, plugin installation and updates, and host debugging.


## Configuration

The root [.env.example](.env.example) provides sample service URLs and build configuration. Copy it to `.env` as needed and place local overrides in `.env.local`. Select the Desktop development environment with `dev:desktop:test` or `dev:desktop:prod`.

| Setting                              | Purpose                                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| `ANET_ONE_DATA_BASE_DIR`                | Base directory for application data, stored under its `.anet-one/` subdirectory            |
| `ANET_ONE_SERVER_WORKSPACE`             | Workspace path for the Web backend                                                      |
| `ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE` | Path to a local provider configuration file; uses the built-in configuration when unset |
| `ANET_ONE_DIST_BASE_URL`                | Download base URL used by the CLI distribution installer                                |

Runtime variables can be set explicitly in the environment of the startup command. See [config/README.md](config/README.md) for the default configuration shipped with the client.

## Packaging

See [third-party/README.md](third-party/README.md) for notice generation, distribution checks, and where the notices are included in each distribution.

### Desktop

```bash
pnpm bundle:desktop

# Set the target platform and CPU architecture
pnpm bundle:desktop -- --os win --arch x64

pnpm bundle:desktop -- --help
```

The default target is macOS arm64, and the default output directory is `packages/desktop/dist/`. `--os` accepts `mac`, `win`, or `linux`; `--arch` accepts `x64` or `arm64`. Packaging and signing require the tools and configuration for the target platform.

### ANet One CLI distribution

Run `pnpm build:anet-one` to build the CLI/TUI, backend, and Web client, collect the TUI native libraries, workers, and runtime dependencies, then assemble the distribution. Running the distribution still requires Node.js; use the version specified in `mise.toml`.

Before packaging, set the download base URL with `ANET_ONE_DIST_BASE_URL` in `.env`, `.env.local`, or the process environment, or pass it through `--base-url`. The URL below is a placeholder; replace it with your hosting URL when publishing:

```bash
pnpm build:anet-one --base-url https://downloads.example.com/anet-one/

# When ANET_ONE_DIST_BASE_URL is already configured
pnpm build:anet-one

# Repackage existing Agent, backend, and Web build outputs
pnpm build:anet-one --skip-build

# Show options for the version, output directory, and more
pnpm build:anet-one --help
```

The version defaults to the root `package.json` version. Output is written to `dist/anet-one/`:

- `releases/<version>/anet-one-<version>.tar.gz`: runtime package.
- `releases/<version>/sha256.txt`: checksum file.
- `latest.json` and `install.sh`: version index and installer.

Upload the entire directory to the configured download base URL. The installer downloads the runtime package from that URL, installs it to `~/.anet-one/runtime` by default, and creates the `anet-one` command in `~/.local/bin`. Override these directories with `ANET_ONE_DIST_HOME` and `ANET_ONE_DIST_BIN_DIR`, respectively.

Existing Lite users should switch to the new build command, environment variables, and installer. Installation does not remove old Lite directories or migrate/delete session data.

To test a packaged build locally, extract and run it directly without uploading or installing it:

```bash
anet_one_version=$(node -p "require('./dist/anet-one/latest.json').version")
mkdir -p dist/anet-one/debug
tar -xzf "dist/anet-one/releases/$anet_one_version/anet-one-$anet_one_version.tar.gz" \
  -C dist/anet-one/debug
# Start the TUI by default
node dist/anet-one/debug/anet-one/bin/anet-one.mjs

# Start Web mode
node dist/anet-one/debug/anet-one/bin/anet-one.mjs --web \
  --workspace "$PWD" --port 3030 --no-open
```

Open `http://127.0.0.1:3030` to validate the complete flow, with one backend serving the Web pages and running the Agent. The port must be available; if `pnpm dev:web` is already running, choose another `--port`.

## Repository Structure

| Directory                                            | Responsibility                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `packages/desktop`                                   | Electron Main, Host, Renderer, and desktop packaging                                    |
| `packages/web`                                       | Web client                                                                              |
| `packages/server`                                    | HTTP / WebSocket services and remote connections                                        |
| `packages/anet-one-server-cli`                          | Standalone server startup and process management                                        |
| `packages/ui`                                        | Shared React components, hooks, and Zustand state                                       |
| `packages/services`                                  | Business services and persistence                                                       |
| `packages/shared`, `packages/rpc`, `packages/client` | Shared protocols and types, RPC framework, and Agent client SDK                         |
| `packages/provider`, `packages/provider-node`        | Common provider capabilities and Node implementations                                   |
| `apps/anet-one-cli`                                     | Agent CLI, TUI, runtime, and tools                                                      |
| `scripts`, `config`, `third-party`                   | Build and maintenance scripts, built-in configuration, and third-party notice materials |

## Project Notice

See [NOTICE.md](NOTICE.md) for the derivation statement, execution and data risks, licensing, and third-party copyright information.
