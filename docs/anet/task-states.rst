===========================
Task vocabulary and states
===========================

ANet One and ANet Hi describe the owner's work with one vocabulary and one set
of rules. This page records them: the frozen terms and the words that are never
used for them, the four states of a task, the rules for unread tasks, the count
of open requests, and the test fixture that both applications read. A change
to any rule on this page changes both applications in the same release.

The model
=========

::

   Owner
    |-- Tasks ........ task = one conversation, on one computer, in one project or in none
    |                   |-- turns      (a finished turn is folded into one sentence)
    |                   |-- subtasks   (agents the task started, here or on another computer)
    |                   |-- requests   (approval, question, plan)
    |                   '-- changes    (files the task changed)
    |-- Needs you .... every open request the owner can answer on this device, one count
    '-- ANet ......... This computer / This phone
                        |-- Computers      the owner's other computers with ANet
                        |-- Devices        ANet Hi phones and ANet Cards
                        '-- Collaborators  other people's computers that hold a grant

* A task is the unit everywhere. A conversation in ANet One, a session that
  another computer reports, a task sent to an agent through ANet and a run of
  the agent on the phone are all tasks.
* Agents are not destinations. A subagent, a workflow agent or an agent that
  works for a task on another computer is a *subtask*, shown inside its parent
  task. A child whose parent is unknown is shown as a task.
* A request belongs to its task. It is shown at the end of that task and in
  *Needs you*; answering it in either place removes it from both. A request
  that no task claims is shown only in *Needs you*.
