# anet-link

主导航「任务」目的地与「ANet」页（`specs/anet-inbox-link.md`）。任务目的地：本机与其他电脑上全部 Agent 的会话、任务与请求，右侧为所选会话的完整对话。ANet 页（ia-spec 2.8）：没有分页，一列（至多 880 px）依次为「本机」「电脑」「设备」「协作者」，页头有「配对设备」，行打开右侧的详情面板（窄窗口为整屏）；待决请求在「需要你」，路由、服务、组件与诊断在「设置 › ANet」。

- `useANetInboxService()`：窗口 base attachment 上的 `IANetInboxService`；手机远控得到 Host 的受限实例；连接未声明该能力（远端 workspace）时为 null，Shell 隐藏入口。
- `ANetTasksPage({ service, active, remoteControl, onOpenSession })`：任务目的地（主视图 `anet-tasks`，spec「Tasks destination」）。左侧列表按「等待您处理」「工作中」「最近」分组（`domain/taskList.ts`），不属于任何行的待决请求单独成行；右侧为会话（顶部待决请求、带轮次标题的精简记录、底部消息框）、任务或请求；容器宽度不足（`@3xl`）与手机上列表与详情分两级。方向键、Home、End 移动，Enter 打开。`onOpenSession(session)` 打开本机 ANet One 会话的对话（任务详情「打开对话」；手机远控不显示）。
- `requestANetTasksOpen(target?)`、`addANetTasksOpenListener(listener)`：打开任务目的地，可带要选中的会话或任务（深链，30 秒内有效）；`requestANetPageOpen("tasks")` 同样打开任务目的地。`useANetWaitingCount(service)`：导航入口徽标的等待请求数（启动时、面板变化信号时至多每 2 秒、每 30 秒读取面板；窗口隐藏时不读）。快捷键 `openTasks`（缺省 `CmdOrCtrl+Shift+t`）。
- `ANetPage({ service, active, remoteControl, sections })`：页面。`active` 为工作区可见；窗口隐藏由页面经 Page Visibility 判断。`remoteControl` 为手机远控：页面只读，没有「配对设备」「添加电脑」「添加协作者」与移除。`sections`（沿用的属性名，类型 `ANetPageExtensions`）是其他模块的输入：`localDevices`（`ANetPageLocalDevices`：`Reader` 读取本机核心的设备并以 `ANetLocalDeviceSummary` 交给页面，与 Inbox 的设备按设备 id 合并为一行；`renderDetail(id)` 为设备面板中本机核心的控件；`renderCardPairing` 为「配对设备」的 ANet Card 标签页，没有时只有 ANet Hi），以及 `setUp()`（「设置 ANet」：安装 ANet 与 ANet Inbox，成功为 true）。由 Shell 以 `anet-services` 的 `useANetLocalDevicesExtension` 与组件服务组成。
- 设置状态（ia-spec 2.8.4，`anetSetupStateOf`）：检查中显示一行；没有 Inbox（macOS、Linux）显示一句说明与「设置 ANet」，命令行在「命令行」折叠中；Windows 说明尚不可用；Inbox 不应答时页面保留最近的内容（本机、电脑、设备与协作者）并在顶部说明可能已过时，从未读到的分区显示一行中性的「ANet 未响应，暂时无法显示。」，不显示加载指示，也不显示空列表的句子。手机远控时页头下有一行「ANet 的更改须在电脑上进行。」。
- 「配对设备」（`ANetPairDialog`）：ANet Hi 经 `openPairing(10)` 得到配对文字，显示二维码、剩余分钟、「复制配对文字」与命令行；到期后为「显示新的配对码」；每 2 秒读设备列表，新的手机出现时显示「{name} 已配对。」（打开时读不到设备列表，则以显示配对码后的第一次读取为准）。Inbox 短暂不应答时对话框保持打开并说明这一点，只有本人能关闭它。拒绝原因以本地化的句子说明（`anetDetailRefusalMessageId`），从不显示 Inbox 的原因码或英文详情。配对码从不写入日志。
- 电脑面板：状态与版本、「在 {name} 上新建任务」（有 `addNewTaskOnListener` 的订阅者时交给它，否则为该电脑的 ANet 任务对话框）、「显示它的任务」（只在有 `addShowComputerTasksListener` 的订阅者时出现）、「接受来自 {name} 的子任务」（合同 1.3 的 `listOwnerComputers` 支持时出现，另一个人的电脑与手机远控没有）、检查、刷新、ID 与移除（一次确认）。「电脑」只列出 Inbox 设备中的 `desktop`，且不含这台电脑自己的 AID（与 Inbox 的 `Computers()` 一致）；登记方（`registrar`，Mac 上代为登记卡片的 ANet Local）既不在「电脑」也不在「设备」。详情面板在宽窗口位于页面右侧，在窄窗口为模态的整屏面板（焦点不离开面板）；关闭后焦点回到打开它的行。
- `requestANetPageOpen(section?)` 与 `addANetPageOpenListener(listener)`：打开 ANet 页并滚动到分区（`overview`、`computers`、`devices`、`collaborators`）；旧分区 id 按 ia-spec 2.8.5 转往别处（`domain/sections.ts` 的 `anetPageDestinationOf`）：`tasks` 为「需要你」，`routing` 为「设置 › ANet › 投递」（`anetDelivery`），`services`、`models` 为 `anetServices`，`components` 为 `anetComponents`，`data`、`diagnostics` 为 `anetDiagnostics`；`pair` 打开页面并打开「配对设备」（`anet-one://anet/pair`，ia-spec 2.12.2；页面经 `useANetPairRequest` 读取、`clearANetPairRequest` 清除，没有 Inbox、Inbox 不应答或手机远控时只打开页面），经 `requestANetSettingsOpen(page)` 与 `addANetSettingsOpenListener`；Shell 以 `useANetSettingsOpenHandler(enabled)` 打开设置。未知的 id 只打开页面。
- `ANetPermissionBridgeSetting`：设置中 ANet Inbox 的三个开关——权限桥（`anetInboxPermissionBridgeEnabled`）、本机会话的任务路由（`anetInboxTaskRoutingEnabled`）、其他 Agent 请求的系统通知（`anetInboxNotificationsEnabled`），缺省均开启——以及会话记录存储的上限（`anetInboxLogStoreLimitMb`，`ANetLogStoreSetting`：关闭、50、100（缺省）、250、500、1024 MB，用量与「清除已存储的记录」，(i) 说明存什么、存在哪里、不离开本机、Inbox 的会话记录开关依然有效）；写 base attachment 的设置；没有 Inbox 服务时不显示。
- `ANetMarkdown({ text, compact?, className?, testId? })`：来自 Agent 或其他电脑的文字以 Markdown 显示（spec「Markdown」）：聊天的 `MessageResponse` 静态模式加 `untrusted`——原始 HTML 显示为文字，链接只允许 http(s) 并在系统浏览器打开，远端图片从不加载（显示替代文字并链接到地址），代码块高亮，不画 Mermaid。
- `useANetPermissionAnswerNotices(service)`：设备经 Inbox 回答本机权限请求后，以一行提示说明哪台设备作出了什么决定。
- `useANetAttentionNotifications(service, platform, enabled)` 与 `handleANetNotificationClick(id)`：窗口没有焦点时，为其他 Agent 的新请求与失败的任务显示系统通知（内容只有 Agent、上游电脑名与至多 120 个字符的摘要；`domain/attention.ts`）；点击经 `requestANetRequestOpen` 打开任务目的地并选中请求所属的会话或任务（本机或其他电脑），不属于任何一项的请求选中它自己的行（`useANetPageFocus`）。Root 的通知点击先交给 `handleANetNotificationClick`。
- `ANetCopyButton({ value, copyLabelId, copiedLabelId, testId, compact? })`：复制一段文字（如安装命令）的按钮，复制后短暂显示已复制；`anet-services` 用它复制节点初始化给出的命令。
- `sources.ts`（第二个公开入口，叶子）：任务来源的轮询 hook（`useANetInbox`、`useANetTasks`、`useANetRemoteTasks`、`useANetSessions`、`useDocumentVisible`、`useNowSeconds`）、轮询间隔与请求规则（`isRequestOpen`、`waitingRequestCount`、`isOwnInboxAsk`、`rowClaims`、`taskListRowsOf`、`askPhaseOf` 等）。task-list 的 `ANetTaskSourcesProvider` 由此导入；`ANetTasksPage` 经 `@/task-list/index.js` 读取提供者，因此本文件不导出任何页面，也从不导入 task-list 或 `ui/` 下的文件，否则构成文件环。
- `domain/`：纯函数——轮询档位与间隔（`polling.ts`）、应答归约（`state.ts`）、请求的操作与结果（`asks.ts`，含手机远控的限制）、合同 1.1 回答表单的组成与校验（`answerForms.ts`，规则同 Inbox 的回答裁决）、任务的状态、排序与对话（`tasks.ts`）、路由策略的草稿、差异与校验（`routing.ts`）、会话分组与接收方（`conversations.ts`）、设备类型与排序、Inbox 与本机核心设备的合并（`devices.ts`）、权限桥回答说明（`permissionAnswers.ts`）、分区与旧分区 id 的去向（`sections.ts`）、ANet 页的电脑合并、状态词、设备可读内容、设置状态与配对剩余时间（`anetPage.ts`）、其他电脑的安装说明与配对文字检查（`computers.ts`）、其他电脑任务的合并列表、筛选与对话（`remoteTasks.ts`）、协作授权的表单与命令（`collaborators.ts`）、合同 1.2 的会话分组、状态、精简记录的分页与轮询规则、继续会话的说明（`sessions.ts`）、任务目的地的分组、徽标计数、通知与深链对应的行、键盘移动（`taskList.ts`）、远端链接的协议检查与代码围栏（`markdown.ts`）、会话记录存储设置的上限与大小文字（`logStore.ts`）。
- `app/useANetTasks.ts`：任务分区的状态。可见且已连接时每 4 秒读取未结束的任务、每 20 秒读取最近结束的任务；打开的任务详情每 3 秒刷新；关闭页面即丢弃。
- `app/useANetRemoteTasks.ts`：其他电脑的任务（Inbox 的镜像）。可见时每 10 秒读取未结束的、每 30 秒读取已结束的，收到面板变化信号（`onDidChangePanel`）立即重读；打开任务时先显示镜像，再经 Inbox 从那台电脑读取（至多约 20 秒，失败时保留镜像并说明原因）。
- `app/useANetComputers.ts`：「电脑」分区。列表每 10 秒读取；检查与刷新经 Inbox 联系那台电脑，结果只在页面打开期间保留。
- `app/useANetCollaborators.ts`：「协作者」分区。授权每 15 秒读取；表单在发送前按 Inbox 的规则检查（`domain/collaborators.ts`，规则由服务包的 `grantRequestProblems` 给出）。
- `app/useANetRouting.ts`：路由分区的状态。分区可见时读取策略；草稿只在页面打开期间存在；保存只发送改变的字段，恢复缺省前须确认。
- `app/useANetSessions.ts`：合同 1.2 的会话（`specs/anet-inbox-link.md`「Sessions」）。可见时读本机的会话（`sessions`，state `recent`）每 5 秒、本人其他电脑的每 30 秒（面板变化信号时至多每 10 秒一次；另一个人的电脑不读），不提供会话的 Inbox 5 分钟后再问；先显示会话记录存储中的副本（离线时保留并标明时间），实时读取到达后替换；打开的会话先显示存储的轮次，每 4 秒（其他电脑 10 秒）读 `session`，更早的轮次按 `before` 读；消息框给最新一轮发消息，`resumable` 时以 `resume: true` 在那台电脑上继续会话。任务列表据会话键把各轮归入会话行（`domain/sessions.ts` 的 `taskAreaRowsOf`）。
- `app/useANetTranscript.ts`：会话的精简记录。对话视图打开且窗口可见时：先显示存储的条目，再按 `after=last` 读其后的条目（至多 5 页，仍有更多时改读最新一页），无存储时读最新一页；滚到顶部时先从存储、再按 `before=first` 读更早的；会话 `working` 时每 3 秒（其他电脑 6 秒）按 `after=last` 读新的；工具条目展开时先实时读 `entry`（Inbox 或那台电脑不可达时改读存储），运行中读到的条目再次展开时重读，已结束的只读一次。读到的内容在页面打开期间保存在内存中（`ANetTranscriptCache`），Host 同时写入会话记录存储；Inbox 报告 `transcript_off` 时清除那台电脑的内容。
- `app/useANetComputerAccept.ts`：「接受来自 {name} 的子任务」。可见时每 30 秒读取 `listOwnerComputers`，经 `setAcceptWork` 修改（服务唯一的一对接受开关方法）；Inbox 不提供时 `supported` 为 false，开关不出现。电脑的最近联系在合同 1.3 的在场窗口（180 秒）内时，状态词为「已连接」。
- `app/useANetInbox.ts`：页面状态的唯一所有者（ANet 页以 `{ panel: false }` 不读面板）。可见时轮询（面板 2 秒，设备与状态 10 秒；不可用时只每 10 秒查状态），隐藏即停；每类读取串行，旧应答按序号丢弃；回答期间停用该请求的按钮直到面板刷新。

