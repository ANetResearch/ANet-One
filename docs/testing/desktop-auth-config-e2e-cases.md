# Desktop Auth/Config E2E Cases

本文记录桌面端凭据与本地配置相关的 E2E case。范围只包含 desktop local 冷启动、凭据库恢复、系统安全存储和本地配置清理；不覆盖手机 `/remote`、remote workspace 或 replayable 恢复。

每条 case 必须满足：

- 有独立 setup、action、assert，不能只因为启动路径经过某个页面就算覆盖。
- 如果不触发模型请求，manifest 必须显式声明 `providerRequestPolicy: "none"`。
- 如果通过 WDIO seed 写入本地配置，文档必须写明 seed 文件和需要验证的清理边界。

## 默认启动凭据合同

普通、本地 Personal Provider、远程回放以及未知 spec 默认向隔离 HOME 的
`~/.anet-one/v2/credentials.json` 写入空对象。未提供 spec、空列表或套件 glob 也不能
隐式恢复合成凭据；新增普通用例不需要再登记例外。

远程回放始终以空凭据启动；损坏密文等专项继续使用各自的显式 setup。

回归要求：单测覆盖默认空凭据、Windows / POSIX 路径、远程优先级及输入不变性；
Browser E2E 检查普通启动没有凭据键，再执行原有真实 UI 操作。不得用屏蔽错误提示或放宽断言替代隔离。

## 凭据库恢复（pending）

恢复专项为 [auth-config/credentials/manual-review/pending/credential-store-recovery.test.ts](../../packages/desktop/test/e2e/auth-config/credentials/manual-review/pending/credential-store-recovery.test.ts)，
使用隔离 HOME 与合成数据：取消后原始字节不变；备份失败保留原件并显示失败；成功后备份与原件逐字一致、库可读写；
正常库/缺失文件/单条坏密文/权限错误不得当作容器损坏清空；旧确认和恢复期间的迟到读写不得覆盖新库，重复点击只执行一次。
恢复入口只允许 Desktop；手机 UI 不检查或展示本机恢复入口，手机 RPC 拒绝 inspectStore/recoverStore，
普通 load/save/delete 保持原有语义。真实用户凭据不参与测试。用例仍为 pending，未人工转正。

## AUTH-02: Provider readiness 门禁与恢复

### Case 定义

| 字段             | 内容                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Spec             | `packages/desktop/test/e2e/workspace/runtime/provider-readiness-agent-startup.test.ts`       |
| Fixture manifest | `packages/desktop/test/e2e/fixtures/cases/auth-config/provider-readiness-agent-startup.json` |
| Provider fixture | 无，`providerRequestPolicy: "none"`                                                          |
| 当前状态         | 已转正，正式路径 cold-start case                                                             |

### 测试场景

desktop local 使用隔离 HOME 冷启动；CLI session DB 与 App tasks-index 预置同一条 interactive 历史，但用户没有 API Key 或其它结构可用 provider。首启入口完成渲染后，用户暂时跳过并进入默认 workspace；侧栏必须展示 tasks-index 中的历史；只读订阅按需启动唯一会话 Agent，点击后能读取 CLI 中已持久化正文，同时首页继续展示 `modelConfigMissing` banner。用户通过同一项目入口返回草稿并输入文本；缺模型时发送按钮禁用，原文保留且 pending command 为空。随后从缺模型横幅进入设置，通过内置 Provider Template 创建具有独立 ID 的 Personal Provider，并在 API Key 输入框失焦后确认保存；同一 workspace 必须复用该 Agent、保持数量为 1，完成草稿模型水合、清除 banner，并在保留原文的同时恢复发送按钮可用。测试不点击已恢复的发送按钮。

本 case 只验证本地结构 readiness、进程启动边界和草稿水合，不发送 prompt、不联网验证 provider 连通性，也不覆盖插件/MCP management Agent。remote workspace 使用 service/integration case 验证 desktop registry 下发前后边界。

### 验证条目

