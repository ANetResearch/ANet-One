import { Event } from "@anet-one/rpc";
import { isProtectionEnabled } from "@anet-one/shared";
import {
  ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL,
  ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
  type ANetInboxAnswerRequest,
  type IANetInboxService,
} from "./contract.js";

/**
 * 手机远控（web-remote-replayable attachment）使用的 ANet Inbox 服务（specs/anet-inbox-link.md
 * 「Mobile remote control」）。
 *
 * 经 Host 的回答在 Inbox 看来是这台电脑的回答；按本人的审批模型，远程表面不能允许高风险请求：
 *
 * - 读取（状态、设备、面板、任务与路由策略）、发送消息、给任务发消息与取消任务照常转交；合同 1.2 的
 *   会话、精简记录与继续会话同样照常转交；
 * - 拒绝任何请求、回答低于高风险的请求（含合同 1.1 的问题、多选、多题与自由文本）照常转交；
 * - 允许高风险请求（风险 2 或原文外发；选择题中拒绝以外的选项、多选、每题取值或自由文本同样算
 *   允许）由 Host 拒绝，结果为 refused / remote_high_risk，回答不送达 Inbox；
 * - 转交的回答一律不带 hold、只取 once 范围（不转交 task 与 session 范围），并标明表面 remote-control：面板中找不到该请求（或风险
 *   与面板不一致）时，Inbox 自己也会以 needs_hold 或 remote_surface 拒绝未经本人确认的高风险允许；
 * - 路由策略只读：修改与恢复缺省由 Host 拒绝，结果为 refused / remote_read_only；
 * - 其他电脑只读：列表与刷新任务照常转交；加入、添加、检查（向对方声明本机）与移除改变本机与
 *   另一台电脑的关系，由 Host 拒绝（remote_read_only），不送达 Inbox；
 * - 协作授权只读：列表照常转交；创建与撤销改变谁能使用本机的 Agent，由 Host 拒绝
 *   （remote_read_only），不送达 Inbox；
 * - 其他电脑的任务照常可读、可回答（同样受上面的回答规则约束），给它们发消息、取消与新任务
 *   照常转交；合同 1.3 的 Run on（读取那台电脑的项目、在其中开始任务）同样照常转交；面板的变化信号照常转交，供手机即时重读；
 * - 其他 Agent 的系统通知只属于电脑本身的窗口，手机得到空事件。
 *
 * 判断只依赖 Host 为该 attachment 选定的实例，不依赖手机发来的任何字段。
 *
 * Settings > Security and control「Phone approval of high-risk requests」关闭时（只能在桌面上关闭），
 * 高风险请求的允许照常转交，带上手机界面确认对话框给出的 hold，不标明远程表面；开关在每次回答时读取。
 */
