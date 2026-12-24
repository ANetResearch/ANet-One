# agent-host

本机 Agent 协调器（`spec-base.md` 5.3、5.4，决定 D3、D5）。它只属于这台电脑：`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式创建它；状态存于 `<应用配置目录>/agent-host/coordinator.sqlite`（目录 0700、文件 0600，`node:sqlite`）。协调器不运行 Agent、不回答任何请求；会话状态只读 sessions-index，投递经 Host 的 v4 `sendText`。

- `IAgentHostService`（通道 `agent-host`，窗口只读）：
  - `getTaskActivity(session)` → `{ session, subtasks[{ session, working, notify }], workingSubtasks, mailbox{ queued, held }, queuedCreations }`。界面据 `workingSubtasks > 0` 在「进行中」下显示「等待子任务」。
  - `getComputerLoad()` → `{ workingAgents, maxWorkingAgents (8), maxWorkingSubtasksPerTask (4), queuedCreations }`。
  - `listComputers()` → `AgentHostComputer[]`：这台电脑（`thisComputer: true`、`available: true`、`acceptsWork: true`）与本人的其他电脑（本人加入 Inbox 的电脑与 Inbox 0.4 `GET /v1/computers` 的电脑；`available: null`，在线状态 Inbox 尚未提供；`acceptsWork`：现在能把子任务交给它，即这台电脑与 Inbox 的链接就绪（`getOneStatus` 的 `active` 与 `delegate`）且那台电脑能接收（Inbox 的 `takes`）；那台电脑上为这台电脑设的开关在这里看不到，发出时才检查；Inbox 早于 0.4 时为 false）；协作者的电脑不列出；Inbox 不在时为空。`getTaskActivity` 的 `subtasks` 包括交给其他电脑的子任务（引用带 `computer`，`workspacePath` 为空，`sessionId` 为子任务 id；未结束时 `working: true`）。
  - 事件 `onDidChange({ session? })`。
- `createAgentHostCoordinator(options)`（`node.ts`）：Host 内部对象，不经 RPC。端口 `deliver`（v4 `sendText`）、`readSessionDetail`（通知正文）、`readQueueLength`（收件人自己的队列）、`readTaskState`（任务列表中的归档与删除）、`inbox`（电脑）。`discardOwnerMessages(recipient)`：本人取消任务时（Inbox `inbound.ended`）丢弃合并窗口中的设备消息，任务路由在 stop 之前调用。
- 表：
  - `subscriptions`：`subscriber`、`target`（会话引用）、`events`（`finished`、`failed`、`needs_you`）、`last_notified_turn`（回合结束时目标的 `lastActivityAt`，只增不减：同一回合只通知一次，重启后也不重复）、`last_notified_request`（等待本人的请求只通知一次）、`bound_to_parent`（CreateSession 建立的子任务；任务树与工作上限据此计算）。
  - `mailbox`：`recipient`、`sender`（会话、设备、本人，或协调器自己 `host`：关于排队创建的说明，不含 Agent 正文）、`text`、`attachments`、`behaviour`（`join`、`after`；`interrupt` 只属于本人的「停止并发送」，不经信箱）、`ceiling`（入队时发件人的权限模式，之后不放宽）、`fingerprint`、`state`（`queued`、`delivering`、`held`、`delivered`）、`seq`、`at`。`delivered` 只为去重保留 10 分钟。
  - `creations`：超过工作上限、等待开始的创建（`creator`、`reason`、`at`）。只为重启后告诉创建者它们丢失了；创建本身不重放。
  - `delegations`（`delegations.ts`）：交给本人另一台电脑的子任务（`id`、`creator`、`computer` AID 与名字、`title`、`state`：`pending`（发出之前写下，Inbox 尚未确认）、`sent`、`accepted`、`refused`、`done`、`failed`、`cancelled`、`unstarted`，`step` 已告诉创建者的最近进展、`remote_task`、`notify`）。父子关系与通知仍是 `subscriptions`：subscriber 为创建者，target 为 `delegationRef`（`{ computer, workspacePath: "", sessionId: id }`，`bound_to_parent`）。结束的保留 7 天，未结束的 30 天。
  - `delegated_sessions`：继承了「运行着另一台电脑委托来的工作」的会话（这类会话经 ForkSession 的分叉与经 CreateSession 的子会话），一跳规则据此拒绝再委托；30 天未更新的删除，至多 1,000 条。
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
- 电脑：`resolveTargetComputer(computer)` 是唯一入口。缺省、`this computer`、这台电脑的名字或 AID 为这台电脑；本人的另一台电脑（Inbox 0.4 的电脑列表中按 AID 或名字，且 `takes`）为 `remote`；Inbox 不在（`OTHER_COMPUTERS_NOT_AVAILABLE`）、Inbox 不支持这个系统（`OTHER_COMPUTERS_UNSUPPORTED_PLATFORM`）、Inbox 早于 0.4（`OTHER_COMPUTERS_NEED_NEWER_INBOX`）、名字不认识、这台电脑与 Inbox 的链接未运行（任务路由关闭或 Inbox 尚未接受，`OTHER_COMPUTERS_LINK_INACTIVE`）、本机 Inbox 不提供委托（`OTHER_COMPUTERS_NO_DELEGATE`）或那台电脑不接收子任务时返回 `unavailable` 并说明原因，不退回本机。这台电脑自己的原因先于那台电脑的能力，原因不推给另一台电脑；发出时本机链接的 `not_supported` 也按本机原因说明（`link_inactive`、`no_delegate`）。
- 委托（spec-base 6.6，`delegations.ts`）：`delegateCreation({ creator, computer, id, title, brief, notify, stillWanted? })` 由 App 位置的 CreateSession(computer) 调用（`app-control/remoteCreation.ts`）。规则：
  - 一跳：创建者或它所在任务的根运行着另一台电脑委托来的工作（Inbox 的 `getWorkOrigin` 为 `computer`，或记在 `delegated_sessions` 中）时拒绝（`one_hop`）；Inbox 也在发送方与接收方各检查一次。
  - 工作上限（D5）：未结束的子任务算作创建者任务的工作中子任务（每个任务至多 4 个）；不占这台电脑的 Agent 名额（至多 8 个只算本机）。超过时排队（与本机创建同一队列，先到先得），开始时发出并告诉创建者；发出前复验创建者仍是未归档的任务。
  - 经 Inbox 服务的 `delegateTask` 发出；id 由创建命令派生，同一请求的重试只发送一次。发出之前写下子任务（`pending`）与订阅：Inbox 拒绝时删去；Inbox 没有回答时保留，回答模型「结果未知，不要在本机重做，用 retryOf 重试」，同一请求的重试（即使 Inbox 暂时不在，按已知的子任务找到电脑）再发一次，Inbox 按 id 只记一次；之后的事件或读取确认它。Inbox 连续 3 次回答不知道一个未结束的子任务时把它结束：从未确认的为 `unstarted`（`not_recorded`），确认过的为 `failed`（`lost`），各通知一次。项目与角色不发送（那台电脑的键，这台电脑看不到），那台电脑在它的 ANet Tasks 文件夹中运行，不带这台电脑的项目与文件；模型看到的 `computer` 说明与回答都这样说，排队的子任务发出前只复验创建者，不复验本机项目。
  - 通知：变化来自 `onDidChangeDelegation`（有未结束的子任务时监听），并每 60 秒读一次未结束的子任务（补上 Host 关闭期间结束的）。`accepted` 与进展（`step`）只在创建者工作时并入（join），空闲时为 `held`，只留最新一条；结束（`done`、`failed`、`cancelled`、`refused`、`unstarted`）先写入信箱（`held`），写入成功后经订阅以 `last_notified_turn` 认领，再改为 `queued`，恰好通知一次并唤醒创建者；信箱已满时子任务保持未结束，下一次读取再试。结束时按信箱查询去掉这个子任务尚未投递的进展（包括重启前留下的）。进展的行在投递时不唤醒空闲的创建者（创建者在合并窗口内停下时改为 `held`）。排队的子任务被协调器取消（创建者被停止或删除）后，同一请求的重试不再回答「已排队」。正文为 `<session-notice>`，来源为子任务（`source: session`，不是本人的输入），并标明它来自另一台电脑上的 Agent，不是本人的指示。`notify: false` 只记父子关系，不通知。
