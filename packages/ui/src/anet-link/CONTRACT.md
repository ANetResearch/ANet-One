# anet-link

主导航「ANet」页（`specs/anet-inbox-link.md`）：本机 ANet Inbox 的连接状态、本人设备、待决请求（合同 1.1 的全部回答表单）、全部 Agent 的任务、与 Agent 的会话及消息框；「路由」分区编辑本人的路由开关。

- `useANetInboxService()`：窗口 base attachment 上的 `IANetInboxService`；手机远控得到 Host 的受限实例；连接未声明该能力（远端 workspace）时为 null，Shell 隐藏入口。
- `ANetPage({ service, active, remoteControl, sections, onOpenSession })`：页面。`onOpenSession(session)` 打开本机 ANet One 会话的对话（任务详情「打开对话」，仅任务路由为本机会话建立的任务；手机远控不显示）。`active` 为工作区可见；窗口隐藏由页面经 Page Visibility 判断。`remoteControl` 为手机远控：高风险请求只提供「拒绝」，并说明可在电脑本机或配对设备上允许。`sections` 是概览之后的分区（扩展点，`ANetPageSection`：`id`、`label`、`render(active)`）；有分区时页面以分区切换显示，概览内容不变，只有当前分区读取数据。服务与模型由 `anet-services` 提供（`specs/anet-local-core-link.md`），组件分区（`anet-components`）由 Shell 按同样方式追加在模型之后。
- `requestANetPageOpen(section?)` 与 `addANetPageOpenListener(listener)`：打开 ANet 页，可指定分区（深链、组件提示）；Shell 订阅请求并切换主视图。所选分区保存在本窗口内存中（`app/anetPageNavigation.ts`），离开本页再回来时保持，不写磁盘或设置；本窗口没有所选分区时显示概览（`domain/sections.ts`）。
- `ANetPermissionBridgeSetting`：设置中 ANet Inbox 的三个开关——权限桥（`anetInboxPermissionBridgeEnabled`）、本机会话的任务路由（`anetInboxTaskRoutingEnabled`）、其他 Agent 请求的系统通知（`anetInboxNotificationsEnabled`），缺省均开启，写 base attachment 的设置；没有 Inbox 服务时不显示。
- `useANetPermissionAnswerNotices(service)`：设备经 Inbox 回答本机权限请求后，以一行提示说明哪台设备作出了什么决定。
- `useANetAttentionNotifications(service, platform, enabled)` 与 `handleANetNotificationClick(id)`：窗口没有焦点时，为其他 Agent 的新请求与失败的任务显示系统通知（内容只有 Agent、上游电脑名与至多 120 个字符的摘要；`domain/attention.ts`）；点击经 `requestANetRequestOpen` 打开 ANet 页概览，属于任务的请求打开该任务的详情，其他请求在待决请求中滚动到可见处（`useANetPageFocus`）。Root 的通知点击先交给 `handleANetNotificationClick`。
- `ANetCopyButton({ value, copyLabelId, copiedLabelId, testId, compact? })`：复制一段文字（如安装命令）的按钮，复制后短暂显示已复制；`anet-services` 用它复制节点初始化给出的命令。
- `domain/`：纯函数——轮询档位与间隔（`polling.ts`）、应答归约（`state.ts`）、请求的操作与结果（`asks.ts`，含手机远控的限制）、合同 1.1 回答表单的组成与校验（`answerForms.ts`，规则同 Inbox 的回答裁决）、任务的状态、排序与对话（`tasks.ts`）、路由策略的草稿、差异与校验（`routing.ts`）、会话分组与接收方（`conversations.ts`）、设备类型与排序（`devices.ts`）、权限桥回答说明（`permissionAnswers.ts`）、分区选择（`sections.ts`）。
- `app/useANetTasks.ts`：任务分区的状态。可见且已连接时每 4 秒读取未结束的任务、每 20 秒读取最近结束的任务；打开的任务详情每 3 秒刷新；关闭页面即丢弃。
- `app/useANetRouting.ts`：路由分区的状态。分区可见时读取策略；草稿只在页面打开期间存在；保存只发送改变的字段，恢复缺省前须确认。
- `app/useANetInbox.ts`：页面状态的唯一所有者。可见时轮询（面板 2 秒，设备与状态 10 秒；不可用时只每 10 秒查状态），隐藏即停；每类读取串行，旧应答按序号丢弃；回答期间停用该请求的按钮直到面板刷新。

不变量：

- Inbox 是数据的唯一所有者；页面只保存打开期间的最近应答，不写磁盘或数据库。设置只有三个开关（权限桥、任务路由、通知）。
- 离线（未安装、不支持、不应答）时清空数据，只显示说明与可用的操作（复制安装命令、再次检查），不留无效按钮。
- 允许高风险请求必须经确认对话框，回答带 `hold: true`；拒绝不需要确认。手机远控不提供高风险请求的允许操作（含问题、多选与自由文本），不提供「本任务内允许」；Host 的受限实例另行拒绝此类回答。
- 手机远控上「路由」分区只读（Host 的受限实例拒绝修改）；任务的消息与取消照常可用。
- 状态以形状与文字表达，不只靠颜色。
