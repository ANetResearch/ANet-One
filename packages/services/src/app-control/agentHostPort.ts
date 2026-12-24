/*
 * 本机协调器为会话控制提供的端口（spec-base 5.3、5.4）。agent-host 的协调器按结构实现它，Host 装配
 * 注入；app-control 不依赖 agent-host 模块。
 */

/** 发件人的权限上限（会话模式；与 agent-host 的 AgentHostCeiling 相同）。 */
export type AppControlCeiling = "plan" | "build" | "edit" | "guarded" | "yolo" | "unknown";

/** 权限上限的次序：plan 最窄，yolo 最宽（与 agent-host 的 AGENT_HOST_CEILING_RANK 相同）。 */
export const APP_CONTROL_CEILING_RANK: Readonly<
  Record<Exclude<AppControlCeiling, "unknown">, number>
> = { plan: 0, build: 1, edit: 2, guarded: 2, yolo: 3 };

/**
 * 发件人看到的一句话（与 agent-host 的 AGENT_HOST_FEEDBACK 相同；测试核对两处一致）。按实际的投递
 * 结果给出，不按请求的 behaviour。
 */
export const APP_CONTROL_DELIVERY_FEEDBACK = {
  joined: "Joined the current work; it will be read at the next step.",
  after: "Will be read after the current step.",
  started: "Delivered; the session starts working on it now.",
  ceilingNarrower: (sender: string, recipient: string) =>
    `Not delivered: this session works in ${sender} mode and the recipient in ${recipient} mode, which allows more. A message cannot gain permissions; ask the owner to send it.`,
  ceilingUnknown:
    "Not delivered: the permissions of this session or of the recipient could not be confirmed. Ask the owner to send it.",
} as const;

/** 协调器的会话引用（与 agent-host 的 AgentHostSessionRef 结构相同）。 */
export interface AppControlHostSessionRef {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly sessionId: string;
  readonly computer?: string;
}

/**
 * 本机协调器为会话控制提供的端口（spec-base 5.3、5.4；由 agent-host 实现、Host 装配注入）。
 * 缺省时会话控制照旧：不排队、不订阅、不登记信箱，ListComputers 为空，computer 只接受缺省。
 */
export interface AppControlAgentHostPort {
  resolveComputer(
    computer: string | undefined,
  ): Promise<
    | { readonly kind: "local" }
    | { readonly kind: "remote"; readonly aid: string; readonly name: string }
    | { readonly kind: "unavailable"; readonly reason: string }
  >;
  /**
   * CreateSession 到本人的另一台电脑（spec-base 6.6）。缺省时其他电脑不可用。协调器负责一跳、任务上限
   * （D5）、经 Inbox 发出与通知。
   */
  delegateCreation?(request: {
    readonly creator: AppControlHostSessionRef;
    readonly computer: { readonly aid: string; readonly name: string };
    readonly id: string;
    readonly title: string;
    readonly brief: string;
    readonly notify: boolean;
    stillWanted?(): Promise<boolean>;
  }): Promise<
    | {
        readonly kind: "delegated";
        readonly id: string;
        readonly computer: string;
        feedback: string;
      }
    | { readonly kind: "queued"; readonly feedback: string }
    | { readonly kind: "refused"; readonly reason: string; readonly feedback: string }
    | { readonly kind: "unavailable"; readonly reason: string }
  >;
  /** 这个创建者已知的子任务（同一请求的重试，即使 Inbox 暂时不在）：那台电脑的 AID 与名字。 */
  knownDelegation?(
    id: string,
    creator: AppControlHostSessionRef,
  ): { readonly aid: string; readonly name: string } | undefined;
  /** 会话从 source 分叉或由它创建：继承「运行着委托来的工作」，一跳规则据此拒绝再委托。 */
  inheritOrigin?(source: AppControlHostSessionRef, child: AppControlHostSessionRef): Promise<void>;
  listComputers(): Promise<
    readonly {
      readonly aid?: string;
      readonly name: string;
      readonly thisComputer: boolean;
      readonly available: boolean | null;
      readonly acceptsWork: boolean;
    }[]
  >;
  admitCreation(
    creator: AppControlHostSessionRef | undefined,
  ):
    | { readonly kind: "start"; readonly reservation: string }
    | { readonly kind: "queue"; readonly reason: "task" | "computer" }
    | { readonly kind: "refused"; readonly feedback: string };
  bindReservation(reservation: string, session: AppControlHostSessionRef | undefined): void;
  queueCreation(input: {
    readonly creator: AppControlHostSessionRef | undefined;
    readonly reason: "task" | "computer";
    readonly notify: boolean;
    start(): Promise<AppControlHostSessionRef | undefined>;
  }): { readonly position: number; readonly feedback: string };
  subscribe(input: {
    readonly subscriber: AppControlHostSessionRef;
    readonly target: AppControlHostSessionRef;
    readonly boundToParent: boolean;
    /** 缺省为全部事件；空数组只记下父子关系，不通知。 */
    readonly events?: readonly ("finished" | "failed" | "needs_you")[];
  }): { readonly status: "subscribed" | "refused"; readonly feedback: string };
  admitMessage(input: {
    readonly id: string;
    readonly recipient: AppControlHostSessionRef;
    readonly sender: { readonly kind: "session"; readonly session: AppControlHostSessionRef };
    readonly text: string;
    readonly behaviour: "join" | "after";
    readonly ceiling: AppControlCeiling;
  }): Promise<
    | {
        readonly status: "accepted";
        readonly id: string;
        readonly recipientWorking: boolean;
        readonly feedback: string;
      }
    | { readonly status: "retry"; readonly id: string; readonly feedback: string }
    | { readonly status: "duplicate" | "full"; readonly feedback: string }
  >;
  settleMessage(id: string, delivered: boolean): void;
  isWorking(session: AppControlHostSessionRef): boolean;
}
