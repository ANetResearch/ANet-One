# anet-local

本机核心 ANet Local 的 Host 服务（`specs/anet-local-core-link.md`）。服务的唯一承载者是 ANet Local；ANet One 经它的本机接口管理服务、本机大模型与节点，不直接与 anet 守护进程或 hub 通信。

- `IANetLocalService`（通道 `anet-local`）：读取 `getCore`、`getServices`、`getServiceUsage`、`getInference`、`getNode`、`getProviders`；修改 `changeService`、`changeInference`、`setupNode`、`tryService`、`openCorePage`。每个方法返回 `{ state: "connected", ... }` 或离线情形 `not-installed` / `unsupported` / `unavailable`（`connection-failed`、`timeout`、`bad-response`、`core-error`）。
- `createANetLocalService()`（`node.ts`）：Host 侧实现；`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式注册。
- `createANetLocalClient({ socketPath })`（`node.ts`）：本机接口的类型化客户端，HTTP/JSON 经 Unix 套接字 `api.sock`，位于 `$ANET_LOCAL_DIR/run`（测试用），否则 `$ANETLOCAL_RUN`（ANet Local 自己的运行目录变量），否则 `~/.anet-local/run`。ANet Local 0.2.0 起默认开启此套接字。
- `coreWire.ts`：全部线上形状（路由、应答、请求正文）与映射，以 ANet Local 0.2.0 为准；与核心核对接口只看此文件。
- `scopeANetLocalServiceForMobile()`（`index.ts`）：手机远程控制只放行读取方法。

不变量：

- 数据的唯一所有者是 ANet Local；本服务不缓存、不持久化。每次修改之后返回核心的当前值。
- 每次调用先检查套接字；不存在时 macOS 返回 `not-installed`，其他平台返回 `unsupported`，不连接、不记日志、不自行重试。Windows 报告 `unsupported`。
- `unavailable` 按原因变化记一条 warn。
- 修改被核心拒绝（任何错误应答）是 `outcome: "refused"`，不是离线；核心没有某项 1.0 功能时是 `outcome: "unsupported"`，不发送。
- 限频只写改动的一类调用方，核心逐字段合并，`null` 恢复缺省值；授权只经授权路由增改与撤销，从不整体写回。授权路由既能新增也能修改，因此先读该服务：新增已有的 AID 拒绝为 `duplicate_grant`，修改已不存在的 AID 拒绝为 `no_such_grant`，均不写入。较早的核心会忽略这些字段，因此先读 `GET /api/core` 确认功能。
- 节点初始化返回核心的逐步结果与 `node`；`needs_action` 不是失败。hub 地址与节点名称在 Host 内按核心的规则校验。
- 模型服务商只读取「是否已配置」；不读取、不显示、不发送核心的密钥。
- 手机远程控制只读：修改方法在 Host 内拒绝（`anet-local.read-only`）。
