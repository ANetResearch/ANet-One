# anet-services

ANet 页的「服务」与「模型」分区（`specs/anet-local-core-link.md`）：经本机 Host 的 `IANetLocalService` 读写本机核心 ANet Local。分区通过 `anet-link` 的扩展点 `ANetPageSection` 接入，概览不变。

- `useANetLocalSections({ readOnly? })`：返回交给 `ANetPage` 的 `sections`（服务、模型）；连接未声明 `anetLocalService` 能力时为空列表。`readOnly` 用于手机远控。
- `useANetLocalService()`：窗口 base attachment 上的 `IANetLocalService`，没有时为 null。
- `ANetServicesSection({ service, active, readOnly? })` 与 `ANetModelsSection({ service, active, readOnly? })`：两个分区。`active` 为页面可见、窗口可见且为当前分区。
- `domain/`：纯函数——读取节奏（`polling.ts`）、应答归约（`state.ts`）、服务列表的范围、授权、限额与提示（`services.ts`）、本机推理与节点的显示（`inference.ts`）。
- `app/useANetLocal.ts`：分区状态的唯一所有者。可见时按分区读取所需数据，展开的服务另读最近 24 小时用量；隐藏即停；每类读取串行，旧应答按序号丢弃。
- `messages/`：十种界面语言的文案表，由 `i18n/locales` 展开并入。

不变量：

- ANet Local 是数据的唯一所有者；分区只保存打开期间的最近应答，不写磁盘、设置或数据库。每次修改之后显示核心读回的值。
- 离线（未安装、不支持、不应答）时清空数据，只显示说明与「再次检查」。核心较旧时隐藏它不支持的控件并说明原因。
- 范围改为「所有人」与撤销授权须经确认对话框，对话框用一句话说明后果；含个人数据的服务不提供「所有人」，并在选择之前说明。
- 提供方只显示是否已配置；界面不读取、不显示、不发送任何密钥。
- 手机远控只读：写入由 Host 拒绝（`windowHostAttachmentRpcPolicy`），只读不依赖界面。界面另以 `readOnly` 不提供无效操作：开关、选择与输入框停用并显示核心的值，操作按钮（启动、停止、安装、下载、选择模型、节点初始化、添加与撤销授权、单独限频、保存与恢复限频、试用、打开 ANet Local 的窗口）不显示，分区顶部用一句话说明设置只能在电脑本机上更改。
- 状态以形状与文字表达，不只靠颜色；用量以数字与列表呈现。
- 节点初始化逐步显示核心的结果；「需要处理」是中性提示，不是故障。hub 一步缺少 hub 地址或节点名称时，分区请求这两项（地址预填核心的建议）并带上它们再次运行。步骤附带的命令与建议原样显示在代码块中，附复制按钮（`anet-link` 的 `ANetCopyButton`）。
- 限频文案说明窗口为滚动窗口，「所有调用方合计」与「同时进行」计入同类的全部调用方。
