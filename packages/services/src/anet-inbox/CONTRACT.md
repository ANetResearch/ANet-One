# anet-inbox

本机 ANet Inbox 的 Host 服务（`specs/anet-inbox-link.md`）。ANet One 不直接与 anet 守护进程或 hub 通信，只经 Inbox。

- `IANetInboxService`（通道 `anet-inbox`）：`getStatus`、`listDevices`、`getPanel`、`answerAsk`、`sendMessage`，以及事件 `onDidAnswerPermission`（设备经 Inbox 回答了本机权限请求）。每个方法返回 `{ state: "connected", ... }` 或离线情形 `not-installed` / `unsupported` / `unavailable`（`connection-failed`、`timeout`、`bad-response`、`inbox-error`）。
- `createANetInboxService({ permissionAnswers? })`（`node.ts`）：Host 侧实现；`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式注册。
- `scopeANetInboxServiceForRemoteControl(service)`（`index.ts`）：手机远控 attachment 的受限实例。允许高风险请求（`highRisk`，任何非拒绝选项）返回 `outcome: "refused"`、`reason: "remote_high_risk"`（`ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL`），不调用 Inbox；其余回答一律以 `hold: false` 转发，面板中找不到的请求由 Inbox 以 `needs_hold` 拒绝高风险允许。读取与发送消息不受限。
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
- 权限桥只写 Inbox（创建与撤回请求），不改变本机权限弹窗：Inbox 缺席、缓慢或失败时弹窗照旧，失败按原因变化记一条 debug；设备只能在本机弹窗已有的「允许一次」与「拒绝」之间选择。