不变量：

- Inbox 是数据的唯一所有者；页面只保存打开期间的最近应答，自身不写磁盘或数据库。唯一的本机副本是 Host 的会话记录存储（服务包 `logStore.ts`），界面只经服务读取与清除。设置为三个开关（权限桥、任务路由、通知）与存储上限。
- 来自 Agent 或其他电脑的文字一律经 `ANetMarkdown` 显示，不另引入 Markdown 库，不解释原始 HTML，不加载远端图片，链接只开 http(s) 且只在系统浏览器中。
- 离线（未安装、不支持）时只显示设置说明与可用的操作（设置 ANet、再次检查），不留无效按钮；Inbox 不应答时 ANet 页保留最近的内容（只在内存中），顶部说明可能已过时，修改操作不提供。
- 允许高风险请求必须经确认对话框，回答带 `hold: true`；拒绝不需要确认。手机远控不提供高风险请求的允许操作（含问题、多选与自由文本），不提供「本任务内允许」；Host 的受限实例另行拒绝此类回答。
- 手机远控上「路由」分区只读（Host 的受限实例拒绝修改）；任务的消息与取消照常可用。
- 手机远控上「电脑」与「协作者」分区只读：不提供添加、检查、移除电脑与创建、撤销授权（Host 的受限实例以 `remote_read_only` 拒绝）；其他电脑的任务照常可读、可回答、可发消息与取消。
- 另一个人的电脑的请求只能允许低风险的，且只一次；其他只提供拒绝并说明原因（`describeAsk` 的 `peer`）。
- 「在此会话中允许」（范围 `session`）只在电脑本身、请求列出该范围且风险至多为中时提供；手机远控与另一个人的电脑不提供。
- 界面只在本人打开对话视图时实时读取精简记录。合同 1.2 的「Device behaviour」原本只在前台读取精简记录；本人明确要求桌面支持异步拉取沟通日志（「支持异步拉取沟通日志」），所以开启了会话记录存储的桌面由 Host 在文档所述的计划内后台同步（`logSync.ts`），且只限 Inbox 对本设备开放的记录；手机（ANet Hi 与手机远控）仍从不在后台唤醒中读取精简记录。Inbox 的 transcripts 开关关闭时只显示一行说明与开启的命令。
- 来自 Agent 或其他电脑的文字不画公式（KaTeX）、不画 Mermaid；`ANetMarkdown` 的框裁剪其内容并自成层叠上下文，文字不能画到框外，盖住风险标签、命令、来源或回答选项。
- 其中的不可见字符与方向控制符（`invisibleSegments` in `components/ai-elements/message.tsx`）一律显示为代码，不能重排或隐藏文字：Markdown 中由 rehype 步骤处理，纯文字处（请求的命令、标题与来源、回答选项、会话与任务标题、工具名与标签、里程碑、事件行）经 `ANetVisibleText` 显示，命令含有它们时在命令下方说明；系统通知写为 `⟨U+202E⟩`。
- 手机远控上会话记录存储的设置只读：上限与清除都会删除保存的记录，Host 拒绝手机改变 `anetInboxLogStoreLimitMb`（`log-store.read-only`）与 `clearLogStore`（`remote_read_only`）。
- Inbox 0.2.0 不提供其他电脑与协作授权：相应分区说明已安装的 Inbox 不提供，其余不变。
- 状态以形状与文字表达，不只靠颜色。
