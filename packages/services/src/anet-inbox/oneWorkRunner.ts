import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import { ANetInboxApiError, type ANetInboxClient } from "./inboxClient.js";
import type { ANetInboxWorkOrigin } from "./oneContract.js";
import type { WireOneWork } from "./oneWire.js";
import {
  clipBytes,
  clipCharacters,
  RESULT_CHARACTERS,
  TEXTS,
  TITLE_BYTES,
  workOriginOf,
  workTextOf,
} from "./oneWork.js";
import { sessionKeyOf, type ANetInboxSessionTarget } from "./routerSupport.js";
import { lifecycleOf, type ANetInboxTextLocale } from "./taskMapping.js";
import type { TranscriptPublisher } from "./transcriptPublisher.js";
import type { WorkOrigins } from "./workOrigins.js";

/**
 * Work taken from the Inbox (contract 1.3, spec-base 6.5 and 6.6): tasks started on a device and
 * subtasks delegated by another of the owner's computers, run as new ANet One sessions.
 *
 * - The origin is recorded before the session is created (with the session id the Host reserves),
 *   so that the task routing never sees the new session running without its task.
 * - The end of the session finishes the task with its result. A finish the Inbox did not record
 *   (no Inbox, a transport error, a server error) is kept and tried again with a growing delay,
 *   also while routing is switched off; a refusal (the task has ended already) closes it.
 * - Work that was open when ANet One stopped is looked up by its session's persisted state when
 *   the link becomes active, so that it is finished without waiting for its project to be opened.
 */

export interface ANetInboxStartSessionRequest {
  readonly projectId: string;
  /** The first message of the session. */
  readonly text: string;
  readonly title: string;
  readonly origin: ANetInboxWorkOrigin;
  /**
   * The session the Host reserved, called before the session is created and starts its first
   * turn. The session that is returned may differ only if the Host replaced the reservation.
   */
  onReserved?(target: ANetInboxSessionTarget): void;
}

/**
 * The persisted state of a session whose work was open when ANet One stopped:
 * - `live`: a runtime holds the session, its sessions index decides;
 * - `done`, `failed`: the last run ended so;
 * - `stopped`: no runtime runs it (it was stopped when ANet One quit);
 * - `gone`: the session was deleted.
 */
export type ANetInboxWorkFact = "live" | "done" | "failed" | "stopped" | "gone";

type FinishState = "done" | "failed" | "cancelled";

export interface WorkRunnerDeps {
  readonly origins: WorkOrigins;
  readonly publisher: TranscriptPublisher;
  startSession(request: ANetInboxStartSessionRequest): Promise<ANetInboxSessionTarget>;
  readFinalReply?(target: ANetInboxSessionTarget): Promise<string | null>;
  readWorkFacts?(
    targets: readonly ANetInboxSessionTarget[],
  ): Promise<ReadonlyMap<string, ANetInboxWorkFact>>;
  /** The local project of a published project id (ANet Tasks when empty), or null. */
  projectIdOf(key: string): Promise<string | null>;
  /** The client that finishes work: the link's, or the Inbox's while routing is off. */
  client(): ANetInboxClient | null;
  locale(): ANetInboxTextLocale;
  now(): number;
  readonly retryDelaysMs: readonly number[];
  noteFailure(what: string, error: unknown): void;
  noteSuccess(what: string): void;
}

export interface WorkRunner {
  take(client: ANetInboxClient, work: WireOneWork): Promise<void>;
  /** A session of a workspace changed (the sessions index). */
  sessionChanged(target: ANetInboxSessionTarget, summary: SessionSummary): void;
  /** The link became active: finish open work of an earlier start whose session has ended. */
  resume(): Promise<void>;
  /** Try the finishes the Inbox has not recorded yet, now. */
  flush(): void;
  /** Finishes not recorded yet (tests). */
  pendingCount(): number;
  dispose(): void;
}