export function scopeANetInboxServiceForRemoteControl(
  service: IANetInboxService,
): IANetInboxService {
  const answerAsk: IANetInboxService["answerAsk"] = async (request: ANetInboxAnswerRequest) => {
    const restricted = isProtectionEnabled("remoteHighRiskApproval");
    const forwarded: ANetInboxAnswerRequest = {
      id: request?.id,
      inbox: request?.inbox,
      ...(request?.choice !== undefined ? { choice: request.choice } : {}),
      ...(request?.choices !== undefined ? { choices: request.choices } : {}),
      ...(request?.values !== undefined ? { values: request.values } : {}),
      ...(request?.text !== undefined ? { text: request.text } : {}),
      hold: !restricted && request?.hold === true,
      ...(restricted ? { via: "remote-control" as const } : {}),
    };
    const reply = await service.getPanel();
    if (reply.state !== "connected") return reply;
    const ask = reply.panel.asks.find(
      (item) => item.id === forwarded.id && item.inbox === forwarded.inbox,
    );
    const declines =
      ask !== undefined &&
      forwarded.choice === ask.deny &&
      !forwarded.choices?.length &&
      !forwarded.values?.length &&
      !forwarded.text;
    if (restricted && ask?.highRisk && !declines) {
      return {
        state: "connected",
        answer: { outcome: "refused", reason: ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL, by: null },
      };
    }
    return service.answerAsk(forwarded);
  };
  const readOnly = async () =>
    ({
      state: "connected",
      update: { outcome: "refused", reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL, routing: null },
    }) as const;
  const computerReadOnly = async () =>
    ({
      state: "connected",
      action: {
        outcome: "refused",
        reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
        detail: null,
        computer: null,
        tasks: null,
      },
    }) as const;
  return {
    getStatus: () => service.getStatus(),
    listDevices: () => service.listDevices(),
    getPanel: () => service.getPanel(),
    answerAsk,
    sendMessage: (request) => service.sendMessage(request),
    listTasks: (request) => service.listTasks(request),
    getTask: (request) => service.getTask(request),
    sendTaskMessage: (request) => service.sendTaskMessage(request),
    cancelTask: (request) => service.cancelTask(request),
    startHeldMessages: (request) => service.startHeldMessages(request),
    getRouting: () => service.getRouting(),
    updateRouting: readOnly,
    resetRouting: readOnly,
    listComputers: () => service.listComputers(),
    refreshComputer: (request) => service.refreshComputer(request),
    joinComputer: computerReadOnly,
    addPeerComputer: computerReadOnly,
    removeComputer: computerReadOnly,
    checkComputer: async () => ({
      state: "connected",
      check: {
        outcome: "refused",
        reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
        detail: null,
        name: null,
        version: null,
        contract: null,
        features: [],
        registeredContract: null,
      },
    }),
    listRemoteTasks: (request) => service.listRemoteTasks(request),
    getRemoteTask: (request) => service.getRemoteTask(request),
    sendRemoteTaskMessage: (request) => service.sendRemoteTaskMessage(request),
    cancelRemoteTask: (request) => service.cancelRemoteTask(request),
    submitRemoteTask: (request) => service.submitRemoteTask(request),
    // Run on (contract 1.3): reading another computer's projects and starting a task there are the
    // owner's new task, as submitRemoteTask is.
    listComputerProjects: (request) => service.listComputerProjects(request),
    startComputerTask: (request) => service.startComputerTask(request),
    onDidChangePanel: service.onDidChangePanel,
    listGrants: (request) => service.listGrants(request),
    createGrant: async () => ({
      state: "connected",
      result: {
        outcome: "refused",
        reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
        detail: null,
        problems: [],
        grant: null,
      },
    }),
    revokeGrant: async () => ({
      state: "connected",
      result: { outcome: "refused", reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL },
    }),
    // 合同 1.2 的会话：读取与继续会话照常转交（继续会话与给任务发消息同属本人的文字）。
    listSessions: (request) => service.listSessions(request),
    getSession: (request) => service.getSession(request),
    getTranscript: (request) => service.getTranscript(request),
    getTranscriptEntry: (request) => service.getTranscriptEntry(request),
    resumeSession: (request) => service.resumeSession(request),
    // 会话记录本机存储：读取照常；清除只在电脑上进行（与本机记录的删除相同）。
    readStoredSessions: (request) => service.readStoredSessions(request),
    readStoredSession: (request) => service.readStoredSession(request),
    readStoredTranscript: (request) => service.readStoredTranscript(request),
    readStoredTranscriptEntry: (request) => service.readStoredTranscriptEntry(request),
    // 手机可读存储的现状，但不能改变上限或清除（设置服务同样拒绝 anetInboxLogStoreLimitMb）。
    getLogStoreStatus: async () => ({ ...(await service.getLogStoreStatus()), readOnly: true }),
    clearLogStore: async () => ({
      outcome: "refused",
      reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
      status: { ...(await service.getLogStoreStatus()), readOnly: true },
    }),
    // Contract 1.3: reading is allowed; the switch "Accept work from agents on" and delegation are
    // made on the computer only; the phone is not a window of this computer (no presence).
    getOneStatus: () => service.getOneStatus(),
    listOwnerComputers: () => service.listOwnerComputers(),
    setAcceptWork: async () => ({
      state: "connected",
      result: {
        outcome: "refused",
        reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
        detail: null,
      },
    }),
    delegateTask: async () => ({
      state: "connected",
      result: {
        outcome: "refused",
        reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
        detail: null,
      },
    }),
    getDelegation: (request) => service.getDelegation(request),
    cancelDelegation: async () => ({ state: "connected", delegation: null }),
    reportPresence: async () => ({ ok: false }),
    getWorkOrigin: (request) => service.getWorkOrigin(request),
    onDidChangeDelegation: Event.None,
    onDidAnswerPermission: service.onDidAnswerPermission,
    onDidAnswerInteraction: service.onDidAnswerInteraction,
    // 系统通知只属于电脑本身的窗口：手机不启动面板的长轮询。
    onDidRequestAttention: Event.None,
    // ANet page: pairing, removing a device and the accept switch change who reaches this
    // computer; they are made on the computer only. The list of switches is read as usual.
    openPairing: async () => ({
      state: "connected",
      result: { outcome: "refused", reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL, detail: null },
    }),
    removeDevice: async () => ({
      state: "connected",
      result: { outcome: "refused", reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL, detail: null },
    }),
    listComputerAccept: () => service.listComputerAccept(),
    setComputerAccept: async () => ({
      state: "connected",
      result: { outcome: "refused", reason: ANET_INBOX_REMOTE_READ_ONLY_REFUSAL, detail: null },
    }),
  };
}
