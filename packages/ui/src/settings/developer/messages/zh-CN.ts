/** 开发者模式与 设置 > 开发者 > 提示词（docs/anet/developer-mode.rst）。与 en-US.ts 的键一致。 */
export const developerMessagesZhCN: Record<string, string> = {
  "settings.sidebar.group.developer": "开发者",
  "settings.developer.indicator": "开发者模式",

  "settings.developer.mode.heading": "开发者模式",
  "settings.developer.mode.title": "开发者模式",
  "settings.developer.mode.description":
    "显示「设置 > 开发者 > 提示词」，可在其中查看和修改 ANet One 发送给模型的每一条提示词。保存的修改从下一次请求起生效。",
  "settings.developer.mode.off":
    "关闭后，提示词页面不再显示。已保存的提示词覆盖在恢复默认之前仍然有效。",
  "settings.developer.mode.openPrompts": "打开提示词",
  "settings.developer.mode.saveFailed": "无法更改开发者模式，请重试。",

  "settings.developer.enable.title": "开启开发者模式？",
  "settings.developer.enable.intro":
    "开发者模式允许修改指导 Agent 工作的提示词。继续之前，请考虑以下影响。",
  "settings.developer.enable.risk.safeguards":
    "修改后的提示词会改变 Agent 的行为，并可能移除其安全措施，包括权限相关的表述以及对不可信内容的标注。",
  "settings.developer.enable.risk.files":
    "提示词覆盖以纯文本文件保存在当前用户账户的个人目录中。以该用户身份运行的任何程序都可以修改这些文件，Agent 会遵循其内容。",
  "settings.developer.enable.risk.providers": "每次请求都会将提示词发送给已配置的模型提供方。",
  "settings.developer.enable.risk.audience": "开发者模式面向了解上述影响的人员。",
  "settings.developer.enable.confirm": "我已了解上述影响。",
  "settings.developer.enable.action": "开启开发者模式",
  "settings.developer.enable.cancel": "取消",

  "settings.developer.disable.title": "关闭开发者模式？",
  "settings.developer.disable.description":
    "提示词页面将不再显示。除非恢复全部默认，已保存的提示词覆盖仍然有效。",
  "settings.developer.disable.count": "{count, plural, other {已保存 # 个提示词覆盖。}}",
  "settings.developer.disable.restoreAll": "恢复全部默认",
  "settings.developer.disable.restoreAllHint":
    "删除所有已保存的提示词覆盖。Agent 从下一次请求起使用默认提示词。",
  "settings.developer.disable.action": "关闭开发者模式",
  "settings.developer.disable.cancel": "取消",
  "settings.developer.disable.restoreFailed":
    "开发者模式已关闭，但无法恢复默认。提示词覆盖仍然保留。",

  "settings.developer.prompts.title": "提示词",
  "settings.developer.prompts.intro":
    "此处列出 ANet One 发送给模型或写入模型上下文的每一条提示词。保存的修改作为覆盖文件存储，从下一次请求起生效。当覆盖集合发生变化时，会话会重新生成其保存的系统提示词。",
  "settings.developer.prompts.directory": "覆盖文件保存在 {path}。",
  "settings.developer.prompts.search": "搜索提示词",
  "settings.developer.prompts.empty": "没有与搜索匹配的提示词。",
  "settings.developer.prompts.loading": "正在加载提示词。",
  "settings.developer.prompts.loadFailed": "无法读取提示词。",
  "settings.developer.prompts.retry": "重试",
  "settings.developer.prompts.select": "选择一条提示词以查看。",
  "settings.developer.prompts.summary":
    "{count, plural, other {# 条提示词}}，{overrides, plural, other {# 个覆盖}}",

  "settings.developer.prompts.component.system": "系统提示词",
  "settings.developer.prompts.component.context": "上下文公告",
  "settings.developer.prompts.component.reminders": "提醒与通知",
  "settings.developer.prompts.component.subagents": "子代理",
  "settings.developer.prompts.component.workflows": "工作流",
  "settings.developer.prompts.component.tools": "工具说明",
  "settings.developer.prompts.component.compaction": "压缩与摘要",
  "settings.developer.prompts.component.memory": "记忆",
  "settings.developer.prompts.component.utility": "标题与生成文本",
  "settings.developer.prompts.component.desktop": "桌面与服务",
  "settings.developer.prompts.component.skills": "内置技能",

  "settings.developer.prompts.state.default": "默认",
  "settings.developer.prompts.state.overridden": "已覆盖",
  "settings.developer.prompts.state.earlier": "基于较早的默认",
  "settings.developer.prompts.state.unknownBase": "已覆盖，未记录所依据的默认",
  "settings.developer.prompts.state.notApplied": "未生效",
  "settings.developer.prompts.state.unsaved": "未保存的修改",
  "settings.developer.prompts.state.readOnly": "只读",

  "settings.developer.prompts.id": "标识",
  "settings.developer.prompts.usedIn": "使用位置",
  "settings.developer.prompts.placeholders": "占位符",
  "settings.developer.prompts.placeholdersNone": "此提示词没有占位符。",
  "settings.developer.prompts.placeholdersHint":
    "占位符写作 {example}，在生成提示词时替换为对应的值。覆盖必须包含此提示词的全部占位符，且不能包含其他占位符。",

  "settings.developer.prompts.notice.earlier":
    "此覆盖基于较早版本的默认保存，此后默认已发生变化。保留此覆盖之前，请先比较各个版本。",
  "settings.developer.prompts.notice.unknownBase":
    "此覆盖文件没有文件头，因此无法得知它所依据的默认。",
  "settings.developer.prompts.notice.notApplied":
    "此覆盖的占位符与提示词不一致，因此未生效。在更正之前使用默认文本。",

  "settings.developer.prompts.view.edit": "编辑",
  "settings.developer.prompts.view.diff": "与默认的差异",
  "settings.developer.prompts.view.default": "默认文本",
  "settings.developer.prompts.view.threeWay": "三方比较",
  "settings.developer.prompts.threeWay.defaultChanges": "编辑时的默认与当前默认的比较",
  "settings.developer.prompts.threeWay.overrideChanges": "编辑时的默认与覆盖的比较",
  "settings.developer.prompts.threeWay.current": "当前默认与覆盖的比较",
  "settings.developer.prompts.threeWay.unavailable":
    "未保留编辑时的默认，因此只能比较当前默认与覆盖。",
  "settings.developer.prompts.noChanges": "文本与默认相同。",
  "settings.developer.prompts.editor": "提示词文本",

  "settings.developer.prompts.missing": "缺少的占位符：{names}。",
  "settings.developer.prompts.unknown": "未知的占位符：{names}。",
  "settings.developer.prompts.invalid": "覆盖的占位符与提示词不一致，因此未保存。",

  "settings.developer.prompts.save": "保存",
  "settings.developer.prompts.discard": "放弃修改",
  "settings.developer.prompts.restore": "恢复默认",
  "settings.developer.prompts.saved": "已保存。修改从下一次请求起生效。",
  "settings.developer.prompts.savedDefault": "已保存。文本与默认相同，因此不保留覆盖。",
  "settings.developer.prompts.restored": "已恢复默认，从下一次请求起生效。",
  "settings.developer.prompts.saveFailed": "无法保存覆盖。",
  "settings.developer.prompts.restoreFailed": "无法恢复默认。",
  "settings.developer.prompts.restoreConfirm.title": "恢复默认文本？",
  "settings.developer.prompts.restoreConfirm.description":
    "此提示词已保存的覆盖将被删除。默认文本从下一次请求起生效。",
  "settings.developer.prompts.restoreConfirm.action": "恢复默认",
  "settings.developer.prompts.restoreConfirm.cancel": "取消",

  "settings.developer.prompts.exchange.export": "导出",
  "settings.developer.prompts.exchange.import": "导入",
  "settings.developer.prompts.exchange.exportNone": "至少有一条提示词与默认不同时，才可以导出。",
  "settings.developer.prompts.exchange.selected": "已选择 {selected} 项，共 {total} 项",
  "settings.developer.prompts.exchange.selectAll": "全选",
  "settings.developer.prompts.exchange.selectNone": "清除选择",
  "settings.developer.prompts.exchange.cancel": "取消",
  "settings.developer.prompts.exchange.close": "关闭",
  "settings.developer.prompts.exchange.developerModeOff": "仅在开发者模式开启时可以导出和导入。",
  "settings.developer.prompts.exchange.notDesktop": "仅可在 ANet One 的桌面窗口中导出和导入。",
  "settings.developer.prompts.exchange.invalidRequest":
    "无法处理该请求。请重新打开提示词页面后再试。",
  "settings.developer.prompts.export.title": "导出提示词覆盖",
  "settings.developer.prompts.export.description":
    "此处仅列出已保存文本与默认不同的提示词。文件包含每个所选覆盖的文本，并标明其编写时所基于的默认。不写入其他任何内容。",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, other {有 # 个覆盖因占位符与提示词不一致而未列出。}}",
  "settings.developer.prompts.export.action": "导出",
  "settings.developer.prompts.export.done":
    "已导出 {count, plural, other {# 个提示词覆盖}}，保存位置：{path}。",
  "settings.developer.prompts.export.nothing": "所选提示词均已不再与默认不同，未导出任何内容。",
  "settings.developer.prompts.export.failed": "无法导出提示词覆盖。",
  "settings.developer.prompts.import.title": "导入提示词覆盖",
  "settings.developer.prompts.import.description":
    "文件中的每个条目都列出了其效果。所选条目将替换相应提示词的已保存文本，并从下一次请求起生效。无法应用的条目不可选择。",
  "settings.developer.prompts.import.risk":
    "导入的提示词会改变告知 Agent 的内容，并可能移除其安全措施。请仅应用来源可信的文件。",
  "settings.developer.prompts.import.file": "文件：{name}",
  "settings.developer.prompts.import.application": "由 ANet One {version} 导出。",
  "settings.developer.prompts.import.exported": "导出时间：{date}。",
  "settings.developer.prompts.import.none": "此文件中没有可以应用的条目。",
  "settings.developer.prompts.import.state.change": "将更改当前提示词",
  "settings.developer.prompts.import.state.default": "与默认相同",
  "settings.developer.prompts.import.state.earlierDefault": "基于不同的默认编写",
  "settings.developer.prompts.import.state.same": "与当前文本相同",
  "settings.developer.prompts.import.state.unknownId": "未知标识",
  "settings.developer.prompts.import.state.duplicate": "标识重复",
  "settings.developer.prompts.import.state.placeholders": "占位符无效",
  "settings.developer.prompts.import.detail.default":
    "应用此条目将删除已保存的覆盖，改用默认文本。",
  "settings.developer.prompts.import.detail.earlierDefault":
    "此文本编写之后，该提示词的默认已发生变化。应用之前，请先比较各个版本。",
  "settings.developer.prompts.import.detail.same": "已保存的文本与此条目相同，无需应用。",
  "settings.developer.prompts.import.detail.unknownId":
    "此版本中没有使用此标识的提示词，该条目无法应用。",
  "settings.developer.prompts.import.detail.duplicate": "文件中有多个条目使用此标识，均无法应用。",
  "settings.developer.prompts.import.compare": "比较",
  "settings.developer.prompts.import.compareHide": "隐藏比较",
  "settings.developer.prompts.import.compare.current": "当前文本与导入文本的比较",
  "settings.developer.prompts.import.action": "应用所选条目",
  "settings.developer.prompts.import.failed": "无法应用所选条目。",
  "settings.developer.prompts.import.summary.title": "导入结果",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, other {已保存 # 个提示词覆盖。}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, other {有 # 个覆盖因导入的文本与默认相同而被删除。}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, other {有 # 个条目无法应用，相应的提示词未被更改。}}",
  "settings.developer.prompts.import.summary.next":
    "更改从下一次请求起生效。未选择的提示词未被更改。",
  "settings.developer.prompts.import.failure.unknown-prompt": "没有使用此标识的提示词。",
  "settings.developer.prompts.import.failure.duplicate": "请求中此标识出现了多次。",
  "settings.developer.prompts.import.failure.placeholders": "占位符与提示词不一致。",
  "settings.developer.prompts.import.failure.too-large": "文本超出覆盖文件的大小限制。",
  "settings.developer.prompts.import.failure.write-failed": "无法写入覆盖文件。",
  "settings.developer.prompts.import.error.title": "无法导入该文件",
  "settings.developer.prompts.import.error.not-a-file": "所选项目不是普通文件。",
  "settings.developer.prompts.import.error.read-failed": "无法读取该文件。",
  "settings.developer.prompts.import.error.too-large": "文件大于 {limit}。",
  "settings.developer.prompts.import.error.encoding": "文件不是 UTF-8 文本。",
  "settings.developer.prompts.import.error.not-json": "文件不是有效的 JSON。",
  "settings.developer.prompts.import.error.not-an-export":
    "该文件不是 ANet One 提示词覆盖的导出文件。",
  "settings.developer.prompts.import.error.unsupported-version":
    "该文件使用格式版本 {version}，此版本的 ANet One 无法读取。",
  "settings.developer.prompts.import.error.empty": "文件中不包含任何提示词。",
  "settings.developer.prompts.import.error.too-many-entries": "文件包含的条目超过 {limit} 个。",
  "settings.developer.prompts.import.error.malformed": "成员 {member} 缺失或无效。",

  "settings.developer.prompts.skills.intro":
    "内置技能是 Agent 在任务需要时加载的说明。此处以只读方式显示，提示词覆盖不会改变它们。",
  "settings.developer.prompts.skills.overrideNote":
    "放在 {path} 中的同名技能，会在 Agent 按名称请求时先于内置技能被找到。内置技能仍可通过其限定名称使用。",
  "settings.developer.prompts.skills.openFolder": "在文件夹中打开",
  "settings.developer.prompts.skills.openFailed": "无法打开文件夹。",
  "settings.developer.prompts.skills.noWorkspace":
    "内置技能按当前工作区列出。请打开一个工作区以列出它们。",
  "settings.developer.prompts.skills.empty": "未找到内置技能。",
  "settings.developer.prompts.skills.plugin": "插件",
  "settings.developer.prompts.skills.path": "文件",
  "settings.developer.prompts.skills.text": "技能文本",
};
