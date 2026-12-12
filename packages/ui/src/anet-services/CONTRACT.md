# anet-services

ANet 页本机核心的分区（`specs/anet-local-core-link.md`）：设备、服务、模型、数据、诊断。经本机 Host 的 `IANetLocalService` 读写本机核心。分区通过 `anet-link` 的扩展点 `ANetPageSection` 接入，概览不变。

- `useANetLocalSections({ readOnly? })`：返回交给 `ANetPage` 的 `sections`，顺序为设备、服务、模型、数据、诊断；本机 Host 报告 `unsupported`（没有本机核心的系统）时只有服务，由它说明一次本机服务只在 macOS 上提供；连接未声明 `anetLocalService` 能力时为空列表。`readOnly` 用于手机远控。
- `useANetLocalService()`：窗口 base attachment 上的 `IANetLocalService`，没有时为 null。
- 分区组件 `ANetLocalDevicesSection`、`ANetServicesSection`、`ANetModelsSection`、`ANetLocalDataSection`、`ANetLocalDiagnosticsSection`，参数均为 `{ service, active, readOnly? }`。`active` 为页面可见、窗口可见且为当前分区。
- `domain/`：纯函数——读取节奏与变化通知（`polling.ts`）、应答归约（`state.ts`）、服务列表的范围、授权、限额、确认与拒绝文案（`services.ts`）、本机推理与节点的显示（`inference.ts`）、设备行、倒计时、二维码图片与卡片设置（`devices.ts`）、服务商密钥的提交与校验（`providers.ts`）、数据与诊断的显示（`diagnostics.ts`）。
- `app/useANetLocal.ts`：分区状态的唯一所有者。可见时按分区读取所需数据；核心提供变化通知时保持一个长轮询，有变化即重读本分区；隐藏即停；每类读取串行，旧应答按序号丢弃。
- `messages/`：十种界面语言的文案表，由 `i18n/locales` 展开并入。

不变量：

- 本机核心是数据的唯一所有者；分区只保存打开期间的最近应答，不写磁盘、设置或数据库。每次修改之后显示核心读回的值。
- 文案称「本机核心」「本机服务」，从不把它说成单独的应用，也没有打开其他应用的操作。核心未运行时给出「再次检查」与（电脑上）「打开组件」。
- 离线（未运行、不支持、不应答）时清空数据，只显示说明。核心较旧时隐藏它不支持的控件并说明原因。
- 范围改为「所有人」、撤销授权、移除设备、移除密钥、删除记忆或文件、停止节点须经确认对话框，对话框用一句话说明后果；含个人数据的服务不提供「所有人」。
- 服务商密钥只写：发送前先清空输入框，界面状态中从不保留密钥；只显示是否已配置。
- 手机配对码的二维码只作为 `<img>` 的 `data:` 图片显示（`qrImageSourceOf` 再检查一次），从不作为标记插入页面。
- 不需要的权限（语音识别）只显示「不需要」，从不提示授权；本地网络只在被拒绝时说明处理方法。
- 手机远控只读：写入由 Host 拒绝（`windowHostAttachmentRpcPolicy`），只读不依赖界面。界面另以 `readOnly` 不提供无效操作：开关、选择与输入框停用并显示核心的值，操作按钮不显示，密钥、卡片配对、手机配对、记忆输入与检索不出现，分区顶部用一句话说明设置只能在电脑本机上更改。
- 状态以形状与文字表达，不只靠颜色；用量以数字与列表呈现。
- 界面直接显示标题、状态、数值、路径、错误、影响决定的一行警示与操作；解释某项是什么、做什么或开关后果的文字一律放在标题或标签旁的 (i)（`TitleWithHint` / `InfoHint`）中，一句为宜。确认对话框的后果说明仍直接显示。
