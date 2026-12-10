# anet-link

主导航「ANet」页（`specs/anet-inbox-link.md`）：本机 ANet Inbox 的连接状态、本人设备、待决请求（允许 / 拒绝）、与 Agent 的会话及消息框。

- `useANetInboxService()`：窗口 base attachment 上的 `IANetInboxService`；连接未声明该能力（远端 workspace、手机远控）时为 null，Shell 隐藏入口。
- `ANetPage({ service, active })`：页面。`active` 为工作区可见；窗口隐藏由页面经 Page Visibility 判断。
- `domain/`：纯函数——轮询档位与间隔（`polling.ts`）、应答归约（`state.ts`）、请求的操作与结果（`asks.ts`）、会话分组与接收方（`conversations.ts`）、设备类型与排序（`devices.ts`）。
- `app/useANetInbox.ts`：页面状态的唯一所有者。可见时轮询（面板 2 秒，设备与状态 10 秒；不可用时只每 10 秒查状态），隐藏即停；每类读取串行，旧应答按序号丢弃；回答期间停用该请求的按钮直到面板刷新。

不变量：

- Inbox 是数据的唯一所有者；页面只保存打开期间的最近应答，不写磁盘、设置或数据库。
- 离线（未安装、不支持、不应答）时清空数据，只显示说明与可用的操作（复制安装命令、再次检查），不留无效按钮。
- 允许高风险请求必须经确认对话框，回答带 `hold: true`；拒绝不需要确认。
- 状态以形状与文字表达，不只靠颜色。
