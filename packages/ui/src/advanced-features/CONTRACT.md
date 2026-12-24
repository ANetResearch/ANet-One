# advanced-features

设置「高级功能」的四个开关（`@anet-one/shared` 的 `advancedFeatures.ts`）：编程工具（`codingTools`）、智能体详情（`agentDetails`）、自动化详情（`automationDetails`）、连接（`connections`）。开关只决定界面上显示什么；被隐藏的页面的设置继续生效，文件与文档预览始终可见。

- `useAdvancedFeatures()`：本窗口生效的四个开关（`resolveAdvancedFeatures`）。读本机 Host 的共享设置（base workspace services，从不读远端 workspace），与设置页共用同一份缓存，其他窗口改动后随主进程的 `SettingsChanged` 重读。编程工具始终随 store 的界面模式（`codingTools` 的镜像，跨窗口广播），与沿用 `useIsOfficeMode` 的界面不会不一致。设置已读到时用存储的值；`setting.json` 中没有 `advancedFeatures`（迁移尚未运行）时按界面模式给出存量安装的缺省值（`provisionalAdvancedFeatures`：编程工具随界面模式，其余三项开启），使今天可见的界面在迁移前不消失。首次读取完成之前用本机 localStorage 中的副本（`anet-one-advanced-features`，每次读到设置后写入），新开窗口不会短暂显示已隐藏的界面；没有副本时同样用存量安装的缺省值。没有 ServiceProvider 时用副本或缺省值。
- `useAdvancedFeature(name)`：一个开关，供界面开关判断使用。
- `migrateAdvancedFeatures(input)`：一次性迁移（纯函数）。已存的值优先并只做归一化，因此再次运行不改变任何值。否则：新装首次选择「日常」（预选）全部关闭；选择「编程」时编程工具、智能体详情、连接开启；存量安装界面模式为 `coding`，或没有界面模式但已完成引导，编程工具与智能体详情开启；界面模式为 `office`、`general` 或 `concise` 时只有智能体详情开启；两种存量情况下自动化详情按规则 A、连接按规则 C。
  - 规则 A（`automationRuleOf`）：动态工作流不是「关闭」，或存在由智能体创建或使用自定义 cron 的自动化。
  - 规则 C（`connectionsRuleOf`）：配置了 MCP 服务器、hook、命令、远程主机、数据同步、浏览器控制或电脑控制中的任何一项。
- `migrateSidebarView(stored, hasTaskGroups)`：侧栏视图的首次读取——`projects` 不变；`grouped` 在存在任务分组时不变，否则为 `state`；`timeline`、`unread`、缺省与未知值为 `state`。
- 类型：`AdvancedFeatures`、`AdvancedFeatureName`、`AdvancedFeaturesMigrationInput`、`ConnectionsConfiguration`、`AutomationConfiguration`、`FirstRunChoice`、`SidebarViewPreference`。
- `messages/`：十种界面语言的文案表，由 `i18n/locales` 展开并入。

不变量：

- 开关关闭时，受它控制的控件不出现，而不是停用；快捷键不做任何事。
- 只有桌面应用应能改变开关：手机 attachment 携带 `advancedFeatures` 的设置补丁由 Host 拒绝，这一拒绝由 ia-o4 加入（`dt:host/windowHostAttachmentRpcPolicy.ts`，判断用 `settingsPatchChangesAdvancedFeatures`）；在它合入之前补丁 schema 对任何 attachment 都接受这一项。
- 写入开关一律经 `useSettings().update`（或写入后调用 `platform.syncAppSettings(patch)`）：主进程见到 `settingsPatchChangesWindowSwitches(patch)` 时通知所有窗口重读设置，其他窗口的开关随之更新。
- 补丁总是四个开关的完整对象（整体替换）。
- `domain/` 只有纯函数；迁移所需的事实（界面模式、引导、配置）由调用方读取后传入。

ia-o4 加入的部分：

- `useUpdateAdvancedFeatures()`：写入四个开关（完整对象），先把 store 的界面模式设为编程工具的镜像，再经 `useSettings({ services: base }).update` 写入并通知所有窗口；写入失败时恢复原界面模式并抛出。设置页「高级功能」与 ⇧⌘U（菜单「Toggle coding tools」）都经它写入。
- `runAdvancedFeaturesMigration(deps)`：启动时的一次性迁移。已存开关时不写入，只移除旧键 `anet-one-interface-mode`；否则读旧键（仅此一次），只对存量安装读取规则 A 与 C 的事实，写入四个开关后才移除旧键——写入失败时旧键保留，下次启动再次运行。由 `onboarding/useAdvancedFeaturesStartup.ts` 在桌面窗口中调用（引导判定已知且引导不在显示时）；首次运行的选择由引导页直接写入。
- `AdvancedFeaturesSection`：设置 > 高级功能页面（说明、四个开关；`reveal` 给出被隐藏页面时显示“Turn on {switch} to show {page}.”并通过搜索目标把开关高亮 2 秒；非桌面窗口只读）。`ADVANCED_FEATURE_SEARCH_IDS` 是四个开关的搜索 id。
- `NotificationsSection`：设置 > 通知页面（显示通知与提示音是本窗口的开关；Needs you、其他电脑的请求与失败、失败的任务、本机发起任务的完成是共享设置；子任务不发通知）。
- `HiddenPageNotice`：上述提示行。
- `useSetCodingTools()`：快捷键 ⇧⌘U 与设置页头像菜单的「编程工具」（`CodingToolsMenuItem`）改变编程工具时使用。开关已存储时经 `useUpdateAdvancedFeatures` 写入完整对象，只改编程工具；尚未迁移时不写入，只设置本窗口的界面模式并把选择记为待定（`app/codingToolsChoice.ts`），由迁移写入时采用（`runAdvancedFeaturesMigration` 的 `readCodingToolsChoice`），规则 A 与 C 照常计算；非桌面窗口只改本窗口的界面模式。`codingToolsWriteOf` 是对应的纯判断。
- `CodingToolsMenuItem`：头像菜单中的「编程工具」勾选项，取代旧的界面模式子菜单；非桌面窗口只读。
