# anet-local

本机核心的 Host 服务（`specs/anet-local-core-link.md`）。本机核心是 ANet One 在 macOS 上的后台部分（由 `anet-components` 经 launchd 运行）；服务与数据的唯一承载者是核心，ANet One 经它的本机接口管理设备、服务、本机大模型、服务商、数据与节点，不直接与 anet 守护进程或 hub 通信。

- `IANetLocalService`（通道 `anet-local`）：
  - 读取：`getCore`、`getServices`、`getServiceUsage`、`getInference`、`getNode`、`getProviders`、`getEngines`、`getDevices`、`getCardSettings`、`getStorage`、`getDiagnostics`、`getUsage`、`waitForChanges`（长轮询 `GET /api/changes`）。
  - 修改：`changeService`、`changeInference`、`setupNode`、`tryService`、`changeDevices`、`changeCardSettings`、`changeProvider`、`testProvider`、`changeEngine`、`changeStorage`、`searchMemory`、`changeNode`。
  - 每个方法返回 `{ state: "connected", ... }` 或离线情形 `not-installed` / `unsupported` / `unavailable`（`connection-failed`、`timeout`、`bad-response`、`core-error`）。
- `createANetLocalService()`（`node.ts`）：Host 侧实现；`createLocalServices` 在 `desktop-local` 与 `standalone-server` 模式注册。
- `createANetLocalClient({ socketPath })`（`node.ts`）：本机接口的类型化客户端，HTTP/JSON 经 Unix 套接字 `api.sock`，位于 `$ANET_LOCAL_DIR/run`（测试用），否则 `$ANETLOCAL_RUN`，否则 `~/.anet-local/run`。
- `coreControl.ts`（经 `node.ts` 导出）：`anet-components` 用的探测、退出、登录项、迁移对照（`readLocalCoreSnapshot`）与网关应答检查（`localGatewayAnswering`）。
- `coreWire.ts`（连同 `coreWireSections.ts` 与 `coreWireShared.ts`，经它导出）：全部线上形状（路由、应答、请求正文）与映射，以核心 0.3.0（本机核心接口 1.0）为准；与核心核对接口只看这三个文件。
- `sectionContract.ts`：`IANetLocalService` 中设备、引擎、数据、诊断与变化通知的读取（`IANetLocalSectionReads`）与修改（`IANetLocalSectionChanges`），经 `contract.ts` 导出。
- `scopeANetLocalServiceForMobile()`（`index.ts`）：手机远程控制只放行 `ANET_LOCAL_READ_METHODS`，`getDevices` 去掉配对窗口与配对码。

不变量：

- 数据的唯一所有者是核心；本服务不缓存、不持久化。每次修改之后返回核心的当前值。
- 每次调用先检查套接字；不存在时 macOS 返回 `not-installed`，其他平台返回 `unsupported`，不连接、不记日志、不自行重试。Windows 报告 `unsupported`。`unavailable` 按原因变化记一条 warn。
- 修改被核心拒绝（任何错误应答）是 `outcome: "refused"`，不是离线；核心没有某项功能时是 `outcome: "unsupported"`，不发送。
- 服务商密钥只写：只经 `changeProvider` 发送一次，不出现在应答、日志、错误说明或拒绝中；读取只给出「是否已配置」。
- 手机配对码的二维码只接受纯图形 SVG；不合格的配对码立即撤回并拒绝为 `unsafe_qr`。配对码列表不含口令。
- 限频只写改动的一类调用方；授权只经授权路由增改与撤销，从不整体写回。
- 节点初始化返回核心的逐步结果与 `node`；`needs_action` 不是失败。
- 手机远程控制只读：修改方法与之后新增的任何方法在 Host 内拒绝（`anet-local.read-only`）。
