/**
 * task-screen 模块合同：任务界面——标题栏与任务菜单、对话的折叠句、请求、药丸行、排队行、单一按钮的
 * 输入框，以及「新任务」与「运行位置」。
 *
 * 控件只在它依赖的服务存在时出现，从不以停用状态加一句缺少版本的说明出现。
 */
import type { TaskState } from "@/task-list/contract.js";

/** Services that controls of the task screen depend on; a control is absent while its service is. */
export interface TaskScreenCapabilities {
  /** Steering of the running turn: *Stop and send* and "Will be read at the next step.". */
  readonly steering: boolean;
  /** Delegation to another computer (`delegateTask`): *Move to another computer…*. */
  readonly delegation: boolean;
  /** Handover between devices: *Continue on phone*, *Open on {computer}*. */
  readonly handover: boolean;
  /** A second agent's review of a result: *Second opinion*. */
  readonly secondOpinion: boolean;
}

// ── Fold sentence (section 4.1) ──

/** The counts of a finished turn, in the order the sentence names them. */
export type FoldCountKind = "read" | "searched" | "ran" | "changed" | "started" | "used";

export type FoldCounts = Readonly<Record<FoldCountKind, number>>;

export interface FoldPart {
  readonly kind: FoldCountKind;
  readonly count: number;
}

/** At most three parts; `more` when further counts were left out ("… and more"). */
export interface FoldSentence {
  readonly parts: readonly FoldPart[];
  readonly more: boolean;
}

// ── Task menu (section 2.5.2) ──

export type TaskMenuItemId =
  | "pin"
  | "unpin"
  | "rename"
  | "markUnread"
  | "share"
  | "stop"
  | "archive"
  | "unarchive"
  | "continueOnPhone"
  | "moveToComputer"
  | "secondOpinion"
  | "copyTaskId"
  | "openModelSettings"
  | "restart"
  | "revealInFileManager"
  | "copyPath"
  | "copyTaskPath"
  | "copyLogPath"
  | "viewModelTrajectory";

export type TaskMenuEntry =
  | { readonly kind: "item"; readonly id: TaskMenuItemId }
  | { readonly kind: "divider" };

export interface TaskMenuInput {
  /** A task of this computer, or one of another computer (Inbox session, task, delegation). */
  readonly place: "local" | "other";
  readonly pinned: boolean;
  readonly archived: boolean;
  readonly state: TaskState;
  /**
   * The task's turn is running, whatever its derived state: a running turn that waits for the
   * owner is Needs you, yet it can be stopped (and cannot be archived).
   */
  readonly running?: boolean;
  /** A share service is set up (Settings > Data > Shares). */
  readonly shareAvailable: boolean;
  readonly agentDetails: boolean;
  readonly codingTools: boolean;
  /** Restart is offered for this task today (a running session of this computer). */
  readonly restartOffered: boolean;
  /** The model trajectory can be read for this task. */
  readonly trajectoryOffered: boolean;
  readonly capabilities: TaskScreenCapabilities;
}

// ── Pill row (section 4.1, T4) ──

export type TaskPill =
  | { readonly kind: "subtasks"; readonly working: number; readonly done: number }
  | { readonly kind: "steps"; readonly current: number; readonly total: number }
  | { readonly kind: "changed"; readonly files: number };

export interface TaskPillInput {
  /** Subtasks of the task; null when the source does not report them. */
  readonly subtasks: { readonly working: number; readonly done: number } | null;
  /** The task's plan; null without one. */
  readonly steps: { readonly completed: number; readonly total: number } | null;
  /** Files the task changed. */
  readonly changedFiles: number;
}

// ── Composer button (section 4.1, T6) ──

export type OneButtonAction = "send" | "stop" | "send-disabled";

export interface OneButtonInput {
  /** The composer holds text (or attachments) that can be sent. */
  readonly hasContent: boolean;
  /** A turn of the task runs. */
  readonly working: boolean;
  /** The composer allows sending now (connection, model, project ready). */
  readonly canSend: boolean;
  readonly steering: boolean;
}