interface Run {
  seenRunning: boolean;
  finishing: boolean;
}

interface Finish {
  readonly taskId: string;
  readonly sessionKey: string | null;
  readonly target: ANetInboxSessionTarget | null;
  readonly state: FinishState;
  readonly text: string;
  attempts: number;
  sending: boolean;
}

export function createWorkRunner(deps: WorkRunnerDeps): WorkRunner {
  const runs = new Map<string, Run>();
  const pending = new Map<string, Finish>();
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  function settle(finish: Finish): void {
    pending.delete(finish.taskId);
    if (finish.sessionKey === null) return;
    deps.origins.close(finish.sessionKey);
    runs.delete(finish.sessionKey);
    if (finish.target) deps.publisher.unlinkTask(finish.target);
  }

  function retryLater(): void {
    if (disposed || retryTimer || pending.size === 0) return;
    const attempts = Math.max(0, ...[...pending.values()].map((finish) => finish.attempts));
    const delays = deps.retryDelaysMs;
    const wait = delays[Math.min(Math.max(0, attempts - 1), delays.length - 1)] ?? 60_000;
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      flush();
    }, wait);
    retryTimer.unref?.();
  }

  async function send(finish: Finish): Promise<void> {
    if (disposed || finish.sending) return;
    const client = deps.client();
    if (!client) {
      finish.attempts += 1;
      retryLater();
      return;
    }
    finish.sending = true;
    try {
      await client.finishAgentTask(finish.taskId, { state: finish.state, text: finish.text });
      deps.noteSuccess("finish");
      settle(finish);
    } catch (error) {
      if (error instanceof ANetInboxApiError && error.httpStatus >= 400 && error.httpStatus < 500) {
        // The task has ended already (the owner cancelled it) or is unknown: nothing to report.
        settle(finish);
        return;
      }
      deps.noteFailure("finish", error);
      finish.attempts += 1;
      retryLater();
    } finally {
      finish.sending = false;
    }
  }

  function finishTask(
    taskId: string,
    state: FinishState,
    text: string,
    session: { key: string; target: ANetInboxSessionTarget | null } | null,
  ): Promise<void> {
    const finish: Finish = {
      taskId,
      sessionKey: session?.key ?? null,
      target: session?.target ?? null,
      state,
      text: clipCharacters(text, RESULT_CHARACTERS),
      attempts: 0,
      sending: false,
    };
    pending.set(taskId, finish);
    return send(finish);
  }

  function flush(): void {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = undefined;
    for (const finish of [...pending.values()]) void send(finish);
  }

  function fallbackOf(state: FinishState): string {
    const texts = TEXTS[deps.locale()];
    return state === "done" ? texts.done : state === "failed" ? texts.failed : texts.stopped;
  }

  async function resultOf(
    target: ANetInboxSessionTarget,
    preview: string | undefined,
    state: FinishState,
  ): Promise<string> {
    let text: string | null = null;
    try {
      text = (await deps.readFinalReply?.(target)) ?? null;
    } catch (error) {
      deps.noteFailure("result", error);
    }
    return text?.trim() || preview?.trim() || fallbackOf(state);
  }

  function claim(target: ANetInboxSessionTarget, origin: ANetInboxWorkOrigin): string {
    const key = sessionKeyOf(target);
    deps.origins.set(key, origin, target);
    runs.set(key, { seenRunning: false, finishing: false });
    return key;
  }

  function release(key: string): void {
    deps.origins.delete(key);
    runs.delete(key);
  }

  return {
    async take(client, work) {
      const texts = TEXTS[deps.locale()];
      let projectId: string | null;
      try {
        projectId = await deps.projectIdOf(work.project);
      } catch (error) {
        deps.noteFailure("project", error);
        projectId = null;
      }
      if (!projectId) {
        await finishTask(work.id, "failed", texts.noProject, null);
        return;
      }
      const origin = workOriginOf(work, Math.floor(deps.now() / 1000));
      // Set by the reservation callback (TypeScript does not follow the assignment there).
      let reserved = null as string | null;
      let target: ANetInboxSessionTarget;
      try {
        target = await deps.startSession({
          projectId,
          text: workTextOf(work, deps.locale()),
          title: clipBytes(work.title || work.text.split("\n")[0] || "", TITLE_BYTES),
          origin,
          // Before the first turn starts: the task routing must find the task of the session.
          onReserved: (reservation) => {
            reserved = claim(reservation, origin);
          },
        });
        deps.noteSuccess("start");
      } catch (error) {
        deps.noteFailure("start", error);
        if (reserved !== null) release(reserved);
        await finishTask(work.id, "failed", texts.notStarted, null);
        return;
      }
      const key = sessionKeyOf(target);
      if (reserved !== key) {
        if (reserved !== null) release(reserved);
        claim(target, origin);
      }
      try {
        const reply = await client.oneLinkWork(work.id, deps.publisher.tokensOf(target));
        deps.publisher.linkTask(target, work.id, reply.session);
        deps.noteSuccess("link");
      } catch (error) {
        deps.noteFailure("link", error);
        deps.publisher.linkTask(target, work.id, null);
      }
    },

    sessionChanged(target, summary) {
      const key = sessionKeyOf(target);
      const taskId = deps.origins.openTaskOf(key);
      if (!taskId) return;
      let run = runs.get(key);
      if (!run) {
        run = { seenRunning: false, finishing: false };
        runs.set(key, run);
      }
      const lifecycle = lifecycleOf(summary);
      if (lifecycle === "running") {
        run.seenRunning = true;
        return;
      }
      if (lifecycle === "idle" || run.finishing) return;
      if (!run.seenRunning && summary.lastOutcome === undefined) return;
      run.finishing = true;
      const state: FinishState =
        lifecycle === "done" ? "done" : lifecycle === "failed" ? "failed" : "cancelled";
      const session = { key, target };
      void resultOf(target, summary.lastAssistantPreview, state).then((text) =>
        finishTask(taskId, state, text, session),
      );
    },

    async resume() {
      if (!deps.readWorkFacts || disposed) return;
      const open = deps.origins
        .open()
        .filter((entry) => entry.target !== null && !runs.has(entry.sessionKey));
      if (open.length === 0) return;
      for (const entry of open)
        runs.set(entry.sessionKey, { seenRunning: false, finishing: false });
      let facts: ReadonlyMap<string, ANetInboxWorkFact>;
      try {
        facts = await deps.readWorkFacts(open.map((entry) => entry.target!));
      } catch (error) {
        deps.noteFailure("resume", error);
        // Looked up again at the next activation.
        for (const entry of open) {
          const run = runs.get(entry.sessionKey);
          if (run && !run.seenRunning && !run.finishing) runs.delete(entry.sessionKey);
        }
        return;
      }
      for (const entry of open) {
        const fact = facts.get(entry.sessionKey);
        const run = runs.get(entry.sessionKey);
        const taskId = deps.origins.openTaskOf(entry.sessionKey);
        // A live session is finished when its sessions index shows its end.
        if (!fact || fact === "live" || !run || run.finishing || run.seenRunning || !taskId) {
          continue;
        }
        run.finishing = true;
        const target = entry.target!;
        const session = { key: entry.sessionKey, target };
        if (fact === "gone") {
          await finishTask(taskId, "cancelled", TEXTS[deps.locale()].deleted, session);
          continue;
        }
        const state: FinishState =
          fact === "done" ? "done" : fact === "failed" ? "failed" : "cancelled";
        const text =
          state === "cancelled" ? fallbackOf(state) : await resultOf(target, undefined, state);
        await finishTask(taskId, state, text, session);
      }
    },

    flush,
    pendingCount: () => pending.size,

    dispose() {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = undefined;
    },
  };
}
