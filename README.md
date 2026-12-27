<div align="center">

<img src="public/logo/icons/1024x1024.png" alt="ANet One" width="112" height="112" />

# ANet One

**The agent workbench for your desktop, browser and terminal.**

Plan, delegate and review real work with teams of AI agents, on your own machine, with the model provider you choose.

[![Release](https://img.shields.io/github/v/release/ANetResearch/ANet-One?style=flat-square&color=E60000&label=release)](https://github.com/ANetResearch/ANet-One/releases/latest)
[![License](https://img.shields.io/badge/license-Apache--2.0-111316?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/macOS-Apple%20silicon-111316?style=flat-square&logo=apple)](https://github.com/ANetResearch/ANet-One/releases/latest)
[![Stars](https://img.shields.io/github/stars/ANetResearch/ANet-One?style=flat-square&color=111316)](https://github.com/ANetResearch/ANet-One/stargazers)

[Download](#download) · [Quick start](#quick-start) · [Features](#features) · [Model providers](#model-providers) · [Development](docs/development.md) · [Issues](https://github.com/ANetResearch/ANet-One/issues)

English | [简体中文](README.zh-CN.md)

</div>

<p align="center">
  <img src="docs/assets/readme/hero.webp" alt="ANet One connects a desktop workbench, a terminal and a browser through one agent runtime" width="100%" />
</p>

## Latest news

- **2026-12** ANet One 5.1.0: Professional services, one place in the sidebar for specialized tools, and its first service, Bid review: a panel of configurable models reviews the technical part of a construction bid, past bids with known scores calibrate the prediction and show its error, and the bid is strengthened section by section without adding numbers that have no source. Components as in 5.0.1.
- **2026-12** ANet One 5.0.1: phones ring with an audible notification when a task finishes or fails and when an agent needs the owner, while the owner is away from the computer, on any network; the content is sealed end to end and opened only on the phone (ANet Hi 0.3.1). On macOS, ANet One reports to ANet Inbox whether the owner is at the computer (screen unlocked, keyboard or pointer used recently), and an open window no longer keeps phones silent after the owner has left. Carries anet 0.4.0, ANet Inbox 0.4.1 and local core 0.3.3.
- **2026-12** ANet One 5.0.0: a new layout with three places in the sidebar (Tasks, Needs you, ANet); Needs you collects every approval, question and plan with one count; one task list holds the tasks of this computer and of the owner's other computers; the ANet page is one page without tabs; coding and expert features are hidden by default and revealed in Settings > Advanced features; agents can start subtasks on the owner's other computers; Run on starts a task on another computer in one of its projects; work survives a restart of ANet One. Carries anet 0.4.0, ANet Inbox 0.4.0 and local core 0.3.3.
- **2026-12** ANet One 4.9.1: ANet One for Windows on x64 (unsigned installer; carries the anet daemon only), anet 0.4.0 with a disk-space check before its data conversion, invisible characters shown in edits, and the real host shown beside misleading links. Carries anet 0.4.0, ANet Inbox 0.3.2 and local core 0.3.3.
- **2026-12** ANet One 4.9.0: Tasks is its own destination in the navigation, with one view per session (open requests, the conversation by turn, the message field); text from agents and other computers is shown as formatted Markdown, with invisible and direction-changing characters made visible; conversation logs are kept locally within a disk limit (100 MB by default) and synchronised in the background. Carries ANet Inbox 0.3.2.
- **2026-12** ANet One 4.8.2: Claude Code sessions on the ANet page: turns grouped by session, the prompt and result of each turn, the compact conversation on request (where the computer's ANet Inbox shares it), continuing an ended session, and Allow for this session. Carries ANet Inbox 0.3.2.
- **2026-12** ANet One 4.8.1: explanations behind information hints, a local core that runs without answering is restarted, quiet requests and spoken answers on cards with firmware 0.6.0. Carries ANet Inbox 0.3.1 and ANet Local 0.3.3.
- **2026-12** ANet One 4.8.0: tasks and decisions of every agent on the ANet page, routing switches, other computers and collaborators, Claude Code connected from Components, and export and import of edited prompts. Carries ANet Inbox 0.3.0 and ANet Local 0.3.2.
- **2026-12** ANet One 4.7.0: the owner's control. Every protection is a switch, nothing is recorded on the computer unless a switch is turned on, and developer mode shows and edits every prompt while the application runs. ANet Inbox 0.2.0 routes tasks, questions and decisions to the owner's devices.
- **2026-12** ANet One 4.6.0: no telemetry. Event tracking, telemetry, installation identifiers, diagnostic collection and content restrictions are removed from the source. ANet One contacts only the model provider and the services you configure, and the update feed on GitHub Releases.
- **2026-12** ANet One 4.5.0: one application. The local core runs in the background inside ANet One, and its devices, models, data and diagnostics are sections of the ANet page.
- **2026-12** ANet One 4.4.0: services. ANet One installs the anet daemon, ANet Inbox and ANet Local, starts local inference on the computer, registers the node with a hub and offers the services to the owner's devices, to named users or to everyone, with limits and usage per caller. Permission requests of the agent reach the owner's ANet Card and phone.
- **2026-12** ANet One 4.3.0: the ANet page. With ANet Inbox on the same computer, ANet One shows the owner's devices (ANet Card, phones, computers), the approvals that agents such as Claude Code are waiting for, and the conversations with those agents.
- **2026-12** ANet One 4.2.0: the first release of the new line. No account is required, models come from the provider you configure (with a gravitex preset), every online service is off unless you configure it, and the macOS build for Apple silicon is signed and notarised.

## Why ANet One

Most AI coding tools are a chat box attached to an editor. ANet One is a workbench for work that takes more than one turn: it keeps projects, tasks, agents, tools and results in one place and lets several agents work on a goal while you stay in control of every step.

- **Yours to run.** Everything runs on your machine or on servers you reach over SSH. There is no sign-in, no telemetry and no vendor service behind the product.
- **Bring your own model.** Use the gravitex preset, any OpenAI-compatible or Anthropic-compatible endpoint, or a model service that your organisation operates.
- **One runtime, three surfaces.** The desktop application, the web interface and the terminal interface share the same agent runtime, the same projects and the same history.

## Download

| Platform              | Package                                                                   | Notes                                                                |
| --------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| macOS (Apple silicon) | [Latest `.dmg`](https://github.com/ANetResearch/ANet-One/releases/latest) | Signed with a Developer ID certificate and notarised by Apple        |
| Linux, Windows        | [Build from source](docs/development.md)                                  | Desktop packages for these platforms are built with the same scripts |

Open the disk image and drag ANet One to Applications. Intel Macs are not supported.

## Quick start

1. **Install** the desktop application from the [latest release](https://github.com/ANetResearch/ANet-One/releases/latest).
2. **Add a model provider.** On first launch ANet One opens _Settings > Model settings_. Choose **gravitex** under _Presets_ and paste your API key, or choose a custom provider and enter the base URL and key of any OpenAI-compatible or Anthropic-compatible service.
3. **Open a project.** Pick a local folder, a Git worktree or a folder on a remote host over SSH.
4. **Describe the task.** The agent plans, edits files, runs commands and tools, and asks before it does anything that needs your approval. Review the changes in the built-in diff and terminal views.

The same runtime is available in a terminal:

```bash
anet-one                      # terminal interface in the current folder
anet-one --web                # web interface on 127.0.0.1, opens a browser
anet-one --web --host 0.0.0.0 # web interface on the local network, with an access token
anet-one --help               # all options
```

The command-line distribution is built from source with `pnpm build:anet-one`; see [Development](docs/development.md).

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-agents.webp" alt="A lead agent delegating to four subagents" />
      <h3>Agents that work together</h3>
      <p>A lead agent splits a goal into subtasks and hands them to subagents, each with its own model, tools and context. Progress, approvals and results stay visible in one task view.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-workflows.webp" alt="A scheduled workflow with parallel steps" />
      <h3>Workflows and automations</h3>
      <p>Describe a repeatable process as a workflow that orchestrates several agents, run it on demand or on a schedule, and inspect every run step by step. Bots bring tasks in from Feishu, Telegram, WeChat or a webhook.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-plugins.webp" alt="Plugins for documents, PDF, spreadsheets, slides, browser and design" />
      <h3>Plugins, skills and MCP</h3>
      <p>Built-in plugins produce Word documents, PDF reports, spreadsheets, presentations and designs, drive a browser, an Android emulator or an iOS simulator, and create new skills and plugins. Any MCP server can be added.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-providers.webp" alt="Interchangeable model endpoints and a remote workspace over SSH" />
      <h3>Your models, your machines</h3>
      <p>Switch models per task or per subagent, mix providers, and keep keys in the system's secure storage. Work on local folders, Git worktrees, WSL or remote hosts over SSH.</p>
    </td>
  </tr>
</table>

Also included: ten interface languages (English by default), light and dark themes, a built-in terminal, diff review, Git integration, and a web client for the same workspace.

## Model providers

ANet One does not ship with a model service. Add one in _Settings > Model settings_:

| Provider                    | API                                                              | What you enter       |
| --------------------------- | ---------------------------------------------------------------- | -------------------- |
| **gravitex** (preset)       | OpenAI-compatible Chat Completions, `https://api.gravitex.ai/v1` | API key              |
| **Custom**                  | Any OpenAI-compatible or Anthropic-compatible endpoint           | Base URL and API key |
| **ANet** (preset, optional) | The model service named by `ANET_ONE_MODEL_SERVICE_URL`          | API key              |

The gravitex preset lists claude-sonnet-5-5, claude-opus-5-5, gpt-5.6-terra, gpt-5.6-sol, deepseek-v4.1-flash, qwen3.8-max and kimi-k3; other models are added to the provider in the usual way. The ANet preset appears only when a distribution configures its address.

## Privacy and online services

ANet One has no tracking and no telemetry: it records no usage events, contains no analytics, crash reporting or metrics client, and neither creates nor sends a device or installation identifier. It contacts no service of its own. Requests go only to the configured model provider, to services configured by a distribution or the user, to MCP servers the user adds, and to sites fetched, searched or opened on request; the released macOS build also checks GitHub Releases for updates. Features that need a server (update feed, conversation sharing, remote control, plugin marketplace catalogue, downloads for remote hosts and preinstalled tools) stay off until their address is configured: the update feed at build time, the others in the environment. The variables are listed in [`.env.example`](.env.example).

Logs are written only on the computer and leave it only through Help > Export logs, which writes a local archive of the application and agent logs and configuration with secrets redacted. Recording of model requests and responses is off by default and is turned on in Settings. Every request, what it carries and what is logged are described in [docs/anet/fork/services.rst](docs/anet/fork/services.rst).

## Architecture

```mermaid
flowchart LR
  subgraph Surfaces
    D[Desktop app<br/>Electron]
    W[Web client<br/>browser]
    T[Terminal UI]
  end
  subgraph Runtime[Agent runtime]
    C[Core<br/>agents, tools, workflows]
    P[Plugins, skills, MCP]
  end
  D --> H[Desktop host<br/>projects, sessions, storage]
  W --> S[Server<br/>HTTP and WebSocket]
  H --> C
  S --> C
  T --> C
  C --> P
  C --> M[(Model provider<br/>gravitex, custom, ANet)]
  H -. SSH .-> R[Remote host<br/>same runtime]
```

| Directory                                              | Responsibility                                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| `packages/desktop`                                     | Electron main process, host, renderer and desktop packaging              |
| `packages/ui`                                          | Shared React interface built on shadcn/ui                                |
| `packages/web`, `packages/server`                      | Web client, HTTP and WebSocket server, remote connections                |
| `packages/services`, `packages/shared`, `packages/rpc` | Services and persistence, shared protocols, RPC                          |
| `packages/provider`, `packages/provider-node`          | Model provider catalogue and runtime                                     |
| `apps/anet-one-cli`                                    | Agent runtime, tools, workflows, terminal interface and built-in plugins |
| `docs/anet`                                            | How the source tree is maintained (Sphinx)                               |

## Build from source

Requirements: Git, Node.js 24.14.0 and pnpm 10.33.2 (see [`mise.toml`](mise.toml)).

```bash
git clone https://github.com/ANetResearch/ANet-One.git
cd ANet-One
pnpm bootstrap        # install dependencies and prepare local runtime assets
pnpm dev:desktop      # run the desktop application from source
pnpm dev:web          # run the web client and server
pnpm bundle:desktop   # package the desktop application (macOS arm64 by default)
```

Signing and notarisation on macOS use `scripts/mac-*.sh`; see [docs/anet/fork/release.rst](docs/anet/fork/release.rst). The complete guide is in [docs/development.md](docs/development.md).

## Documentation

- [Development guide](docs/development.md): setup, running, packaging.
- [Command-line usage](apps/anet-one-cli/docs/usage/README.md): models, non-interactive use, tools, evaluation.
- [UI plugins](UI_PLUGIN.en.md): the page API and how to debug a plugin with the host.
- [Maintaining the source tree](docs/anet/index.rst): the patch series, checks, brand rules, online services and releases.

## Contributing

Issues and pull requests are welcome. Please open an [issue](https://github.com/ANetResearch/ANet-One/issues) to discuss larger changes first. The source tree is maintained as a series of small, numbered patches; [docs/anet/fork/patches.rst](docs/anet/fork/patches.rst) explains how a change becomes a patch.

## License

ANet One is released under the [Apache License 2.0](LICENSE). It is a modified distribution of an Apache-2.0 licensed upstream project; the derivation statement, data and execution risks, and third-party notices are in [NOTICE.md](NOTICE.md) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

<div align="center">
  <sub>Maintained by <a href="https://agentnetwork.org.cn">Agent Network</a>.</sub>
</div>
