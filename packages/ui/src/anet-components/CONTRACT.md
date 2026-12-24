# anet-components-ui

「设置 > ANet > 组件」页的内容与首次启动提示（`specs/anet-components.md`；ia-spec 2.8.5 起不在 ANet 页上）。

- `useANetComponentsService()`：窗口 base attachment 上的 `IANetComponentsService`；连接未声明该能力时（Web、远端 workspace、手机远控）为 null，不挂载分区与提示。
- `ANetComponentsSection({ service, active })`：两张卡片。「本机核心」（macOS）：一句话说明本机服务作为 ANet One 的一部分在后台运行；状态、版本、位置，启动、停止、重新启动，「关闭 ANet One 后本机服务继续运行」开关，需要本人处理的权限（本地网络可打开系统设置），失败原因与最近一次的步骤，迁移备份的保留期限与「恢复早先的版本」（需确认，说明密钥与配对的后果）。「ANet 组件」：anet 与 ANet Inbox 的版本、状态、位置，安装或更新、修复、卸载（卸载需确认），以及「自动安装和更新 ANet 组件」开关。`active` 为分区可见；自动运行进行中或核心正在启动时每 2 秒重读状态。
- `ANetAgentConnectionsCard`（分区的第三张卡片，`specs/anet-components.md`「Agent connections」）：Claude Code 与 ANet Inbox 的连接。三个开关——「在已配对的设备上决定」（`decisions`）、「进度与消息」（`progress` 与 `messages`）、「供 Agent 使用的工具」（MCP 服务器）——以及不一致时的更新。开关与更新只先计划（`previewAgentConnection`），确认对话框逐条列出计划的全部更改（`AgentConnectionChanges`），确认后才 `applyAgentConnection`；计划变化时显示新的计划。状态在分区可见时读取一次、每次更改后再读，不轮询。文案在 `messages/`（十种语言）。
- `ANetComponentsNotice({ service, onOpenComponents })`：每个窗口挂载一次；Host 自动运行时显示不阻塞的提示，链接到「组件」分区，结束后改为结果。本机核心的设置说成「ANet One 已设置好本机服务」，不列为一个应用。不渲染布局。
- `domain/`：纯函数——每行的状态、形状与可用操作，本机核心的视图与操作结果（`components.ts`），提示的轮询、内容与文案（`notice.ts`）。
- 挂载处：「设置 > ANet > 组件」（页面 id `anetComponents`，ia-spec 2.9.2，由设置页挂载 `ANetComponentsSection`）；ANet 页不再挂载这一分区，手机远控没有这一页。提示每个窗口挂载一次（Shell，`app-shell/WorkspaceShellLayout.tsx`），操作经 `requestANetPageOpen("components")` 打开「设置 > ANet > 组件」（`anet-link` 映射到 `requestANetSettingsOpen("anetComponents")`）。ANet 页的「设置 ANet」经同一组件服务依次安装 `anet` 与 `anet-inbox`。

不变量：

- 组件与本机核心的事实由 Host 服务唯一持有；界面只保存打开期间的最近一次读取与最近一次操作的结果。
- 状态以形状与文字表达；红色不表示状态。
- 不把本机核心说成单独的应用；本人在分区中的操作不弹首次启动提示。
