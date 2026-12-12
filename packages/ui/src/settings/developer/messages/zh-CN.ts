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
