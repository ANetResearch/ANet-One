# anet-components-ui

ANet 页的「组件」分区与首次启动提示（`specs/anet-components.md`）。

- `useANetComponentsService()`：窗口 base attachment 上的 `IANetComponentsService`；连接未声明该能力时（Web、远端 workspace、手机远控）为 null，不挂载分区与提示。
- `ANetComponentsSection({ service, active })`：三个组件的版本、状态、位置，安装或更新、修复、卸载（卸载需确认），以及「自动安装和更新 ANet 组件」开关。`active` 为分区可见；Host 自动安装进行中时每 2 秒重读状态。
- `ANetComponentsNotice({ service, onOpenComponents })`：每个窗口挂载一次；Host 自动安装进行时显示不阻塞的提示，链接到「组件」分区，结束后改为结果。不渲染布局。
- `domain/`：纯函数——每行的状态、形状与可用操作（`components.ts`），提示的轮询与内容（`notice.ts`）。
- 挂载处：Shell（`app-shell/WorkspaceShellLayout.tsx`）经 `anet-link` 的 `sections` 扩展点把分区作为 ANet 页的「组件」排在「模型」之后，手机远控不添加；提示每个窗口挂载一次，操作经 `requestANetPageOpen("components")` 打开 ANet 页的该分区。

不变量：

- 组件的事实由 Host 服务唯一持有；界面只保存打开期间的最近一次读取与每个组件最近一次操作的结果。
- 状态以形状与文字表达；红色不表示状态。
- 本人在分区中的操作不弹首次启动提示。
