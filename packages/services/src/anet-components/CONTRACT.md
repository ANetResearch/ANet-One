# anet-components

随 ANet One 携带的 ANet 组件（anet 守护进程、ANet Inbox、ANet Local）的 Host 服务（`specs/anet-components.md`）。

- `IANetComponentsService`（通道 `anet-components`）：`getStatus`、`getActivity`、`install`、`repair`、`uninstall`、`setAutomatic`。操作返回逐步结果，`outcome` 为 `done`、`unchanged`、`failed`、`busy` 或 `unavailable`。
- `createANetComponentsService({ automaticRunDelayMs })`（`node.ts`）：Host 侧实现；`createLocalServices` 只在 `desktop-local` 模式注册，并在后台排定首次启动的自动安装。
- 随包目录由 Main 经 Host 环境变量 `ANET_ONE_COMPONENTS_BUNDLE_DIR` 给出（打包后的 `Resources/anet-components`）；未设置即「本构建不携带组件」。

不变量：

- 已安装组件的事实只读磁盘与进程表；只持久化自动安装开关与本人卸载过的组件（`anet-components.json`）。
- 不替换相同或更新的版本；替换前保留上一版本；复制前后校验 SHA-256；任何一步失败都保留之前的状态。
- 不创建身份、不启动 anet 守护进程、不写 `~/.anet/config.json`；ANet Inbox 用它自己的 `install --service` 与 `uninstall`。
- 不需要管理员权限；目标不可写时报告并停止。不向任何进程发送信号：ANet Local 经它自己的退出路径退出。
- 不进手机远控白名单，不在远端 Host 注册。
