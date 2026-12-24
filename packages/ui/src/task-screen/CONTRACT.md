# task-screen

任务界面：标题栏（标题、「位置 · 项目 · 状态」与任务菜单）、对话（已结束的轮次折叠为一句）、对话末尾的请求、药丸行（子任务、步骤、更改）、排队行与单一按钮的输入框；以及「新任务」与「运行位置」。桌面与 ANet Hi 的任务界面由相同的部分按相同的顺序组成。

- `TaskScreenCapabilities`：控件依赖的服务——转向（_Stop and send_ 与 "Will be read at the next step."）、委派（_Move to another computer…_，服务方法 `delegateTask`）、交接（_Continue on phone_、_Open on {computer}_）与第二意见（_Second opinion_）。
- `messages/`：十种界面语言的文案表，由 `i18n/locales` 展开并入。

不变量：

- 控件只在它依赖的服务存在时出现；服务不存在时控件不出现，而不是停用。
- 面向编程与专家的控件（命令输出、差异、模型与模式、ID）受 `advanced-features` 的开关控制。
- 状态只有 `task-list` 的四种；红色从不表示状态。