export interface OneButtonView {
  readonly action: OneButtonAction;
  /** Items of the button's menu; empty for none. */
  readonly menu: readonly "stop-and-send"[];
}

// ── Header (section 2.5.1) ──

export interface TaskPlaceLine {
  /** "This computer" or the computer's name. */
  readonly place: string;
  /** The project name; null for No project. */
  readonly project: string | null;
  readonly state: TaskState;
  /** Shown as the detail of a Failed task. */
  readonly canContinue: boolean;
}

// ── New task and Run on (section 2.7) ──

export interface RunOnProject {
  readonly id: string;
  readonly name: string;
  /** Unix milliseconds of the last use, when known; the ten most recent are listed. */
  readonly usedAt?: number | null;
}

export interface RunOnRemoteHost {
  readonly id: string;
  readonly name: string;
}

/** One of the owner's other computers, as the Inbox lists it. */
export interface RunOnComputerInput {
  readonly aid: string;
  readonly name: string;
  /** Another person's computer: not a place to run the owner's tasks. */
  readonly peer: boolean;
  /** false: the computer does not answer; null: not known. */
  readonly reachable: boolean | null;
  /** The computer's Inbox features from its hello; null when not known. */
  readonly features: readonly string[] | null;
  /** The computer's projects (query `projects`); null when they were not read. */
  readonly projects: readonly RunOnProject[] | null;
}

export interface RunOnInput {
  readonly thisComputer: readonly RunOnProject[];
  readonly remoteHosts: readonly RunOnRemoteHost[];
  /** Settings > Advanced features > Connections. */
  readonly connections: boolean;
  readonly computers: readonly RunOnComputerInput[];
  readonly query: string;
}

export interface RunOnComputerEntry {
  readonly aid: string;
  readonly name: string;
  readonly selectable: boolean;
  readonly notResponding: boolean;
  /** The computer's projects (contract 1.3 `start` and `projects`); null: no submenu. */
  readonly projects: readonly RunOnProject[] | null;
}

export interface RunOnSections {
  readonly thisComputer: {
    readonly projects: readonly RunOnProject[];
    readonly noProject: boolean;
    readonly chooseFolder: boolean;
  };
  /** Null when the section is absent (Connections off or no remote host). */
  readonly remoteHosts: readonly RunOnRemoteHost[] | null;
  /** Null when the owner has no other computer. */
  readonly otherComputers: readonly RunOnComputerEntry[] | null;
}

export type RunOnTarget =
  | { readonly kind: "this"; readonly project: RunOnProject | null }
  | { readonly kind: "remote-host"; readonly host: RunOnRemoteHost }
  | {
      readonly kind: "computer";
      readonly aid: string;
      readonly name: string;
      readonly project: RunOnProject | null;
    };

// ── Delegation (Move to another computer…, lane one-inbox) ──

/**
 * The delegation port of the ANet Inbox service (lane one-inbox, contract 1.3). Read structurally:
 * *Move to another computer…* exists only when the service offers `delegateTask`.
 */
export interface TaskDelegationPort {
  listOwnerComputers(): Promise<
    | {
        readonly state: "connected";
        readonly supported: boolean;
        readonly computers: readonly {
          readonly aid: string;
          readonly name: string;
          readonly takesWork: boolean;
        }[];
      }
    | { readonly state: "unavailable" }
  >;
  delegateTask(request: {
    readonly computer: string;
    readonly brief: string;
    readonly title?: string;
    readonly session: {
      readonly workspacePath: string;
      readonly workspaceIdentity?: string | null;
      readonly sessionId: string;
    };
  }): Promise<
    | {
        readonly state: "connected";
        readonly result:
          | { readonly outcome: "sent" }
          | { readonly outcome: "refused"; readonly reason: string };
      }
    | { readonly state: "unavailable" }
  >;
}
