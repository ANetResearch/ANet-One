import type {
  ANetInboxAsk,
  ANetInboxAskOutcome,
  ANetInboxTask,
  ANetInboxTaskDetail,
} from "@anet-one/services";

/**
 * Tasks of every agent, as the local ANet Inbox reports them (pure functions;
 * specs/anet-inbox-link.md, "Tasks destination").
 */

export type ANetTaskStatus = "queued" | "running" | "waiting" | "done" | "failed" | "cancelled";

const ENDED: readonly string[] = ["done", "failed", "cancelled"];

export function isTaskEnded(task: Pick<ANetInboxTask, "state">): boolean {
  return ENDED.includes(task.state);
}

/**
 * The status shown for a task: waiting for the owner comes first, then the Inbox state. This
 * computer's Inbox says open and claimed; the mirror of another computer says queued, running and
 * waiting (a task whose requests are no longer listed as open is running).
 */
export function taskStatusOf(task: Pick<ANetInboxTask, "state" | "waiting">): ANetTaskStatus {
  if (task.state === "done" || task.state === "failed" || task.state === "cancelled") {
    return task.state;
  }
  if (task.waiting.length > 0) return "waiting";
  return task.state === "open" || task.state === "queued" ? "queued" : "running";
}

const STATUS_RANK: Record<ANetTaskStatus, number> = {
  waiting: 0,
  running: 1,
  queued: 2,
  failed: 3,
  done: 4,
  cancelled: 4,
};

/** Tasks that wait for the owner first, then running tasks, then ended ones; recent first. */
export function sortTasksForDisplay<T extends ANetInboxTask>(tasks: readonly T[]): T[] {
  return [...tasks].sort(compareTasksForDisplay);
}

export function compareTasksForDisplay(a: ANetInboxTask, b: ANetInboxTask): number {
  return (
    STATUS_RANK[taskStatusOf(a)] - STATUS_RANK[taskStatusOf(b)] ||
    b.updated - a.updated ||
    a.id.localeCompare(b.id)
  );
}

/** Ended tasks the Inbox still lists, after the open ones, without duplicates. */
export function mergeTaskLists<T extends ANetInboxTask>(
  open: readonly T[],
  ended: readonly T[],
  endedLimit: number,
  keyOf: (task: T) => string = (task) => task.id,
): T[] {
  const seen = new Set(open.map(keyOf));
  const recent = ended.filter((task) => !seen.has(keyOf(task))).slice(0, Math.max(0, endedLimit));
  return sortTasksForDisplay([...open, ...recent]);
}

/** The progress line of a task: the step, with "n of m" or a percentage when reported. */
export function taskProgressOf(
  task: Pick<ANetInboxTask, "progress">,
): { readonly step: string | null; readonly n: number; readonly of: number } | null {
  const progress = task.progress;
  if (!progress) return null;
  if (progress.n !== null && progress.of !== null && progress.of > 0) {
    return { step: progress.step, n: Math.min(progress.n, progress.of), of: progress.of };
  }
  if (progress.percent !== null) {
    return {
      step: progress.step,
      n: Math.round(Math.min(100, Math.max(0, progress.percent))),
      of: 100,
    };
  }
  return progress.step ? { step: progress.step, n: 0, of: 0 } : null;
}

/** The application of a task, for its label; unknown applications are shown as reported. */
export type ANetTaskApp =
  | "claude-code"
  | "anet-one"
  | "mcp"
  | "cli"
  | "scheduler"
  | "device"
  | "other";

export function taskAppOf(task: Pick<ANetInboxTask, "app">): ANetTaskApp {
  switch (task.app) {
    case "claude-code":
    case "anet-one":
    case "mcp":
    case "cli":
    case "scheduler":
      return task.app;
    case null:
      return "device";
    default:
      return "other";
  }
}

export type ANetTaskTimelineEntry =
  | {
      readonly kind: "agent";
      readonly key: string;
      readonly at: number;
      readonly text: string;
      /** status, result, notice, text and so on. */
      readonly messageKind: string;
      readonly state: string | null;
    }
  | {
      readonly kind: "owner";
      readonly key: string;
      readonly at: number;
      readonly text: string;
      readonly from: string | null;
      readonly taken: boolean;
    }
  | {
      readonly kind: "ask";
      readonly key: string;
      readonly at: number;
      readonly ask: ANetInboxAsk;
      readonly outcome: ANetInboxAskOutcome | null;
    };

/**
 * The conversation of a task, oldest first: the agent's messages (progress, notices, the result),
 * the owner's messages and the task's requests with their outcomes. Messages that repeat a request
 * (kind ask) appear once, as the request.
 */
export function taskTimelineOf(detail: ANetInboxTaskDetail): ANetTaskTimelineEntry[] {
  const askIds = new Set(detail.asks.map(({ ask }) => ask.id));
  const entries: ANetTaskTimelineEntry[] = [
    ...detail.messages.flatMap((message): ANetTaskTimelineEntry[] => {
      if (message.kind === "ask" && askIds.has(message.id)) return [];
      if (message.direction === "in" && message.kind !== "status") {
        return [
          {
            kind: "owner",
            key: `m:${message.id}`,
            at: message.at,
            text: message.text,
            from: message.peer,
            taken: true,
          },
        ];
      }
      const text = message.text || message.progress?.step || "";
      if (!text && !message.progress) return [];
      return [
        {
          kind: "agent",
          key: `m:${message.id}`,
          at: message.at,
          text,
          messageKind: message.kind,
          state: message.progress?.state ?? null,
        },
      ];
    }),
    ...detail.inputs.map(
      (input): ANetTaskTimelineEntry => ({
        kind: "owner",
        key: `i:${input.id}`,
        at: input.at,
        text: input.text,
        from: input.from,
        taken: input.taken,
      }),
    ),
    ...detail.asks.map(
      ({ ask, outcome }): ANetTaskTimelineEntry => ({
        kind: "ask",
        key: `a:${ask.id}`,
        at: ask.received,
        ask,
        outcome,
      }),
    ),
  ];
  return entries.sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}

/** A request of a task that still waits for an answer on this page. */
export function isAskOpen(
  entry: { readonly ask: ANetInboxAsk; readonly outcome: ANetInboxAskOutcome | null },
  nowSeconds: number,
): boolean {
  const state = entry.outcome?.state ?? entry.ask.state;
  return state === "waiting" && entry.ask.expires > nowSeconds;
}

/** The owner's message to a task: 1–4000 characters after trimming. */
export function isTaskMessageValid(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length > 0 && [...trimmed].length <= 4000;
}
