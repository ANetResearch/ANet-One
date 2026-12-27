# bid-studio-ui

标书评审工作台（`specs/bid-studio.md`）。

- `BidStudioPage`：标书、样本与校准、模型三个标签页；`BID_STUDIO_ENTRY`：服务目录中的登记项。
- `useBidStudioService()`：桌面本机 Host 的服务；远端工作区、Web 与手机为 null。

不变量：

- 状态归 Host；页面只轮询 `getOverview`，作业结束后重新读取明细。
- 文件在 Renderer 内提取为文字后交给 Host，原文件不保存、不上传。
- 没有可用的校准时不显示预测分差。
