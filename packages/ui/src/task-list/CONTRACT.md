# task-list

任务列表与「需要你」（`docs/anet/task-states.rst`）。任务是各处唯一的单位：本机 ANet One 的对话、Inbox 报告的会话、发给 Inbox Agent 的任务与委派都是任务；子任务只在父任务内显示。

- `deriveTaskState(input)`：四种状态，先匹配者胜——需要你（任务或其子任务有待决请求）、进行中（轮次在运行、有排队输入或子任务在工作）、未完成（最后一轮出错、被停止或被中断）、已完成（其他情况，含尚无轮次结束）。「可继续」只是未完成的细节，其他状态下为 false。
- `needsYouCount(local, asks)`：需要你的唯一计数 = 未归档本机任务的待决请求（有摘要时为 `permissionCount + userInputCount`，否则每个待决交互计 1）+ 未过期、仍待决、且不是本机请求在 Inbox 中副本的 Inbox 请求。侧栏、Dock、任务栏与托盘显示同一个数。
- `isOwnInboxRequest(ask)`：Inbox 请求是否为本机 ANet One 任务的副本（本机 Inbox、`thread` 为 `anet-one` 或以 `anet-one:` 开头）；与 `anet-link` 的 `isOwnInboxAsk` 规则相同。
- `localRequestCountOf(task)`：一项本机任务计入的请求数。
- 类型：`TaskState`、`TaskOutcome`、`TaskStateInput`、`TaskStateView`、`TaskSource`、`TaskRowKey`（`{place, source, id}`，place 为 `"this"` 或那台电脑的 AID）、`LocalRequestCounts`、`InboxAskRef`、`NeedsYouSnapshot`。
- `messages/`：十种界面语言的文案表，由 `i18n/locales` 展开并入。

不变量：

- `domain/` 只有纯函数，不读时钟、存储或网络；调用方传入已判断的 `open` 与 `expired`。
- 状态规则与 ANet Hi 相同，两边都以 `packages/ui/test/fixtures/task-states.json` 为测试输入；规则改变时两个仓库的文件在同一版本中一起改。
- 只有四种状态出现在界面上；红色从不表示状态或计数。
