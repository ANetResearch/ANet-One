/** Simplified Chinese copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesZhCN: Record<string, string> = {
  "anetLink.section.computers": "电脑",

  "anetLink.computers.title": "其他电脑",
  "anetLink.computers.description":
    "这台电脑已加入其 ANet Inbox 的电脑。它们的 Agent 的任务显示在「任务」中，请求显示在「待审批请求」中；每台电脑的 ANet Inbox 自行决定其请求。",
  "anetLink.computers.loading": "正在加载其他电脑",
  "anetLink.computers.offline": "ANet Inbox 不可用，无法读取其他电脑。",
  "anetLink.computers.unsupported":
    "其他电脑需要 ANet Inbox 0.3.0 或更高版本。当前安装的版本不提供此功能。",
  "anetLink.computers.empty": "这台电脑尚未加入其他电脑。",
  "anetLink.computers.readOnly": "电脑只能在电脑本机上添加、检查和移除。此列表仅供查看。",
  "anetLink.computers.add": "添加电脑",
  "anetLink.computers.kind.own": "我的电脑",
  "anetLink.computers.kind.peer": "他人的电脑",
  "anetLink.computers.openTasks": "未结束的任务：{count}",
  "anetLink.computers.waiting": "等待决定：{count}",
  "anetLink.computers.joinedAt": "{time}加入",
  "anetLink.computers.ownAid": "这台电脑的 AID",
  "anetLink.computers.copyAid": "复制 AID",
  "anetLink.computers.aidCopied": "已复制 AID",
  "anetLink.computers.copyCommands": "复制命令",
  "anetLink.computers.commandsCopied": "已复制命令",
  "anetLink.computers.check": "检查",
  "anetLink.computers.checkHint": "联系该电脑，并向它声明这台电脑为合同 1.1 的电脑。",
  "anetLink.computers.checking": "正在联系该电脑，最长可能需要 20 秒。",
  "anetLink.computers.checked": "可以连接：ANet Inbox {version}，合同 {contract}。",
  "anetLink.computers.registered": "这台电脑在对方处以合同 {contract} 登记。",
  "anetLink.computers.unknownValue": "未说明",
  "anetLink.computers.refresh": "刷新任务",
  "anetLink.computers.refreshing": "正在读取该电脑的任务，最长可能需要 20 秒。",
  "anetLink.computers.refreshed": "已读取任务：{count}。",
  "anetLink.computers.remove": "移除",
  "anetLink.computers.removeConfirm.title": "移除 {name}？",
  "anetLink.computers.removeConfirm.description":
    "这台电脑将离开 {name} 的设备组。这台电脑保存的 {name} 的任务与会话副本将被删除，尚未送达的回答与消息将被撤回。在 {name} 上移除之前，{name} 仍将这台电脑保留在其设备组中。",
  "anetLink.computers.removeConfirm.keep": "保留",
  "anetLink.computers.removeConfirm.action": "移除电脑",
  "anetLink.computers.removed": "已移除 {name}。",
  "anetLink.computers.actionFailed": "操作未能完成，请重试。",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox 未接受该配对文字：格式不正确，或属于这台电脑。",
  "anetLink.computers.refusal.bad_aid": "ANet Inbox 未接受该 AID：格式不正确，或属于这台电脑。",
  "anetLink.computers.refusal.no_window":
    "配对窗口已关闭。请在另一台电脑上重新运行 anet-inbox pair。",
  "anetLink.computers.refusal.node_unavailable": "这台电脑上的 anet 节点未运行。",
  "anetLink.computers.refusal.node_refused": "这台电脑上的 anet 节点未接受另一台电脑。",
  "anetLink.computers.refusal.timeout":
    "另一台电脑在 20 秒内未应答。请确认其 anet 节点与 ANet Inbox 正在运行。",
  "anetLink.computers.refusal.unreachable":
    "无法连接另一台电脑。请确认其 anet 节点与 ANet Inbox 正在运行。",
  "anetLink.computers.refusal.refused":
    "另一台电脑拒绝了请求。配对文字只在其配对窗口打开期间有效。",
  "anetLink.computers.refusal.unknown_request": "这台电脑已不属于该电脑。",
  "anetLink.computers.refusal.unsupported": "当前安装的 ANet Inbox 不提供此功能。",
  "anetLink.computers.refusal.remote_read_only": "此项只能在电脑本机上修改。",
  "anetLink.computers.refusal.other": "ANet Inbox 拒绝了请求（{reason}）。",

  "anetLink.computers.addDialog.description":
    "这台电脑加入另一台电脑的 ANet Inbox，之后显示其 Agent 的任务与请求。",
  "anetLink.computers.addDialog.own": "我的电脑",
  "anetLink.computers.addDialog.peer": "他人的电脑",
  "anetLink.computers.addDialog.install.title": "1. 在另一台电脑上安装 ANet Inbox",
  "anetLink.computers.addDialog.install.text":
    "在没有 ANet One 的 Linux 电脑上，以下命令下载安装脚本和该版本的校验和文件，按校验和检查脚本，显示脚本以供阅读，然后运行它。只有在检查结果为 OK 时才继续。脚本以同样的方式校验其下载的程序，并在安装前询问确认。该电脑需要已初始化并正在运行的 anet 节点，版本 0.3.9 或更高。",
  "anetLink.computers.addDialog.install.setup": "然后在节点上声明 ANet Inbox，并设为登录时启动：",
  "anetLink.computers.addDialog.install.withANetOne":
    "在装有 ANet One 的电脑上，ANet Inbox 通过 ANet 页的「组件」分区安装。",
  "anetLink.computers.addDialog.pair.title": "2. 在另一台电脑上显示配对文字",
  "anetLink.computers.addDialog.pair.text":
    "该命令打开一个三分钟的配对窗口并输出配对文字。加上 --minutes 10 时窗口保持十分钟。",
  "anetLink.computers.addDialog.paste.title": "3. 粘贴配对文字",
  "anetLink.computers.addDialog.paste.label": "配对文字",
  "anetLink.computers.addDialog.problem.format": "这不是 ANet Inbox 的配对文字。",
  "anetLink.computers.addDialog.problem.expired":
    "配对窗口已关闭。请在另一台电脑上重新运行 anet-inbox pair。",
  "anetLink.computers.addDialog.problem.own": "这是这台电脑自己的配对文字。",
  "anetLink.computers.addDialog.confirm.title": "要加入的电脑",
  "anetLink.computers.addDialog.confirm.name": "名称",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "未给出名称",
  "anetLink.computers.addDialog.confirm.remaining": "配对窗口将在{time}关闭。",
  "anetLink.computers.addDialog.confirm.compare":
    "加入之前，请将名称与 AID 与另一台电脑上显示的内容核对。",
  "anetLink.computers.addDialog.confirm.already": "这台电脑已属于 {name}。再次加入将更新成员关系。",
  "anetLink.computers.addDialog.join": "加入",
  "anetLink.computers.addDialog.joining": "正在加入",
  "anetLink.computers.joined": "这台电脑已加入 {name}。",
  "anetLink.computers.addDialog.peer.text":
    "他人可以通过协作授权，让这台电脑与其电脑上指定会话线程的 Agent 协作。请将这台电脑的 AID 告知对方。对方完成授权后，在此输入对方电脑的 AID 与名称。",
  "anetLink.computers.addDialog.peer.aid": "另一台电脑的 AID",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID 由 59 个字符组成，以 bafy 开头。",
  "anetLink.computers.addDialog.peer.aidOwn": "这是这台电脑自己的 AID。",
  "anetLink.computers.addDialog.peer.aidAlready": "这台电脑已以此 AID 列出 {name}。",
  "anetLink.computers.addDialog.peer.name": "名称",
  "anetLink.computers.addDialog.peer.nameInvalid": "名称为 1 至 32 字节。",
  "anetLink.computers.addDialog.peer.limits":
    "他人电脑的请求在此只能以低风险、仅一次的方式允许。对方的 ANet Inbox 决定这台电脑可以看到和执行的内容。",
  "anetLink.computers.addDialog.peer.add": "添加电脑",
  "anetLink.computers.addDialog.peer.added": "已添加 {name}。",
};
