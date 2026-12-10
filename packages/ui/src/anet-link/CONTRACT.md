# anet-link

主导航「ANet」页（`specs/anet-inbox-link.md`）：本机 ANet Inbox 的连接状态、本人设备、待决请求（允许 / 拒绝）、与 Agent 的会话及消息框。

- `useANetInboxService()`：窗口 base attachment 上的 `IANetInboxService`；手机远控得到 Host 的受限实例；连接未声明该能力（远端 workspace）时为 null，Shell 隐藏入口。
- `ANetPage({ service, active, remoteControl })`：页面。`active` 为工作区可见；窗口隐藏由页面经 Page Visibility 判断。`remoteControl` 为手机远控：高风险请求只提供「拒绝」，并说明可在电脑本机或配对设备上允许。
- `ANetPermissionBridgeSetting`：设置「经 ANet Inbox 将权限请求发送到您的设备」（`anetInboxPermissionBridgeEnabled`，缺省开启），写 base attachment 的设置；没有 Inbox 服务时不显示。
- `useANetPermissionAnswerNotices(service)`：设备经 Inbox 回答本机权限请求后，以一行提示说明哪台设备作出了什么决定。
- `domain/`：纯函数——轮询档位与间隔（`polling.ts`）、应答归约（`state.ts`）、请求的操作与结果（`asks.ts`，含手机远控的限制）、会话分组与接收方（`conversations.ts`）、设备类型与排序（`devices.ts`）、权限桥回答说明（`permissionAnswers.ts`）。
- `app/useANetInbox.ts`：页面状态的唯一所有者。可见时轮询（面板 2 秒，设备与状态 10 秒；不可用时只每 10 秒查状态），隐藏即停；每类读取串行，旧应答按序号丢弃；回答期间停用该请求的按钮直到面板刷新。

不变量：

- Inbox 是数据的唯一所有者；页面只保存打开期间的最近应答，不写磁盘或数据库。唯一的设置是权限桥开关。
- 离线（未安装、不支持、不应答）时清空数据，只显示说明与可用的操作（复制安装命令、再次检查），不留无效按钮。
- 允许高风险请求必须经确认对话框，回答带 `hold: true`；拒绝不需要确认。手机远控不提供高风险请求的允许操作；Host 的受限实例另行拒绝此类回答。
- 状态以形状与文字表达，不只靠颜色。
