# anet-inbox

本机 ANet Inbox 的 Host 服务（`specs/anet-inbox-link.md`）。ANet One 不直接与 anet 守护进程或 hub 通信，只经 Inbox。

- `IANetInboxService`（通道 `anet-inbox`）：`getStatus`、`listDevices`、`getPanel`、`answerAsk`（合同 1.1：`choice`、`choices`、`values`、`text`、`scope`、`via`）、`sendMessage`；任务 `listTasks`、`getTask`、`sendTaskMessage`、`cancelTask`、`startHeldMessages`；路由策略 `getRouting`、`updateRouting`（类型化修改，转为 JSON 合并补丁）、`resetRouting`；事件 `onDidAnswerPermission`（设备回答了本机权限请求）、`onDidAnswerInteraction`（设备回答了本机会话的问题或计划审批）、`onDidRequestAttention`（其他 Agent 的新请求与失败的任务，系统通知用；只在有订阅者时长轮询面板）。每个方法返回 `{ state: "connected", ... }` 或离线情形 `not-installed` / `unsupported` / `unavailable`（`connection-failed`、`timeout`、`bad-response`、`inbox-error`）。Inbox 0.1.0 没有任务与路由的本机接口：`listTasks` 返回 `supported: false`，`getRouting` 返回 `routing: null`。
- 合同 1.2 的会话（`sessionContract.ts`、`sessionOperations.ts`）：`listSessions`、`getSession`、`getTranscript`、`getTranscriptEntry` 是 inbox.query/1 的 `sessions`、`session`、`transcript`、`entry`，本机经 `POST /v1/query`，其他电脑（`computer` 为其 AID）经查询代理 `POST /v1/upstreams/{aid}/query`（至多约 20 秒）；经代理的拒绝以 `refused` 与对方的原因返回，服务报告对方的原因。404、405 与 `bad_op` 为 `unsupported`（读取 `supported: false`）。`resumeSession` 给会话最新一轮发文字并带 `resume: true`（本机 `POST /v1/tasks/{id}/message`，其他电脑 `POST /v1/upstreams/{aid}/tasks/{id}/message`），拒绝原因 `resume_off`、`session_busy`、`unknown_session`。任务带 `sessionKey`、`turn`、`prompt`、`origin`（只在 Inbox 给出时）；回答的 `scope` 可为 `session`；`checkComputer` 的 hello 带 ANet One 声明的合同 1.2 与特性 `session`、`transcript`、`resume`（`ANET_ONE_INBOX_FEATURES`）。手机远控的受限实例照常转交会话的读取与继续会话。
- `createANetInboxService({ permissionAnswers?, interactionAnswers?, sessionOfTask?, notificationsEnabled? })`（`node.ts`）：Host 侧实现；`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式注册。电脑上的回答标明表面 `panel`。
- `scopeANetInboxServiceForRemoteControl(service)`（`index.ts`）：手机远控 attachment 的受限实例。允许高风险请求（`highRisk`，任何非拒绝选项、多选、每题取值或自由文本）返回 `outcome: "refused"`、`reason: "remote_high_risk"`（`ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL`），不调用 Inbox；其余回答一律以 `hold: false`、`via: "remote-control"` 转发（Inbox 据此只给 once 范围并拒绝高风险允许）。路由策略的修改与恢复缺省返回 `reason: "remote_read_only"`（`ANET_INBOX_REMOTE_READ_ONLY_REFUSAL`）。读取、发送消息、任务消息与取消不受限；`onDidRequestAttention` 为空事件。安全与控制中「Phone approval of high-risk requests」关闭时，高风险允许照常转交并带 hold，不标明远程表面。
- `createANetInboxTaskRouter(options)`（`node.ts`）：任务路由（spec「Task routing」）。本机会话运行时声明为 Inbox 的临时 Agent 任务（运行满 60 秒或有决定时才显示），结束时给出结果；问题（AskUserQuestion）与计划审批作为任务的请求，先到的回答经 `resolveInteraction` 进入会话；可见任务的计划变化作为里程碑（`POST /v1/turns` plan）；本人消息经 `inbound` 长轮询进入会话，取消停止会话。`taskMapping.ts` 为纯映射（映射向量见测试）。
- `createANetInboxPermissionBridge(options)`（`node.ts`）：权限桥。ANet One 运行时的工具权限请求在设置开启时同时作为 Inbox 请求提供给本人设备，先到先得（见 spec「Permission bridge」）。
- `permissionAsk.ts`：权限请求到 Inbox 请求的映射，评级规则移植自 Inbox `internal/risk`，详情格式同 Inbox 的终端 Agent hook。
- `createANetInboxClient({ socketPath })`（`node.ts`）：Inbox 本机接口的类型化客户端，HTTP/JSON 经 Unix 套接字 `<Inbox 目录>/run/inbox.sock`；Inbox 目录为 `$ANET_INBOX_DIR`，否则 `~/.anet-inbox`。请求接口 `createAsk`（`POST /v1/ask`）、`readAsk`（`GET /v1/ask?id=&wait=`，截止时间随 `wait` 延长，可由 `signal` 中止）、`cancelAsk`（`POST /v1/ask/cancel`）。

不变量：

- 数据的唯一所有者是 Inbox；本服务不缓存、不持久化。
- 每次调用先检查套接字；不存在时返回 `not-installed`，不连接、不记日志、不自行重试。
- `unavailable` 按原因变化记一条 warn。
- 回答与发送的业务拒绝（HTTP 4xx、`accepted: false`）是 `outcome: "refused"`，不是离线。
- Windows 报告 `unsupported`（命名管道不在本期范围）。
- 手机远控白名单包含本通道，但手机 attachment 只拿到受限实例（`windowHostAttachmentRpcPolicy.ts` 按 attachment 的 `clientMode` 注册）；桌面 attachment 的回答算作本机的回答，可以批准高风险请求。
- 权限桥只写 Inbox（创建与撤回请求），不改变本机权限弹窗：Inbox 缺席、缓慢或失败时弹窗照旧，失败按原因变化记一条 debug；设备只能在本机弹窗已有的「允许一次」与「拒绝」之间选择。请求带上任务路由的任务（`task_id`）。
- 任务路由同样不延迟本机界面：所有调用都在会话之外进行；Inbox 缺席时不连接、不记日志；Inbox 不提供合同 1.1（0.1.0）时不发送任何内容；设置「Route this computer's sessions」关闭时不发送任何内容。离开 ANet One 的只有会话标题、最后回答的 120 字预览、问题与选项和计划文本（不超过 4096 字节）。
