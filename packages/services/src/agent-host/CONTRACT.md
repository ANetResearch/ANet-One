# agent-host

本机 Agent 协调器（`spec-base.md` 5.3、5.4，决定 D3、D5）。它只属于这台电脑：`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式创建它；状态存于 `<应用配置目录>/agent-host/coordinator.sqlite`（目录 0700、文件 0600，`node:sqlite`）。协调器不运行 Agent、不回答任何请求；会话状态只读 sessions-index，投递经 Host 的 v4 `sendText`。

- `IAgentHostService`（通道 `agent-host`，窗口只读）：
  - `getTaskActivity(session)` → `{ session, subtasks[{ session, working, notify }], workingSubtasks, mailbox{ queued, held }, queuedCreations }`。界面据 `workingSubtasks > 0` 在「进行中」下显示「等待子任务」。
  - `getComputerLoad()` → `{ workingAgents, maxWorkingAgents (8), maxWorkingSubtasksPerTask (4), queuedCreations }`。
  - `listComputers()` → `AgentHostComputer[]`：这台电脑（`thisComputer: true`、`available: true`、`acceptsWork: true`）与本人加入 Inbox 的其他电脑（`available: null`，在线状态 Inbox 尚未提供；`acceptsWork: false`，委托尚未提供）；协作者的电脑不列出；Inbox 不在时为空。
  - 事件 `onDidChange({ session? })`。
- `createAgentHostCoordinator(options)`（`node.ts`）：Host 内部对象，不经 RPC。端口 `deliver`（v4 `sendText`）、`readSessionDetail`（通知正文）、`readQueueLength`（收件人自己的队列）、`readTaskState`（任务列表中的归档与删除）、`inbox`（电脑）。`discardOwnerMessages(recipient)`：本人取消任务时（Inbox `inbound.ended`）丢弃合并窗口中的设备消息，任务路由在 stop 之前调用。
- 表：
  - `subscriptions`：`subscriber`、`target`（会话引用）、`events`（`finished`、`failed`、`needs_you`）、`last_notified_turn`（回合结束时目标的 `lastActivityAt`，只增不减：同一回合只通知一次，重启后也不重复）、`last_notified_request`（等待本人的请求只通知一次）、`bound_to_parent`（CreateSession 建立的子任务；任务树与工作上限据此计算）。
  - `mailbox`：`recipient`、`sender`（会话、设备、本人，或协调器自己 `host`：关于排队创建的说明，不含 Agent 正文）、`text`、`attachments`、`behaviour`（`join`、`after`；`interrupt` 只属于本人的「停止并发送」，不经信箱）、`ceiling`（入队时发件人的权限模式，之后不放宽）、`fingerprint`、`state`（`queued`、`delivering`、`held`、`delivered`）、`seq`、`at`。`delivered` 只为去重保留 10 分钟。
  - `creations`：超过工作上限、等待开始的创建（`creator`、`reason`、`at`）。只为重启后告诉创建者它们丢失了；创建本身不重放。
  - `task_links`：Inbox 任务到会话的映射（任务路由的 `taskLinks` 选项），Host 重启后 `sessionOfTask` 仍可用。
  - 不另建 `attention` 表：任务列表的 `unread_at`（只由本人有意的点击清除，比较并交换）与会话的 `lastOutcome`（`completed`、`error`、`interrupted`）已给出「完成 / 失败、未读」。
- 规则：
  - 信箱深度：每个收件人至多 100 条（信箱中未投递的行加收件人自己的会话队列）。超过时不入队，发件人得到一句说明。
  - 去重：同一请求的重试按自己的 id 识别（`retry`）。带键的消息（设备消息的 Inbox 消息 id、通知的回合）10 分钟内只接收一次。不带键的消息（会话之间）只在 5 秒内、或同一句话仍在等待投递时按正文去重：隔一会儿再说一次「继续」是新的指示。
  - 合并：通知与设备消息安静 2 秒后投递，从第一条起最多等 10 秒。一次输入只含一种来源：本人与设备的行一组（最先投递，带 `keepQueueAndSend`），每个会话作者各一组（带该会话的 `source`），协调器的说明一组；不同来源绝不合并，Agent 的正文不会被当作本人的输入。同一来源的多条列出每条的作者。SendToSession 的消息直接投递（每条有自己的 operation，WaitSessions 可以等待它），只经信箱登记、去重与深度检查。
  - 收件人工作时：`join` 以 guide 并入当前工作，下一步读到；`after` 排在当前一步之后。
  - 重启规则：不自动重放。打开数据库时 `queued` 与 `delivering` 的行改为 `held`；收件人下次运行时并入它的工作。投递被拒（例如收件人的队列因重启暂停、等待本人）同样改为 `held`；本人的消息被拒时另记一条警告。每个工作区的第一份 sessions-index 只建立基线，不推断任何回合刚结束（存储的摘要可能是崩溃前的旧结果）。
  - 停止：会话进入 `completedInterrupted`（本人 Stop、Stop and send，或 InterruptSession）后，会话与协调器写给它的行保留为 `held`，直到它再次工作；它排队的创建作废，它收到一条 `held` 的说明。归档的任务同样保留；任务列表明确删除的，行被删除。会话从 sessions-index 消失时，它排队的创建作废。
  - 通知正文：`<session-notice>`，标题、事件、最后回复（至多 4,000 字符）、错误（至多 2,000 字符）；等待本人的请求明确要求不要代答。
  - 回环保护：不能订阅自己或自己的祖先；每个会话至多跟随 200 个会话；由某个订阅者的通知启动的回合结束时不再通知它（至多记住 50 个回合）。
  - 工作上限（D5）：每个任务（根会话及其子任务）同时工作的子任务至多 4 个，这台电脑同时工作的 Agent 至多 8 个；超过时创建排队（至多 32 个，先到先得），创建者得到一句说明，开始时收到 `started` 通知。开始前复验创建者仍是未归档、未删除的任务、项目仍在；否则创建者收到 `not_started`。排队记在 `creations` 表中：Host 重启后不重放，创建者收到一条 `held` 的说明「lost when ANet One restarted」。
  - 保留期限：`held` 行 7 天；订阅与任务映射 30 天未更新即删除；任务映射至多 1,000 条；`delivered` 行只为去重保留 10 分钟。打开数据库时与之后每小时清理一次。
- 电脑：`resolveTargetComputer(computer)` 是唯一入口。缺省、`this computer`、这台电脑的名字或 AID 为这台电脑；其他电脑返回「尚未提供」（`OTHER_COMPUTERS_NOT_AVAILABLE`），不退回本机。
