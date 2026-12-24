import type {
  OneButtonInput,
  OneButtonView,
  TaskPill,
  TaskPillInput,
  TaskScreenCapabilities,
} from "@/task-screen/contract.js";

/** No service of section 0.2 is present. */
export const NO_TASK_SCREEN_CAPABILITIES: TaskScreenCapabilities = {
  steering: false,
  delegation: false,
  handover: false,
  secondOpinion: false,
};

/**
 * The gates of section 0.2 that the task screen reads, from what the services report:
 *
 * - steering: the runtime admits a message sent to the working turn as guidance
 *   (`inputRouting.mode === "guide"`, lane runtime and decision D3);
 * - delegation: the ANet Inbox service offers `delegateTask` (lane one-inbox);
 * - handover and second opinion: no service exists yet; they stay off.
 */
export function taskScreenCapabilitiesOf(input: {
  readonly inputRoutingMode: string | null | undefined;
  readonly inboxService: unknown;
}): TaskScreenCapabilities {
  const service = input.inboxService as { delegateTask?: unknown } | null | undefined;
  return {
    steering: input.inputRoutingMode === "guide",
    delegation: typeof service?.delegateTask === "function",
    handover: false,
    secondOpinion: false,
  };
}

/**
 * The pills above the composer (T4), in their fixed order: Subtasks, Steps, Changed files. A pill
 * appears only when it has content. Steps name the current step: the first one not completed, or
 * the last one when all are.
 */
export function taskPillsOf(input: TaskPillInput): TaskPill[] {
  const pills: TaskPill[] = [];
  const subtasks = input.subtasks;
  if (subtasks && subtasks.working + subtasks.done > 0) {
    pills.push({
      kind: "subtasks",
      working: Math.max(0, subtasks.working),
      done: Math.max(0, subtasks.done),
    });
  }
  const steps = input.steps;
  if (steps && steps.total > 0) {
    const completed = Math.min(Math.max(0, steps.completed), steps.total);
    pills.push({
      kind: "steps",
      current: completed >= steps.total ? steps.total : completed + 1,
      total: steps.total,
    });
  }
  if (input.changedFiles > 0) pills.push({ kind: "changed", files: input.changedFiles });
  return pills;
}

/**
 * The one button at the end of the composer (T6): with content it sends; empty while the task works
 * it stops; otherwise it is a disabled Send. *Stop and send* is in its menu while the task works,
 * there is content and the runtime supports steering.
 */
export function oneButtonOf(input: OneButtonInput): OneButtonView {
  if (input.hasContent) {
    return {
      action: input.canSend ? "send" : "send-disabled",
      menu: input.working && input.steering && input.canSend ? ["stop-and-send"] : [],
    };
  }
  if (input.working) return { action: "stop", menu: [] };
  return { action: "send-disabled", menu: [] };
}

/**
 * "Will be read at the next step." follows a message sent while the task works, when the runtime
 * reads such messages at the next step (steering, D3). Without steering today's queue copy stays.
 */
export function showsNextStepNotice(input: {
  readonly sentWhileWorking: boolean;
  readonly working: boolean;
  readonly steering: boolean;
}): boolean {
  return input.sentWhileWorking && input.working && input.steering;
}

/**
 * Whether a send arms "Will be read at the next step.": only a send that the runtime accepted
 * (`"sent"`), made while the task works with steering on, with the guide delivery (the default
 * delivery of a steering runtime, or `guide` asked for explicitly). A queued send (Cmd/Ctrl+Enter
 * reverses guide to queue), *Stop and send* (`startNow`), a blocked send, a send that asks for
 * confirmation and a local command never arm it.
 */
export function armsNextStepNotice(input: {
  readonly steering: boolean;
  readonly working: boolean;
  readonly requestedDelivery: "startNow" | "queue" | "guide" | undefined;
  readonly result: "sent" | "blocked" | "confirmationRequired" | "failed";
}): boolean {
  if (input.result !== "sent" || !input.steering || !input.working) return false;
  return input.requestedDelivery === undefined || input.requestedDelivery === "guide";
}

/**
 * Whether the runtime moved the armed message to another lane: once its queue item shows that it
 * was admitted to a lane other than guide, or that steering fell back, the notice no longer holds.
 * A message that is not in the queue (not yet projected, or already read) keeps the notice.
 */
export function nextStepNoticeRevoked(
  queueItems:
    | ReadonlyArray<{
        readonly sourceCommandId?: string;
        readonly delivery?: { readonly admitted?: string };
        readonly steer?: { readonly state?: string };
      }>
    | null
    | undefined,
  commandId: string | null,
): boolean {
  if (!commandId || !queueItems) return false;
  const item = queueItems.find((candidate) => candidate.sourceCommandId === commandId);
  if (!item) return false;
  return item.delivery?.admitted !== "guide" || item.steer?.state === "fellBack";
}
