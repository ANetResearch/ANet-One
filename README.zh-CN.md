<div align="center">

<img src="public/logo/icons/1024x1024.png" alt="ANet One" width="112" height="112" />

# ANet One

**面向桌面、浏览器与终端的智能体工作台。**

在自己的电脑上，用你选择的模型服务，让多个 AI 智能体协同规划、分工并交付真实工作。

[![Release](https://img.shields.io/github/v/release/ANetResearch/ANet-One?style=flat-square&color=E60000&label=release)](https://github.com/ANetResearch/ANet-One/releases/latest)
[![License](https://img.shields.io/badge/license-Apache--2.0-111316?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/macOS-Apple%20silicon-111316?style=flat-square&logo=apple)](https://github.com/ANetResearch/ANet-One/releases/latest)
[![Stars](https://img.shields.io/github/stars/ANetResearch/ANet-One?style=flat-square&color=111316)](https://github.com/ANetResearch/ANet-One/stargazers)

[下载](#下载) · [快速开始](#快速开始) · [功能](#功能) · [模型服务商](#模型服务商) · [开发指南](docs/development.zh-CN.md) · [问题反馈](https://github.com/ANetResearch/ANet-One/issues)

[English](README.md) | 简体中文

</div>

<p align="center">
  <img src="docs/assets/readme/hero.webp" alt="ANet One 通过同一个智能体运行时连接桌面工作台、终端与浏览器" width="100%" />
</p>

## 最新动态

- **2026-12** ANet One 5.1.0：侧栏新增“专业服务”，集中放置各类专项工具；首个服务是“标书评审”：由可配置的多个模型共同评审施工技术标，用已知得分的历史标书校准预测并给出误差，再逐节补强标书，不添加没有出处的数字。随附组件与 5.0.1 相同。
- **2026-12** ANet One 5.0.1：本人离开电脑时，任务完成、失败或智能体需要本人处理，手机会发出带声音的通知，不论手机处于何种网络；内容端到端加密，只在手机上解开（ANet Hi 0.3.1）。在 macOS 上，ANet One 向 ANet Inbox 报告本人是否在电脑前（屏幕未锁定且近期使用过键盘或指针）；窗口开着而本人已离开时，手机不再保持静默。随附 anet 0.4.0、ANet Inbox 0.4.1 与本地核心 0.3.3。
- **2026-12** ANet One 5.0.0：新的布局，侧边栏分为三处（「任务」「需要你」「ANet」）；「需要你」汇集所有审批、问题与计划，并显示一个计数；一个任务列表包含这台电脑与本人其他电脑上的任务；ANet 页面合为一页，不再分标签；编程与专家功能默认隐藏，可在「设置」›「高级功能」中显示；智能体可以在本人的其他电脑上启动子任务；「运行位置」可在另一台电脑的某个项目中启动任务；ANet One 重启后，工作可以继续。随附 anet 0.4.0、ANet Inbox 0.4.0 与本地核心 0.3.3。
- **2026-12** ANet One 4.9.1：提供 Windows x64 版本（安装程序未签名；只随附 anet 守护进程）；随附 anet 0.4.0，转换节点数据前检查磁盘空间；编辑内容中的不可见字符以可见方式标出；文字与目标不符的链接旁显示实际主机。随附 anet 0.4.0、ANet Inbox 0.3.2 与本机核心 0.3.3。
- **2026-12** ANet One 4.9.0：「任务」成为导航中的独立入口，每个会话一个视图（未决请求、按轮次分隔的对话、消息输入框）；来自 Agent 与其他电脑的文本按 Markdown 格式显示，不可见字符与改变书写方向的字符以可见方式标出；会话记录在本机保存并在后台同步，受磁盘上限约束（默认 100 MB）。随附 ANet Inbox 0.3.2。
- **2026-12** ANet One 4.8.2：ANet 页面按会话显示 Claude Code 的工作：每一轮的提示与结果、按需查看的精简对话（需该电脑的 ANet Inbox 开启共享）、继续已结束的会话，以及“本会话内允许”。随附 ANet Inbox 0.3.2。
- **2026-12** ANet One 4.8.1：说明文字收入信息提示 (i)；本机核心无应答时自动重启；固件 0.6.0 的卡片支持静默请求与语音回答。随附 ANet Inbox 0.3.1 与 ANet Local 0.3.3。
- **2026-12** ANet One 4.8.0：ANet 页面集中显示各代理的任务与决策，提供路由开关、其他电脑与协作者，可在组件页连接 Claude Code，开发者模式支持导出与导入已修改的提示词。随附 ANet Inbox 0.3.0 与 ANet Local 0.3.2。
- **2026-12** ANet One 4.7.0：控制权交还用户。每项防护都是开关；本机记录默认关闭，开启后才记录；开发者模式可在应用运行时查看并修改全部提示词。ANet Inbox 0.2.0 将任务、提问与决策路由到本人的设备。
- **2026-12** ANet One 4.6.0：不含遥测。源码中的埋点、遥测、安装标识、诊断采集与内容限制均已移除。ANet One 只连接你配置的模型服务商与服务，以及 GitHub Releases 上的更新源。
- **2026-12** ANet One 4.5.0：合为一个应用。本机核心在 ANet One 内部后台运行，其设备、模型、数据与诊断成为 ANet 页面的分区。
- **2026-12** ANet One 4.4.0：接入服务。ANet One 安装 anet 守护进程、ANet Inbox 与 ANet Local，在本机启动推理服务，向 hub 注册节点，并将服务提供给本人设备、指定对象或所有人，按调用方限频并统计用量。智能体的权限请求可送达本人的 ANet Card 与手机。
- **2026-12** ANet One 4.3.0：新增 ANet 页面。本机装有 ANet Inbox 时，ANet One 显示本人设备（ANet Card、手机、电脑）、Claude Code 等智能体等待处理的审批请求，以及与这些智能体的对话。
- **2026-12** ANet One 4.2.0：新版本线的首个发布。无需注册账号；模型来自你配置的服务商（内置 gravitex 预设）；所有在线服务在配置之前均不启用；面向 Apple 芯片的 macOS 安装包已签名并经 Apple 公证。

## 为什么是 ANet One

多数 AI 编程工具是挂在编辑器旁的对话框。ANet One 是为多轮次工作设计的工作台：项目、任务、智能体、工具与结果集中在一处，多个智能体围绕同一目标协作，每一步都在你的掌控之中。

- **完全自主运行。** 一切都在你的电脑或你通过 SSH 连接的服务器上运行；没有登录，没有遥测，产品背后没有任何厂商服务。
- **自选模型。** 可使用 gravitex 预设、任意 OpenAI 兼容或 Anthropic 兼容接口，或贵机构自行运营的模型服务。
- **一个运行时，三种界面。** 桌面应用、网页界面和终端界面共用同一个智能体运行时、同一批项目和同一份历史记录。

## 下载

| 平台                | 安装包                                                                  | 说明                                        |
| ------------------- | ----------------------------------------------------------------------- | ------------------------------------------- |
| macOS（Apple 芯片） | [最新 `.dmg`](https://github.com/ANetResearch/ANet-One/releases/latest) | 使用 Developer ID 证书签名，并经 Apple 公证 |
| Linux、Windows      | [从源码构建](docs/development.zh-CN.md)                                 | 这两个平台的桌面安装包可用同一套脚本构建    |

打开磁盘映像，将 ANet One 拖入"应用程序"即可。不支持 Intel 芯片的 Mac。

## 快速开始

1. **安装**：从[最新发布](https://github.com/ANetResearch/ANet-One/releases/latest)下载并安装桌面应用。
2. **添加模型服务商**：首次启动时，ANet One 会打开"设置 › 模型设置"。在"预设"中选择 **gravitex** 并粘贴 API 密钥；或选择自定义服务商，填写任意 OpenAI 兼容或 Anthropic 兼容服务的接口地址与密钥。
3. **打开项目**：选择本地文件夹、Git 工作树，或通过 SSH 连接的远程主机上的文件夹。
4. **描述任务**：智能体会规划、编辑文件、运行命令与工具，需要你批准的操作会先征得同意；改动可在内置的差异视图和终端中审阅。

同一个运行时也可在终端中使用：

```bash
anet-one                      # 在当前文件夹启动终端界面
anet-one --web                # 在 127.0.0.1 启动网页界面并打开浏览器
anet-one --web --host 0.0.0.0 # 在局域网中提供网页界面，自动启用访问令牌
anet-one --help               # 查看全部选项
```

命令行发行包需用 `pnpm build:anet-one` 从源码构建，详见[开发指南](docs/development.zh-CN.md)。

## 功能

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-agents.webp" alt="主智能体将任务分派给四个子智能体" />
      <h3>多智能体协作</h3>
      <p>主智能体把目标拆分为子任务，交给各自拥有模型、工具与上下文的子智能体执行；进度、审批与结果都集中在同一个任务视图中。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-workflows.webp" alt="带定时触发与并行步骤的工作流" />
      <h3>工作流与自动化</h3>
      <p>把可重复的流程写成编排多个智能体的工作流，按需或定时运行，并逐步查看每次运行。机器人可从飞书、Telegram、微信或 Webhook 接收任务。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-plugins.webp" alt="文档、PDF、表格、演示文稿、浏览器与设计插件" />
      <h3>插件、技能与 MCP</h3>
      <p>内置插件可生成 Word 文档、PDF 报告、电子表格、演示文稿和设计稿，可操作浏览器、Android 模拟器或 iOS 模拟器，也可创建新的技能与插件；并支持接入任意 MCP 服务器。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/feature-providers.webp" alt="可互换的模型服务与通过 SSH 连接的远程工作区" />
      <h3>自己的模型，自己的机器</h3>
      <p>可按任务或按子智能体切换模型、混用多个服务商，密钥保存在系统安全存储中；可在本地文件夹、Git 工作树、WSL 或通过 SSH 连接的远程主机上工作。</p>
    </td>
  </tr>
</table>

此外还提供：十种界面语言（默认英文）、浅色与深色主题、内置终端、差异审阅、Git 集成，以及访问同一工作区的网页客户端。

## 模型服务商

ANet One 不附带模型服务，请在"设置 › 模型设置"中添加：

| 服务商                 | 接口                                                         | 需要填写            |
| ---------------------- | ------------------------------------------------------------ | ------------------- |
| **gravitex**（预设）   | OpenAI 兼容的 Chat Completions，`https://api.gravitex.ai/v1` | API 密钥            |
| **自定义**             | 任意 OpenAI 兼容或 Anthropic 兼容接口                        | 接口地址与 API 密钥 |
| **ANet**（预设，可选） | 由 `ANET_ONE_MODEL_SERVICE_URL` 指定的模型服务               | API 密钥            |

gravitex 预设包含 claude-sonnet-5-5、claude-opus-5-5、gpt-5.6-terra、gpt-5.6-sol、deepseek-v4.1-flash、qwen3.8-max 与 kimi-k3，其他模型可按常规方式添加。ANet 预设只在发行方配置了服务地址时出现。

## 隐私与在线服务

ANet One 不含任何埋点与遥测：不记录使用事件，不含分析统计、崩溃上报或指标采集组件，不创建也不发送任何设备或安装标识。ANet One 不连接任何自有服务。请求只发往已配置的模型服务商、由发行方或用户配置的服务、用户添加的 MCP 服务器，以及按请求抓取、搜索或打开的网站；正式发布的 macOS 版本另会向 GitHub Releases 检查更新。需要服务器的功能（更新源、会话分享、远程控制、插件市场目录、远程主机与预装工具的下载）在配置地址之前保持关闭：更新源在构建时配置，其余在运行环境中配置。相关变量列于 [`.env.example`](.env.example)。

日志只写在本机，仅在用户选择「帮助 > 导出日志」时离开本机：该操作在本地生成应用与 Agent 日志及配置的归档，并对其中的密钥脱敏。模型请求与响应的记录默认关闭，可在设置中开启。每一类请求、所携带的内容以及本地记录的内容，详见 [docs/anet/fork/services.rst](docs/anet/fork/services.rst)。

## 架构

```mermaid
flowchart LR
  subgraph Surfaces[界面]
    D[桌面应用<br/>Electron]
    W[网页客户端<br/>浏览器]
    T[终端界面]
  end
  subgraph Runtime[智能体运行时]
    C[核心<br/>智能体、工具、工作流]
    P[插件、技能、MCP]
  end
  D --> H[桌面主机<br/>项目、会话、存储]
  W --> S[服务端<br/>HTTP 与 WebSocket]
  H --> C
  S --> C
  T --> C
  C --> P
  C --> M[(模型服务商<br/>gravitex、自定义、ANet)]
  H -. SSH .-> R[远程主机<br/>同一运行时]
```

| 目录                                                   | 职责                                           |
| ------------------------------------------------------ | ---------------------------------------------- |
| `packages/desktop`                                     | Electron 主进程、主机、渲染进程与桌面打包      |
| `packages/ui`                                          | 基于 shadcn/ui 的共享 React 界面               |
| `packages/web`、`packages/server`                      | 网页客户端、HTTP 与 WebSocket 服务、远程连接   |
| `packages/services`、`packages/shared`、`packages/rpc` | 服务与持久化、共享协议、RPC                    |
| `packages/provider`、`packages/provider-node`          | 模型服务商目录与运行时                         |
| `apps/anet-one-cli`                                    | 智能体运行时、工具、工作流、终端界面与内置插件 |
| `docs/anet`                                            | 源码树的维护方式（Sphinx）                     |

## 从源码构建

需要 Git、Node.js 24.14.0 与 pnpm 10.33.2（见 [`mise.toml`](mise.toml)）。

```bash
git clone https://github.com/ANetResearch/ANet-One.git
cd ANet-One
pnpm bootstrap        # 安装依赖并准备本地运行资源
pnpm dev:desktop      # 从源码运行桌面应用
pnpm dev:web          # 运行网页客户端与服务端
pnpm bundle:desktop   # 打包桌面应用（默认 macOS arm64）
```

macOS 的签名与公证使用 `scripts/mac-*.sh`，见 [docs/anet/fork/release.rst](docs/anet/fork/release.rst)。完整说明见[开发指南](docs/development.zh-CN.md)。

## 文档

- [开发指南](docs/development.zh-CN.md)：环境准备、运行与打包。
- [命令行使用](apps/anet-one-cli/docs/usage/README.md)：模型、非交互调用、工具与评测。
- [UI 插件](UI_PLUGIN.md)：页面 API 以及与宿主联调插件的方法。
- [源码树维护](docs/anet/index.rst)：补丁序列、检查、品牌规则、在线服务与发布。

## 参与贡献

欢迎提交问题与合并请求。较大的改动请先开一个 [issue](https://github.com/ANetResearch/ANet-One/issues) 讨论。源码树以一系列编号的小补丁维护，[docs/anet/fork/patches.rst](docs/anet/fork/patches.rst) 说明了改动如何成为补丁。

## 许可证

ANet One 依照 [Apache License 2.0](LICENSE) 发布。它是一个以 Apache-2.0 许可发布的上游项目的修改分发版；衍生声明、数据与执行风险说明以及第三方声明见 [NOTICE.md](NOTICE.md) 与 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

<div align="center">
  <sub>由 <a href="https://agentnetwork.org.cn">Agent Network</a> 维护。</sub>
</div>
