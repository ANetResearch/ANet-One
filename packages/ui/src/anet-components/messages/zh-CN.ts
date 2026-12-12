/** Agent connections card (specs/anet-components.md, "Agent connections"), Simplified Chinese copy. Keys match en-US.ts. */
export const anetAgentConnectionsMessagesZhCN: Record<string, string> = {
  "anetComponents.agents.title": "Agent 连接",
  "anetComponents.agents.description":
    "将这台电脑上的 Claude Code 连接到 ANet Inbox。不会自动安装任何内容：每项更改均完整显示，仅在确认后执行。",
  "anetComponents.agents.loading": "正在读取 Agent 连接",
  "anetComponents.agents.planning": "正在准备更改",
  "anetComponents.agents.availability.inbox-missing":
    "未安装 ANet Inbox。如需连接 Agent，请在 ANet 组件中安装 ANet Inbox。",
  "anetComponents.agents.availability.inbox-too-old":
    "已安装的 ANet Inbox 不提供 Agent 连接。请将 ANet Inbox 更新至 0.2.0 或更高版本。",
  "anetComponents.agents.availability.failed": "无法读取 Agent 连接。{detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}，位于 {path}。",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code，位于 {path}。",
  "anetComponents.agents.claude.missing": "在这台电脑上未找到 Claude Code。仍可为其准备设置。",
  "anetComponents.agents.settings.error": "无法读取设置文件 {path}：{detail}",
  "anetComponents.agents.binaryMissing": "已安装的 Hook 所调用的程序已不存在。请更新 Hook 以修复。",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox 未运行。在其运行之前，Claude Code 将在终端中询问。",
  "anetComponents.agents.switch.decisions": "在已配对的设备上决定",
  "anetComponents.agents.switch.decisions.description":
    "Claude Code 的权限请求、问题与计划审批将发送到已配对的设备。如未获回答，Claude Code 将在终端中询问。",
  "anetComponents.agents.switch.progress": "进度与消息",
  "anetComponents.agents.switch.progress.description":
    "Claude Code 会话的每一轮都将成为一个任务，并附带其里程碑与结果；本人发送的消息也会送达该会话。",
  "anetComponents.agents.switch.tools": "供 Agent 使用的工具",
  "anetComponents.agents.switch.tools.description":
    "为 Claude Code 注册 ANet Inbox MCP 服务器，使 Agent 能够自行发送通知、提出问题并报告其任务。",
  "anetComponents.agents.partial": "已部分安装",
  "anetComponents.agents.update.description": "已安装的连接与此版本 ANet Inbox 提供的连接不一致。",
  "anetComponents.agents.update.hooks": "更新 Hook",
  "anetComponents.agents.update.mcp": "更新 MCP 注册",
  "anetComponents.agents.confirm.title.hooksInstall": "安装 ANet Inbox Hook",
  "anetComponents.agents.confirm.title.hooksUninstall": "移除 ANet Inbox Hook",
  "anetComponents.agents.confirm.title.hooksUpdate": "更新 ANet Inbox Hook",
  "anetComponents.agents.confirm.title.mcpInstall": "注册 ANet Inbox MCP 服务器",
  "anetComponents.agents.confirm.title.mcpUninstall": "移除 ANet Inbox MCP 服务器",
  "anetComponents.agents.confirm.title.mcpUpdate": "更新 ANet Inbox MCP 服务器",
  "anetComponents.agents.confirm.description":
    "以下为 ANet Inbox 报告的确切更改。其他所有条目与设置均保持不变。",
  "anetComponents.agents.confirm.replanned":
    "准备更改后相关文件发生了变化，因此未应用任何更改。以下为新的更改。",
  "anetComponents.agents.confirm.apply": "应用更改",
  "anetComponents.agents.change.file": "文件",
  "anetComponents.agents.change.profiles": "Profile",
  "anetComponents.agents.change.scope": "作用域",
  "anetComponents.agents.change.backup": "当前文件的副本将保留在同一文件夹中。",
  "anetComponents.agents.change.nothing": "无需更改：配置已符合要求。",
  "anetComponents.agents.change.remove": "将移除的条目：{count}",
  "anetComponents.agents.change.add": "将添加的条目：{count}",
  "anetComponents.agents.change.run": "将运行的命令：{count}",
  "anetComponents.agents.change.entry": "Profile {profile}，时限 {timeout} 秒",
  "anetComponents.agents.change.async": "在后台运行",
  "anetComponents.agents.outcome.done": "更改已应用。",
  "anetComponents.agents.outcome.failed": "更改未应用。{detail}",
  "anetComponents.agents.outcome.unavailable": "ANet Inbox 无法执行此更改。{detail}",
  "anetComponents.agents.outcome.busy": "另一项更改正在进行。请在其完成后重试。",
};
