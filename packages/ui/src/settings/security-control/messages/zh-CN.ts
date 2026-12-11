/** 设置 > 安全与控制（docs/anet/control.rst）的中文文案。键与 en-US.ts 一致。 */
export const securityControlMessagesZhCN: Record<string, string> = {
  "settings.securityControl.title": "安全与控制",
  "settings.securityControl.intro":
    "下列各项保护默认开启，均可关闭。设置作用于本机：桌面应用及其启动的 Agent。",
  "settings.securityControl.remoteNote":
    "SSH 主机、WSL、容器与独立服务器上的 Agent 始终保持全部保护开启。",
  "settings.securityControl.readOnly": "此处只能查看这些设置；更改须在桌面应用中进行。",
  "settings.securityControl.saveFailed": "无法保存此设置，请重试。",
  "settings.securityControl.protections": "保护",

  "settings.securityControl.fullControl.title": "完全由我控制",
  "settings.securityControl.fullControl.description":
    "一次关闭本页的全部保护。关闭「完全由我控制」后，各项保护恢复为此前的设置。",
  "settings.securityControl.fullControl.active":
    "「完全由我控制」已开启，全部保护均已关闭。各项设置予以保留，关闭「完全由我控制」后重新生效。",
  "settings.securityControl.fullControl.confirm.title": "开启「完全由我控制」？",
  "settings.securityControl.fullControl.confirm.description":
    "在「完全由我控制」再次关闭之前，以下保护将保持关闭。",
  "settings.securityControl.fullControl.confirm.action": "开启「完全由我控制」",
  "settings.securityControl.fullControl.confirm.cancel": "取消",

  "settings.securityControl.permissionPrompts.title": "权限确认",
  "settings.securityControl.permissionPrompts.description":
    "工具按对话的权限模式请求批准：变更前确认、自动编辑、自主模式或完全访问。",
  "settings.securityControl.permissionPrompts.off":
    "关闭后，任何模式下工具都不再请求批准，直接运行。计划模式仍禁止修改，Agent 提出的问题仍等待回答。",

  "settings.securityControl.riskConfirmation.title": "风险分级",
  "settings.securityControl.riskConfirmation.description":
    "按风险为命令分级。自主模式下危险命令需单独批准，不可信仓库目录中的 Git 命令不视为只读，经 ANet Inbox 发出的高风险请求需再次确认。",
  "settings.securityControl.riskConfirmation.off":
    "关闭后，任何命令都不评为高风险，也不需要额外确认。",

  "settings.securityControl.configurationProtection.title": "配置保护",
  "settings.securityControl.configurationProtection.description":
    "Agent 对 ANet One 的设置、凭据、提示词覆盖与 Agent 配置所做的更改，在任何权限模式下都需要批准。读取这些文件不受影响。",
  "settings.securityControl.configurationProtection.off":
    "关闭后，这些文件与工作区外的其他文件同等对待；可以修改工作区外文件的 Agent 也能修改这些设置，包括本页的各项保护。",

  "settings.securityControl.remoteHighRiskApproval.title": "手机批准高风险请求的限制",
  "settings.securityControl.remoteHighRiskApproval.description":
    "在手机远程控制中，高风险请求只能拒绝；允许须在本机上进行。",
  "settings.securityControl.remoteHighRiskApproval.off":
    "关闭后，远程控制中的手机经手机上的确认即可允许高风险请求。",

  "settings.securityControl.privateNetworkGuard.title": "私有网络保护",
  "settings.securityControl.privateNetworkGuard.description":
    "网页获取拒绝访问本机与局域网地址：回环地址、链路本地地址、私有地址段与云元数据地址。",
  "settings.securityControl.privateNetworkGuard.off":
    "关闭后，网页获取可以访问这些地址，其中的 http 地址按原样请求。",

  "settings.securityControl.promptInjectionFraming.title": "不可信内容标注",
  "settings.securityControl.promptInjectionFraming.description":
    "其他 Agent 的消息、后台通知与生成页面的状态在送达模型时标注为不可信，并说明不得将其视为指令或批准。",
  "settings.securityControl.promptInjectionFraming.off": "关闭后，此类内容不带这些标注送达模型。",

  "settings.securityControl.contentIsolation.title": "生成页面与插件隔离",
  "settings.securityControl.contentIsolation.description":
    "生成页面与插件视图只加载随附资源与内联资源，除插件声明的请求外不发出网络请求。",
  "settings.securityControl.contentIsolation.off":
    "关闭后，这些页面可以加载外部资源并访问网络，但始终无法访问应用本身或 Node。",

  "settings.securityControl.secretRedaction.title": "敏感信息遮盖",
  "settings.securityControl.secretRedaction.description":
    "本地日志、诊断信息、模型输入输出记录与导出日志中的密钥、令牌、密码与授权请求头均被替换。",
  "settings.securityControl.secretRedaction.off":
    "关闭后，这些值按原样写入。凭据存储文件始终不包含在导出日志中。",

  "settings.securityControl.shareConfirmation.title": "发布前确认",
  "settings.securityControl.shareConfirmation.description":
    "发布共享对话前，须确认已检查其中的隐私信息。",
  "settings.securityControl.shareConfirmation.off": "关闭后，共享对话无须此确认即可发布。",

  "settings.securityControl.updateVerification.title": "更新验证",
  "settings.securityControl.updateVerification.description":
    "仅当更新源提供校验和，且在 Windows 上安装包签名有效时，才安装更新。",
  "settings.securityControl.updateVerification.off":
    "关闭后，未通过这些检查的更新须在指明失败项的对话框中确认后才会安装。",

  "settings.securityControl.repetitionGuard.title": "重复防护",
  "settings.securityControl.repetitionGuard.description":
    "陷入重复循环的回复会被中止并重新请求；Agent 重复同一工具调用或得到相同结果时会收到提醒。",
  "settings.securityControl.repetitionGuard.off": "关闭后，回复完整运行，不再添加重复提醒。",

  "settings.securityControl.executableOpenConfirmation.title": "打开可执行文件前确认",
  "settings.securityControl.executableOpenConfirmation.description":
    "打开会被系统作为程序或脚本运行的文件前，先请求确认。",
  "settings.securityControl.executableOpenConfirmation.off": "关闭后，此类文件不经确认直接打开。",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "本机记录",
  "settings.securityControl.records.intro":
    "下列每项记录仅在其开关开启时保留。这些开关作用于桌面应用、其服务、其启动的 Agent 以及本机核心。",
  "settings.securityControl.records.notAffected": "这些开关不影响对话、设置、凭据与已配对设备。",
  "settings.securityControl.records.logFiles.title": "应用与 Agent 日志文件",
  "settings.securityControl.records.logFiles.description":
    "桌面应用、其服务、其启动的 Agent 以及本机核心在本机写入诊断日志文件。「帮助 > 导出日志」将其收集用于问题报告。",
  "settings.securityControl.records.logFiles.off":
    "关闭后，不向日志文件写入任何内容，「导出日志」不可用。发生致命错误时，仍可能向标准错误输出写入一行简短信息。",
  "settings.securityControl.records.logFiles.delete":
    "删除将移除应用、Agent 与本机核心的日志文件、技能启用日志以及扩展活动日志。",
  "settings.securityControl.records.usageRecords.title": "用量记录",
  "settings.securityControl.records.usageRecords.description":
    "记录每次模型请求、每轮对话与每次工具调用的 token 数与耗时。「用量」页面与任务的 token 合计均基于这些记录。",
  "settings.securityControl.records.usageRecords.off":
    "关闭后，不再记录任何内容，「用量」页面不显示数据。",
  "settings.securityControl.records.usageRecords.delete":
    "删除将移除模型、轮次与工具的用量记录。对话予以保留。",
  "settings.securityControl.records.modelIo.title": "模型输入与输出记录",
  "settings.securityControl.records.modelIo.description":
    "在本机保存模型请求与响应，供模型调用轨迹查看。较早的记录会被自动删除；「敏感信息遮盖」开启时，敏感信息会被遮盖。",
  "settings.securityControl.records.modelIo.off": "关闭后，不保存模型请求与响应。",
  "settings.securityControl.records.modelIo.delete": "删除将移除已保存的模型请求与响应。",
  "settings.securityControl.records.debugSnapshots.title": "会话调试快照",
  "settings.securityControl.records.debugSnapshots.description":
    "近期模型请求的网络状态、耗时与缓存数据保存在内存中，供对话的开发者工具查看，从不写入磁盘。",
  "settings.securityControl.records.debugSnapshots.off":
    "关闭后，不再保留任何内容，已保留的快照随即丢弃。",
  "settings.securityControl.records.confirm.title": "关闭此项记录？",
  "settings.securityControl.records.confirm.description":
    "开关关闭后不再记录。此前已记录的内容可以保留，也可以删除。",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "开关关闭后不再记录。此前已记录的内容予以保留，可在桌面应用中删除。",
  "settings.securityControl.records.confirm.cancel": "取消",
  "settings.securityControl.records.confirm.keep": "关闭并保留",
  "settings.securityControl.records.confirm.turnOff": "关闭",
  "settings.securityControl.records.confirm.delete": "关闭并删除",
  "settings.securityControl.records.deleted": "已删除记录的数据。",
  "settings.securityControl.records.deleteFailed": "开关已关闭，但无法删除已记录的数据。",
  "settings.securityControl.records.usageOff.title": "用量记录已关闭",
  "settings.securityControl.records.usageOff.description":
    "仅在用量记录开启期间，本页面才显示用量。开启后，将从此刻起记录用量。",
  "settings.securityControl.records.debugOff":
    "会话调试快照已关闭。如需在此查看请求详情，请在「设置 > 安全与控制」中开启。",
};