| 编号      | 验证项                                          | 有效性说明                                                                                                                                                        |
| --------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AUTH-02-A | 未配置时 provider 入口可用                      | `waitForTestIdByDom(TID_LOGIN_USE_API_KEY_BUTTON)`                                                                                                                |
| AUTH-02-B | 跳过后草稿首页展示缺模型 banner                 | `TID_CHAT_ERROR_BANNER` 回显“当前没有可用模型”                                                                                                                    |
| AUTH-02-C | 未配置时发送按钮被 UI admission 禁用            | 输入文本后按钮仍禁用，composer 原文保留，pending command ledger 为空                                                                                              |
| AUTH-02-D | 未配置时历史可见且可读                          | 预置 interactive CLI session 的侧栏 row、用户正文与助手正文均可见，证明真实 sessions-index/conversation topic 已工作                                              |
| AUTH-02-E | 未配置时没有 deferred draft/retry               | service/UI focused tests 断言 `provider_not_ready` 保持 idle 且投影 banner                                                                                        |
| AUTH-02-F | 未配置时目标 workspace 只读 Agent 数为 1        | 资源管理器快照按 `ANetOneProject` workspace tag 断言为 1；系统 conversation sibling 不计入，只允许 sessions-index/history 读取，不产生 session create/model command |
| AUTH-02-G | 保存 provider 后仍复用目标 workspace 唯一 Agent | 资源管理器对同一 workspace 的 Agent 行数保持 1，稳定窗口后二次断言仍为 1，read→write 不重复启动                                                                   |
| AUTH-02-H | 配置后模型水合、草稿保留且恢复可发送            | 模型 trigger 指向新 Personal Provider 实例及非空模型；banner 消失，原文保留，发送按钮启用                                                                         |

### Fixture 合同

- manifest 使用 `providerRequestPolicy: "none"` 和空 `requests`；整个 case 不产生模型请求。
- 输入 fixture 同时预置 Agent CLI SQLite 的 interactive session/message/part 与 App `tasks-index` membership；侧栏 row 由 tasks-index 提供，正文必须通过真实只读 conversation 订阅读取。其余输入是隔离 HOME 的空 auth/provider 状态，以及测试过程中通过 Template 创建并保存的本地 Personal Provider 配置。
- 进程断言读取资源管理器与主进程 lifecycle registry 同源的进程快照，不使用只适配单一操作系统的 `pgrep`/`ps` 断言。

### 实际验证结论

2026-10-16 修复后复跑：1 个 spec / 1 个 case passed。Artifact：
`packages/desktop/.e2e-artifacts/desktop-e2e-20261016040830885-p3810818-9b9ec2468aec7c23/summary.md`。
新增断言确认首个 Provider 就绪后保留原文、发送按钮启用、pending command 仍为空，
同一 workspace Agent 保持 1 个；模型控件通过共享解码函数校验 Personal 实例身份。
共享 Hook 单测覆盖本地/远端 identity；未执行真实手机配对 E2E。

2026-07-20 已执行：

- `pnpm --filter @anet-one/desktop test:e2e -- --spec ./test/e2e/workspace/runtime/provider-readiness-agent-startup.test.ts`
  - 结果：通过，1 个 spec / 1 个 case passed。
  - Artifact：`packages/desktop/.e2e-artifacts/desktop-e2e-20260720121301941-p51454-824198917812e029/summary.md`。
  - Provider capture：`upstream-provider.json` 的 `records` 为空，符合 `providerRequestPolicy: "none"`。
  - 结论：空 provider 冷启动时真实历史可见、可点开读取，新草稿首发仍被门禁拒绝；保存 provider 后复用同一目标 workspace Agent 并完成模型水合。

Docker 准入不执行：该 auth/config case 不依赖 provider replay，也不属于 conversation Docker preset。

## 系统安全存储迁移（pending）

补充候选 `auth-config/credentials/manual-review/pending/system-credential-owner.test.ts`：启动真实 Main/Host，
仅拦截系统库边界使用合成密钥。Main 之外的读取直接失败；Host 连续/并发读取并迁移
后，断言全部成功、系统读取仅一次且来自 Main。此候选尚未人工转正，不等同于签名包
或系统授权弹窗实测；独立 CLI 仍按自身系统身份验收。

