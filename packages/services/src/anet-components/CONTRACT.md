# anet-components

随 ANet One 携带的 ANet 组件的 Host 服务（`specs/anet-components.md`）：为本人安装的 anet 守护进程与 ANet Inbox，以及 macOS 上作为 ANet One 内部后台部分运行的本机核心（本机服务）。

- `IANetComponentsService`（通道 `anet-components`）：
  - 可安装的组件：`getStatus`、`getActivity`、`install`、`repair`、`uninstall`、`setAutomatic`。操作返回逐步结果，`outcome` 为 `done`、`unchanged`、`failed`、`busy` 或 `unavailable`。
  - Agent 连接（`agentConnectionContract.ts`，经 `contract.ts` 导出）：`getAgentConnections`（`anet-inbox hooks status claude --json`）、`previewAgentConnection({ target: "hooks" | "mcp", action, profiles? })`（`--dry-run --json`，什么都不改）、`applyAgentConnection({ …, fingerprint })`（再次计划，指纹一致时以 `--yes --json` 执行；不一致时 `outcome: "changed"` 并返回新的计划）。实现在 `agentConnections.ts`。
  - 本机核心：`getStatus().core`（状态 `not-included`、`stopped`、`starting`、`running`、`failed`、`needs-permission`、`unsupported`，版本、权限、最近一次运行、迁移备份）、`controlCore({ action: "start" | "stop" | "restart" })`、`setCoreKeepRunning({ enabled })`、`restoreStandalone()`（恢复迁移之前的独立版本）、`openCorePermissionSettings({ permission })`（只有 `local-network`）。
- `createANetComponentsService({ automaticRunDelayMs, core? })`（`node.ts`）：Host 侧实现；`createLocalServices` 只在 `desktop-local` 模式注册，并在后台排定启动时的自动运行（安装，以及每次启动都检查的本机核心设置与迁移）。`core` 为测试注入的核心接口端口。
- `quitLocalCoreOnAppQuit()`（`node.ts`）：Main 在 ANet One 退出时调用；本人关闭了「关闭 ANet One 后本机服务继续运行」时经本机接口请后台核心退出。
- 实现：`coreLifecycle.ts`（设置、迁移、恢复、启动与停止、状态），`coreSupport.ts`（核心接口端口、随包核心的解析、权限面板、退出时请核心退出），`coreAgent.ts`（LaunchAgent 与 launchctl），`standaloneApp.ts`（独立应用、备份与迁移记录）。
- 随包目录由 Main 经 Host 环境变量 `ANET_ONE_COMPONENTS_BUNDLE_DIR` 给出（打包后的 `Resources/anet-components`）；未设置即「本构建不携带组件」。

不变量：

- 已安装组件的事实只读磁盘与进程表；本机核心的状态每次从 launchd（`launchctl print`）、进程表与核心的本机接口读取。只持久化 `anet-components.json` 中的自动安装开关、本人卸载过的组件、`coreKeepRunning` 与 `coreRestored`。
- 不替换相同或更新的版本；替换前保留上一版本；复制前后校验 SHA-256；任何一步失败都保留之前的状态。
- 本机核心留在应用程序包内，从不复制到 `/Applications`；只经 LaunchAgent `chat.anet.one.core`（GUI 域 `gui/<uid>`）启动。同一时刻只运行一个核心：更新、移动与迁移之前先经本机接口请它退出并等待。
- 不向任何进程发送信号：核心与独立应用经它们自己的退出路径（`POST /api/app/quit`，独立应用另有 Apple 事件）退出；核心不应答时由 launchd `bootout`。`kickstart` 不带 `-k`。对核心的每次探测都是完整的 HTTP 请求。
- 迁移逐步报告，可重复执行；随包核心通过 `--version` 校验之前什么都不移动；启动或身份校验失败时放回独立应用。对照一致时备份保留 30 天，不一致时一直保留。
- 不创建身份、不启动 anet 守护进程、不写 `~/.anet/config.json`；ANet Inbox 用它自己的 `install --service` 与 `uninstall`。
- 从不自动安装 Claude Code 的 hooks 或 MCP 注册，也从不自己编辑 Claude Code 的设置文件：只运行 ANet Inbox 的 `hooks` 与 `mcp` 命令（不经 shell），先 `--dry-run` 给本人确认，确认的计划与重新计划一致才 `--yes`。
- 不需要管理员权限；目标不可写时报告并停止。
- 不进手机远控白名单，不在远端 Host 注册。
