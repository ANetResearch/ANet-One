# native-surfaces

系统通知、深链接、应用菜单（「前往」菜单）、托盘与 Dock 的文案与路由。

- `NativeSurface`：本模块提供文案与路由的系统界面——通知、深链接、菜单、托盘、Dock。
- `messages/`：十种界面语言的文案表，由 `i18n/locales` 展开并入。

不变量：

- Dock 徽标、托盘与任务栏只显示「需要你」的计数（`task-list` 的 `needsYouCount`），从不显示未读数。
- 深链接只打开界面并选中目标，从不发送或改变任何内容；未知的链接被忽略。
- 子任务从不发出通知。子任务只由这台电脑的协调者（svc:agent-host 的 `getTaskActivity().subtasks`，
  lane runtime）认定；sessions-index 的 `parentSessionId` 是 fork 关系，不作子任务依据。没有协调者时
  没有子任务。

公开接口（`index.ts`）：

- 深链：`routeNavigationUrl(url, context)` / `routeNavigationLink(link, context)` 把 `anet-one://` 导航链接
  （ia-spec 2.12.2；解析在 `@anet-one/shared` 的 `parseNavigationLink`，main 与 renderer 共用）变成
  `NavigationRoute`；执行在 `ui:root/useRootPlatformEffects.ts`。`anet-one://anet/pair` 交给
  `requestANetPageOpen("pair")`（ANet 页据此打开「配对设备」）。
- 通知：`notificationCopyOf(subject, format)` 给标题与正文（null = 不通知），`shouldNotify(subject, switches)`
  按「设置 > 通知」的开关判断；`useNotificationSwitches(enabled)` 读开关。
- 本机请求：`rememberLocalRequest` / `localTaskOfRequest` / `latestLocalRequestOf` / `markRequestNotified`；
  `syncLocalRequestsOfTask` 忘记已回答的请求；`rememberTaskNotification` / `notifiedRequestOf` 让通知点击
  只在被点的通知来自仍未回答的请求时定位该请求；`rememberLocalTaskLocation` / `localTaskLocationOf`
  记录任务所在项目（深链与通知点击打开不在列表缓存里的任务）。
- 子任务：`subtaskActivitySourceOf(services)` 读服务容器的 `agentHostService`（集成 lane runtime 后由
  client 为本机桌面 Host 创建；之前为 null），`attachSubtaskSource`、`noteSubtaskIndex`、`isKnownSubtask`、
  `whenSubtasksSettled`。
- 任务来源：`isTaskStartedHere(anetInboxService, session)`：以 `getOneStatus()`（contract 1.3 且
  `one.supported`）为能力信号再读 `getWorkOrigin`；每次读取有时限，失败或超时视为在这台电脑开始。
- 请求定位：`requestLocalRequestFocus(taskId, requestId)` 与 `useLocalRequestFocus(taskId)`——任务界面
  （ia-o2）读取后把该请求滚动到眼前并清除。