`auth-config/credentials/manual-review/pending/system-credential-storage.test.ts`：隔离目录中的合成旧明文由真实
Host 读取并委托 Main 迁移为 OS 密文；连续读取十次，重启后再次读取同值。
用例不设置管理密钥、不连接业务服务；结束清理此隔离目录专属的系统密钥。
macOS 测试 HOME 仅链接当前用户的 Keychains 目录供系统 API 查找，应用数据保持隔离，
不复制钥匙串文件、不更改默认钥匙串。
CLI 测试补充系统库不可用、密钥丢失、并发创建与旧密文迁移，不把替身测试视为
Windows/Linux 原生验收。macOS 运行 1/1 通过：
`desktop-e2e-20261029085116036-p3009-ac323f62eb79a35a`；真实 Main/Host 读写与重启均已断言。
用例仍为 pending，不做人工转正或 CI 准入。

Main 唯一 owner 候选通过 `desktop-e2e-20261029084759158-p91327-2f6c2ce829e8bb0d`。
`auth-config/credentials/manual-review/pending/system-credential-owner-mcp.test.ts` 复用完整的 MCP OAuth、
持久化和真实 CLI 工具回合，禁止 Host/CLI 读取系统库，仍只观察到一次 Main 读取；
通过 `desktop-e2e-20261029085309458-p10404-b802c5ceb4f40751`。两项均使用原生 API
边界替身，与上面的真实 macOS 测试互补，不代表 Windows/Linux 或签名包验收。

macOS 完整签名包的本机更新与凭据保留已另行通过脚本＋原生界面联合验收，
证据与范围见[系统安全存储规格](../plans/2026-10-29-system-credential-storage.md#macos-完整签名包验收2026-10-29)。
这不改变上述 pending 用例的人工转正或 CI 准入状态。

`auth-config/credentials/manual-review/pending/system-credential-data-root.test.ts`（SCS-DR01，
ZCT-2120723935487688704）：默认根的合成旧明文经真实 Host 委托 Main 迁移为 OS 密文；经设置页同一
Host RPC 把数据存储路径切到隔离子目录，断言新根有同一密文、macOS 新根系统条目存在；冷重启后
Main 绑定新根仍读回原值，并能在新根写入同指纹的新凭据；原根文件保持不变。
不设置管理密钥，结束时按两个唯一 account 精确清理系统条目。默认合成 E2E 使用托管密钥，
密钥与路径无关，因此 CDD01 不覆盖此回归；设置页交互路径仍由 CDD01 覆盖。规格见
[数据存储路径切换](../plans/2026-10-29-system-credential-storage.md#数据存储路径切换2026-11-12)。
macOS 运行 1/1 通过：`desktop-e2e-20261112045322400-p11467-319ab851ac3b0783`；去掉登记的对照
运行按预期失败：`desktop-e2e-20261112045639884-p32108-f3cce587acd337df`。用例仍为 pending，
不做人工转正或 CI 准入；Windows/Linux 原生未实测。

`auth-config/credentials/manual-review/pending/system-credential-auto-reset.test.ts`（SCS-AR01，macOS）：
合成明文经真实 Host 委托 Main 迁移为 OS 密文，并固定 `credential-source`；用系统工具删除本用例
唯一 account 的系统条目后冷启动。断言 Main 后台自动重置：备份逐字节等于旧库、凭据库清空、
来源标记删除；不重启即可经 Host 重新保存，系统库可用时重建 OS 密钥并重新固定；再次冷启动读回
新值，备份仍只有一份（不重复清空）。不设置管理密钥，结束时按唯一 account 清理系统条目。
`read`、`invalid`、`managed`、并发只重置一次、新 os 密文写入检查由 CLI 凭据回归覆盖。规格见
[已绑定目录：自动重置](../plans/2026-10-29-system-credential-storage.md#已绑定目录自动重置)。
macOS 运行 1/1 通过：`desktop-e2e-20261116084638225-p37302-e602acf0986e28f3`；运行时日志依次记录
`[credential] 系统凭据库密钥加载失败 {"stage":"missing"}` 与重置完成（`clearedEntries: 1`）。
首轮误以为启动阶段会读取凭据，未主动读取而等待超时（`desktop-e2e-20261116084246903-p16530-1facfadf822323a5`，
日志只有 `inspectStore`），属于用例前提错误，已改为由用例触发首次读取。用例为 pending，不做人工转正
或 CI 准入；Windows/Linux 原生未实测。
