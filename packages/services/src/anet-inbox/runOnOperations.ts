import { randomBytes } from "node:crypto";
import { ANetInboxTransportError } from "./inboxClient.js";
import type { ANetInboxRemoteSendResult } from "./remoteContract.js";
import {
  ANET_INBOX_RUN_ON_NOT_RESPONDING,
  type ANetInboxComputerProjects,
  type IANetInboxRunOnOperations,
} from "./runOnContract.js";
import {
  checkId,
  checkText,
  invalidRequest,
  isRefusal,
  isUnsupported,
  MAX_INBOX_LENGTH,
  type WithInbox,
} from "./serviceSupport.js";

/**
 * Run on (runOnContract.ts) through the Inbox's local interface. The Inbox asks the other computer
 * and waits for it up to 20 seconds; the client allows the remote deadline. Refusals are results,
 * transport failures of this Inbox are reported by withInbox as offline.
 */

/** contract.MaxTokenBytes and its alphabet: the key of a project. */
const PROJECT_KEY = /^[A-Za-z0-9._:-]{1,64}$/u;
/** contract.MaxIDLen and its alphabet: the id of a start, which becomes the task's id. */
const START_ID = /^[A-Za-z0-9._:-]{1,23}$/u;
/** The Inbox clips the title to contract.MaxTitleBytes; longer input is refused here. */
const MAX_TITLE_LENGTH = 1_000;
/** Pause before the one repeat of a start whose connection broke (the Inbox restarting). */
const REPEAT_PAUSE_MS = 500;

/**
 * This Inbox's codes for a computer that did not answer (its hello on a stale record, before
 * anything was sent), reported as one reason: the interface shows it as not responding, not as a
 * refusal by that computer.
 */
const NOT_RESPONDING = new Set(["timeout", "unreachable"]);

function reasonOf(code: string): string {
  return NOT_RESPONDING.has(code) ? ANET_INBOX_RUN_ON_NOT_RESPONDING : code;
}

function unsupported(reason: string, detail: string | null): ANetInboxComputerProjects {
  return { supported: false, projects: [], reason: reasonOf(reason), detail };
}

function refusedHere(reason: string, detail: string | null): ANetInboxRemoteSendResult {
  return { outcome: "refused", id: null, reason: reasonOf(reason), detail };
}

/** A new id for a start: "m-" and 20 hexadecimal digits, within contract.MaxIDLen. */
function newStartId(): string {
  return `m-${randomBytes(10).toString("hex")}`;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function checkComputer(value: unknown): string {
  const computer = checkId(value, "computer", MAX_INBOX_LENGTH, false).trim();
  if (!computer) throw invalidRequest("computer");
  return computer;
}

export function createRunOnOperations(withInbox: WithInbox): IANetInboxRunOnOperations {
  return {
    listComputerProjects: async (request) => {
      const computer = checkComputer(request?.computer);
      return withInbox(async (client): Promise<ANetInboxComputerProjects> => {
        try {
          const wire = await client.computerProjects({ computer });
          return {
            supported: true,
            features: wire.features,
            projects: wire.projects.map((project) => ({
              id: project.id,
              name: project.name || project.id,
              opened: project.opened > 0 ? project.opened : null,
              tasks: project.tasks,
            })),
            reason: null,
            detail: null,
          };
        } catch (error) {
          // This Inbox predates 0.4: it has no such path.
          if (isUnsupported(error)) return unsupported("not_supported", null);
          if (isRefusal(error)) return unsupported(error.code, error.detail || null);
          throw error;
        }
      });
    },
    startComputerTask: async (request) => {
      const computer = checkComputer(request?.computer);
      const text = checkText(request?.text);
      const project = request?.project;
      if (project !== undefined && (typeof project !== "string" || !PROJECT_KEY.test(project))) {
        throw invalidRequest("project");
      }
      const title = request?.title;
      if (title !== undefined && (typeof title !== "string" || title.length > MAX_TITLE_LENGTH)) {
        throw invalidRequest("title");
      }
      const requestId = request?.id;
      if (requestId !== undefined && (typeof requestId !== "string" || !START_ID.test(requestId))) {
        throw invalidRequest("id");
      }
      const trimmedTitle = title?.trim() ?? "";
      // One id per start: the Inbox starts the task once for it, so a repeat never adds a task.
      const id = requestId ?? newStartId();
      const body = {
        id,
        computer,
        text,
        ...(project ? { project } : {}),
        ...(trimmedTitle ? { title: trimmedTitle } : {}),
      };
      return withInbox(async (client) => {
        try {
          let wire;
          try {
            wire = await client.startComputerTask(body);
          } catch (error) {
            // The connection broke during the call (the Inbox restarting): the outcome is unknown,
            // so the start is asked once more under the same id, which reads it.
            if (
              !(error instanceof ANetInboxTransportError) ||
              error.reason !== "connection-failed"
            ) {
              throw error;
            }
            await pause(REPEAT_PAUSE_MS);
            wire = await client.startComputerTask(body);
          }
          let sent: ANetInboxRemoteSendResult;
          if (wire.state === "accepted" || wire.state === "queued") {
            // queued: the Inbox delivers it when the computer answers.
            sent = {
              outcome: "sent",
              id: wire.id,
              reason: null,
              detail: wire.state === "queued" ? wire.message || null : null,
            };
          } else if (wire.state === "refused") {
            sent = {
              outcome: "refused",
              id: wire.id,
              reason: wire.reason || "refused",
              detail: wire.message || null,
            };
          } else {
            // A state this service does not know is not reported as sent.
            sent = {
              outcome: "refused",
              id: wire.id,
              reason: "bad_reply",
              detail: wire.state || null,
            };
          }
          return { sent };
        } catch (error) {
          if (isUnsupported(error)) return { sent: refusedHere("not_supported", null) };
          if (isRefusal(error)) return { sent: refusedHere(error.code, error.detail || null) };
          throw error;
        }
      });
    },
  };
}
