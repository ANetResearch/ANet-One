/**
 * native-surfaces 模块合同：系统通知、深链接、应用菜单、托盘与 Dock 的文案与路由。
 * 计数只用 task-list 的「需要你」计数，从不使用未读数。
 */

/** The system surfaces this module writes copy and routes for. */
export type NativeSurface = "notification" | "deep-link" | "menu" | "tray" | "dock";

// ---- Deep links (ia-spec 2.12.2): where a navigation link opens ----

export type NavigationRoute =
  /** The Needs you view; `requestId` selects a request no local task holds. */
  | { readonly open: "needs-you" }
  | { readonly open: "local-task"; readonly taskId: string; readonly requestId?: string }
  | {
      readonly open: "remote-task";
      readonly computer: string;
      readonly session?: string;
      readonly task?: string;
    }
  /** A request no local task is known to hold: the task's detail or Needs you, with it selected. */
  | { readonly open: "inbox-request"; readonly requestId: string; readonly inbox: string }
  /** The ANet page; the section id goes to requestANetPageOpen, which maps old ids (2.8.5) and "pair". */
  | { readonly open: "anet"; readonly section: string | null }
  | { readonly open: "settings"; readonly pageId: string }
  | { readonly open: "automations" }
  | { readonly open: "new-task" };

export interface NavigationRouteContext {
  /** The local task that holds an open request with this id, when this window knows one. */
  readonly localTaskOfRequest?: (requestId: string) => string | null;
}

// ---- Notifications (ia-spec 2.12.1) ----

export type NotificationKind = "approval" | "question" | "plan" | "request" | "failed" | "done";

/** Where the notification comes from: a task of this computer, or an Inbox (other computers, Inbox agents). */
export type NotificationSource = "local" | "inbox";

export interface NotificationSubject {
  readonly kind: NotificationKind;
  readonly source: NotificationSource;
  /** The task's title; null or empty for a request no task claims. */
  readonly taskTitle: string | null;
  /** The agent's name (Inbox requests without a task). */
  readonly agent?: string | null;
  /** The other computer's name, for requests of another computer. */
  readonly computer?: string | null;
  /**
   * approval: the tool; question: the question; plan: unused; request: the summary;
   * failed: the reason; done: the reply.
   */
  readonly detail?: string | null;
  /** A subtask (a child session) never notifies. */
  readonly isSubtask?: boolean;
  /** Done notifies only for tasks started on this computer (not on a phone or another computer). */
  readonly startedHere?: boolean;
}

/** The switches of Settings > Notifications that this module reads. */
export interface NotificationSwitches {
  /** "Show notifications" (store notificationEnabled). */
  readonly enabled: boolean;
  readonly notifyNeedsYou: boolean;
  readonly notifyFailed: boolean;
  readonly notifyDone: boolean;
}

export type FormatNotificationMessage = (
  descriptor: { id: string },
  values?: Record<string, string | number>,
) => string;

export interface NotificationCopy {
  readonly title: string;
  readonly body: string;
}

// ---- Bringing a local request into view (notification click, request link) ----

/** The request the task screen of `taskId` scrolls to once it shows the task. */
export interface LocalRequestFocus {
  readonly taskId: string;
  readonly requestId: string;
  /** When the focus was requested (ms). */
  readonly at: number;
}
