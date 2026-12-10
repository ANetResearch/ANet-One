# anet-inbox

本机 ANet Inbox 的 Host 服务（`specs/anet-inbox-link.md`）。ANet One 不直接与 anet 守护进程或 hub 通信，只经 Inbox。

- `IANetInboxService`（通道 `anet-inbox`）：`getStatus`、`listDevices`、`getPanel`、`answerAsk`、`sendMessage`。每个方法返回 `{ state: "connected", ... }` 或离线情形 `not-installed` / `unsupported` / `unavailable`（`connection-failed`、`timeout`、`bad-response`、`inbox-error`）。
- `createANetInboxService()`（`node.ts`）：Host 侧实现；`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式注册。
- `createANetInboxClient({ socketPath })`（`node.ts`）：Inbox 本机接口的类型化客户端，HTTP/JSON 经 Unix 套接字 `<Inbox 目录>/run/inbox.sock`；Inbox 目录为 `$ANET_INBOX_DIR`，否则 `~/.anet-inbox`。

不变量：

- 数据的唯一所有者是 Inbox；本服务不缓存、不持久化。
- 每次调用先检查套接字；不存在时返回 `not-installed`，不连接、不记日志、不自行重试。
- `unavailable` 按原因变化记一条 warn。
- 回答与发送的业务拒绝（HTTP 4xx、`accepted: false`）是 `outcome: "refused"`，不是离线。
- Windows 报告 `unsupported`（命名管道不在本期范围）。
- 不进手机远控白名单：经 Host 的回答算作本机的回答，可以批准高风险请求。