* Every task row and every task header names the place (*This computer*, or
  the computer's name) and the project.

Vocabulary
==========

English is the source language; Simplified Chinese uses 你 and never 您.
English copy avoids the chatty second person; *Needs you* is a fixed name.

.. list-table::
   :header-rows: 1
   :widths: 18 12 36 34

   * - English
     - Chinese
     - Meaning
     - Never say
   * - Task
     - 任务
     - One conversation with an agent, from the first message to archiving
     - conversation, chat, session or thread as the unit; 对话, 会话, 聊天
   * - Subtask
     - 子任务
     - Work a task started on another agent, on this or another computer
     - subagent, child session, workflow agent; 子代理, 子智能体, 子会话
   * - Request
     - 请求
     - Something a task waits for from the owner: an approval, a question or
       a plan
     - ask, prompt, interaction, pending interaction; 询问, 交互, 待决事项
   * - Approval
     - 审批
     - A request to allow an action
     - permission request; 权限请求, 授权请求
   * - Question
     - 问题
     - A request for an answer in words or a choice
     - user input; 用户输入
   * - Plan
     - 计划
     - A request to accept a plan before work starts
     - plan mode, exit plan; 计划模式
   * - Needs you
     - 需要你
     - The place that collects open requests; also the state of a task with
       an open request
     - Waiting, Pending, Attention, Approvals as a place; 待处理, 待审批,
       等待中
   * - Working
     - 进行中
     - A turn or a subtask runs, or input is queued to run
     - Running, Busy; 运行中, 处理中
   * - Done
     - 已完成
     - The last turn ended normally
     - Finished, Completed, Idle; 空闲
   * - Failed
     - 未完成
     - The last turn ended with an error, was stopped or was interrupted
     - Error, Lost, Cancelled, Interrupted as a state; 失败, 出错, 已取消
   * - Can continue
     - 可继续
     - Detail of a Failed task whose work resumes with a new message
     - Resumable, Paused as a state; 可恢复
   * - Unread
     - 未读
     - A Done or Failed task not opened since it changed
     - New, Updated; 新
   * - Step
     - 步骤
     - One item of a task's plan ("Steps 3 of 5")
     - todo; 待办
   * - Changes
     - 更改
     - Files a task changed
     - diff in everyday copy, Git changes; 差异, 变更
   * - Project
     - 项目
     - A folder a task works in
     - workspace, folder as the unit; 工作区, 工作空间
   * - No project
     - 无项目
     - Tasks without a folder
     - Loose tasks, Chats; 散任务
   * - This computer
     - 这台电脑
     - The computer the application runs on
     - Local, This device, This Mac; 本机, 此电脑, 本地
   * - This phone
     - 这台手机
     - The phone the application runs on
     - This device; 本机, 这部手机
   * - Computer
     - 电脑
     - One of the owner's computers with ANet
     - node, peer, upstream, host (except Remote hosts); 节点, 主机
   * - Device
     - 设备
     - An ANet Hi phone or an ANet Card that receives requests and results
     - client, endpoint; 终端
   * - Collaborator
     - 协作者
     - Another person whose computer holds a grant
     - peer, friend, contact; 好友, 联系人
   * - ANet
     - ANet
     - The owner's network of computers, devices and collaborators
     - ANet Inbox in everyday copy, Hub, relay, mesh, node
   * - Pair
     - 配对
     - Join a phone or a card to a computer
     - connect, link, bind as the act; 连接, 绑定
   * - Connected
     - 已连接
     - State of a computer that answers now
     - Online, Reachable; 在线
   * - Not responding
     - 未响应
     - State of a computer that does not answer
     - Offline, Down, Unreachable; 离线, 掉线
   * - Agent
     - 智能体
     - The program that does a task's work
     - assistant, bot; 代理, 机器人, Agent in Chinese copy
   * - Hi
     - Hi
     - The agent on the phone
     - assistant; 助手
   * - Automation
     - 自动化
     - A task that starts on a schedule
     - cron job in everyday copy, routine; 定时任务
   * - Search
     - 搜索
     - Find tasks, projects, settings and commands
     - Command palette, Command Center, Quick pick; 命令面板, 命令中心
   * - Run on
     - 运行位置
     - Where a new task runs
     - Target, Destination; 目标
   * - Full conversation
     - 完整对话
     - The whole transcript of one task
     - transcript, log; 记录, 日志
   * - Advanced features
     - 高级功能
     - Settings group of switches that reveal coding and expert surfaces
     - Expert mode, Pro mode; 专业模式
   * - Coding tools
     - 编程工具
     - Switch: terminal, Git review, diffs, command output, branches,
       worktrees, editor buttons
     - Coding mode, Office mode; 编程模式, 办公模式
   * - Agent details
     - 智能体详情
     - Switch: model and mode in the composer, IDs, Roles
     - Expert details
   * - Automation details
     - 自动化详情
     - Switch: cron schedules and schedules created by agents
     - Advanced schedules
   * - Connections
     - 连接
     - Switch: MCP servers, hooks, commands, remote hosts, data sync, browser
       and computer control, ANet messages
     - Integrations; 集成
   * - Everyday
     - 日常
     - First-run choice: all advanced switches off
     - Office, General, Concise; 办公, 通用, 简洁
   * - Coding
     - 编程
     - First-run choice: Coding tools, Agent details and Connections on
     - Developer mode; 开发者模式
   * - Model service
     - 模型服务商
     - A provider of models
     - provider, vendor; 供应商, 提供商
   * - Reasoning effort
     - 思考强度
     - How much a model reasons before answering
     - Thought level, thinking budget; 思考等级, 思考级别
   * - Remote hosts
     - 远程主机
     - Computers ANet One reaches over SSH (Connections)
     - Remote devices; 远程设备
   * - Browser control
     - 浏览器控制
     - Agent control of a browser (Connections)
     - Browser Use
   * - Computer control
     - 电脑控制
     - Agent control of the desktop (Connections)
     - Computer Use
   * - Roles
     - 角色
     - Agent profiles used for subtasks (Agent details)
     - Subagents; 子智能体

The vocabulary names four approval actions: **Allow once** (允许一次),
**Allow in this task** (在此任务中允许), **Hold to allow** (按住以允许) and
**Deny** (拒绝); a high-risk approval needs one hold of 0.6 seconds and allows
once. ANet Hi uses these actions. ANet One 5.0.0 keeps the approval controls
of its earlier releases, described in :doc:`control`: the check box *Allow
for the rest of this task* and the dialog *Allow a high-risk request* for
requests of ANet Inbox, and *Always allow in this project* for its own agent,
which adds a rule for the whole project and is therefore not named *Allow in
this task*.

The check ``copy-terms`` of ``scripts/anet-checks.mjs`` applies part of the
*Never say* column to the message files: the whole column, less the words that
are too ambiguous to match safely, to the message files of the task modules,
and only the renamed words (in English "ANet Inbox"; in Chinese 您, 本机, 工作区,
会话, 代理, Agent and "ANet Inbox") to the other message files. Values outside
the task modules that still use other words of the column are listed, not
refused (:doc:`fork/checks`).

The four states
===============

A task has one of four states, and no other state is shown anywhere. The rules
are applied in order; the first that matches wins.

.. list-table::
   :header-rows: 1
   :widths: 16 12 72

   * - State
     - Chinese
     - Rule
   * - Needs you
     - 需要你
     - The task, or one of its subtasks, has an open request.
   * - Working
     - 进行中
     - A turn runs, input is queued to run, or a subtask works.
   * - Failed
     - 未完成
     - The last turn ended with an error, was stopped or was interrupted.
   * - Done
     - 已完成
     - Otherwise: the last turn ended normally, or no turn has ended yet.

*Can continue* (可继续) is not a fifth state. It is the detail of a Failed task
whose work resumes when a new message is sent: a turn interrupted by a restart,
a stopped turn, or an ended session of another computer that allows the owner
to continue it.

Each source of tasks maps onto the four states:

.. list-table::
   :header-rows: 1
   :widths: 18 22 22 20 18

   * - Source
     - Needs you
     - Working
     - Failed
     - Done
   * - Task of ANet One
     - an approval or a question waits
     - a turn runs, input is queued, or a subtask works
     - an error; stopped by the owner; interrupted by a restart, with *Can
       continue*
     - the last turn completed
   * - Session reported by another computer
     - the session waits, or lists an open request
     - the session works
     - ended with an error or cancelled
     - idle, or ended normally
   * - Task sent through ANet
     - an open request claims it
     - working or accepted
     - failed or cancelled
     - done
   * - Task delegated to another computer (ANet Inbox contract 1.3)
     - an open request of its child task
     - sent or accepted
     - refused, failed, cancelled or not started
     - done
   * - Task on the phone
     - an approval or a question waits
     - running, or queued on the phone
     - failed or stopped
     - completed
   * - Run of ANet Hi
     - ANet Hi asks the owner
     - running
     - failed or stopped
     - completed

The pure functions ``deriveTaskState`` of ANet One
(``packages/ui/src/task-list/domain/taskStates.ts``) and of ANet Hi
(``HiCore/Tasks/TaskState.swift``) implement the table and are tested against
the fixture below. The count of *Needs you* is computed by
``packages/ui/src/task-list/domain/needsYou.ts``.

Unread tasks
============

U1
    A task becomes unread when it enters Done or Failed while it is not on
    screen. On screen means that the task screen is shown in a focused window
    (desktop) or in the foreground (phone).
U2
    *Needs you* is not unread: it has its own count and its own place.
U3
    Only opening the task clears unread. Scrolling the list, hovering a row or
    a notification does not.
U4
    *Mark as unread* sets it again until the task is next opened.
U5
    Unread is kept on each device and is not synchronised.
U6
    An unread task shows a bold title and a small dot in the strong neutral
    before the state icon. It is never red.
U7
    A subtask never makes its parent unread on its own; its end shows in the
    parent task.
U8
    The Dock badge, the tray item and the Home tab badge count *Needs you*,
    never unread tasks.

The count of Needs you
======================

The *Needs you* count is the number of open requests the owner can answer on
this device. The sidebar, the Dock badge, the taskbar overlay and the tray item
of ANet One show the same number.

On the desktop:

* each task of this computer that is not archived counts its waiting approvals
  and questions;
* each request of ANet that is open and has not expired counts once, except
  the copy that ANet One itself sent to ANet for a task of this computer, so a
  request offered to the paired devices is counted once;
* the two parts are added.

On the phone, approvals, questions of other computers and questions of Hi are
counted once each by request; tasks queued on the phone are not requests and
are not counted.

The counts of the desktop and the phone match when *Offer permission requests
to my devices through ANet* is on (:menuselection:`Settings --> ANet -->
Sharing`). With it off, the phone counts only what it receives.

The shared fixture
==================

Both repositories hold the same file, which is the test input of both
implementations:

* ANet One: ``packages/ui/test/fixtures/task-states.json``, read by
  ``packages/ui/test/taskStates.test.ts``;
* ANet Hi: ``Packages/HiKit/Tests/HiCoreTests/Fixtures/task-states.json``,
  read by the HiCore tests.

Version 1 has the SHA-256 checksum
``772be1e7d144877cfde52e8951e52dc229e6396f696488a4b9fe827cab22cf74``. The file
is excluded from formatting so that the two copies stay byte-identical, and the
release checklist of ANet One compares the checksums of the two files before
tagging (:doc:`fork/release`).

The file has three parts:

``states``
    Inputs of ``deriveTaskState`` (open requests, running, outcome of the
    last turn, can continue) and the expected state and detail. Nine cases
    cover the order of the rules, a stopped task and a task interrupted by a
    restart (both Failed with *Can continue*), a task with no ended turn
    (Done), and *Can continue* outside Failed (ignored).
``desktopCount``
    Local tasks and requests of ANet with the expected desktop count: an
    archived task is excluded, the copy of ANet One's own request is dropped,
    an expired and a closed request are not counted. The expected count is 5.
``phoneCount``
    Approvals, questions of other computers and questions of Hi, with a
    request that appears in two lists and two queued tasks. The expected count
    is 4.
