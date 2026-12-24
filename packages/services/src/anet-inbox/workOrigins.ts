import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { ANetInboxWorkOrigin } from "./oneContract.js";
import type { ANetInboxSessionTarget } from "./routerSupport.js";

/**
 * Where the tasks ANet One took from the Inbox came from: a device, or an agent on another of the
 * owner's computers. Kept in a small owner-only JSON file beside the other ANet Inbox files of
 * ANet One, so that the mark survives a restart; at most MAX_ORIGINS sessions, the oldest go first.
 */

export const MAX_ORIGINS = 500;

export interface WorkOrigins {
  get(sessionKey: string): ANetInboxWorkOrigin | null;
  /** The open task of a session (the work is not finished yet). */
  openTaskOf(sessionKey: string): string | null;
  set(sessionKey: string, origin: ANetInboxWorkOrigin, target?: ANetInboxSessionTarget): void;
  /** The work of the session is finished: the origin stays for display. */
  close(sessionKey: string): void;
  /** The session was never created (its creation failed): the origin is removed. */
  delete(sessionKey: string): void;
  /** Sessions whose work is not finished, with the session when it is known. */
  open(): readonly {
    readonly sessionKey: string;
    readonly origin: ANetInboxWorkOrigin;
    readonly target: ANetInboxSessionTarget | null;
  }[];
  /** Completes when the file has been read. */
  readonly ready: Promise<void>;
}

interface Stored {
  readonly origin: ANetInboxWorkOrigin;
  readonly target?: ANetInboxSessionTarget;
  open: boolean;
}

function isTarget(value: unknown): value is ANetInboxSessionTarget {
  if (!value || typeof value !== "object") return false;
  const target = value as Record<string, unknown>;
  return (
    typeof target.workspacePath === "string" &&
    typeof target.sessionId === "string" &&
    (target.workspaceIdentity === undefined || typeof target.workspaceIdentity === "string")
  );
}

function isOrigin(value: unknown): value is ANetInboxWorkOrigin {
  if (!value || typeof value !== "object") return false;
  const origin = value as Record<string, unknown>;
  return (
    (origin.kind === "device" || origin.kind === "computer") &&
    typeof origin.name === "string" &&
    typeof origin.taskId === "string" &&
    typeof origin.at === "number"
  );
}

export function createWorkOrigins(path: string | null): WorkOrigins {
  const entries = new Map<string, Stored>();
  let writing: Promise<void> = Promise.resolve();

  const ready = (async () => {
    if (!path) return;
    try {
      const parsed = JSON.parse(await readFile(path, "utf8")) as unknown;
      if (!parsed || typeof parsed !== "object") return;
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        const stored = value as { origin?: unknown; target?: unknown; open?: unknown } | null;
        if (stored && isOrigin(stored.origin) && !entries.has(key)) {
          entries.set(key, {
            origin: stored.origin,
            ...(isTarget(stored.target) ? { target: stored.target } : {}),
            open: stored.open === true,
          });
        }
      }
    } catch {
      // No file yet, or an unreadable one: start empty.
    }
  })();

  function save(): void {
    if (!path) return;
    const body = JSON.stringify(Object.fromEntries(entries));
    writing = writing
      .then(async () => {
        await mkdir(dirname(path), { recursive: true, mode: 0o700 });
        const temporary = `${path}.${process.pid}.tmp`;
        await writeFile(temporary, body, { mode: 0o600 });
        await rename(temporary, path);
      })
      .catch(() => undefined);
  }

  return {
    ready,
    get: (key) => entries.get(key)?.origin ?? null,
    openTaskOf: (key) => {
      const stored = entries.get(key);
      return stored?.open ? stored.origin.taskId : null;
    },
    set(key, origin, target) {
      entries.delete(key);
      entries.set(key, { origin, ...(target ? { target } : {}), open: true });
      while (entries.size > MAX_ORIGINS) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        entries.delete(oldest);
      }
      save();
    },
    close(key) {
      const stored = entries.get(key);
      if (!stored || !stored.open) return;
      stored.open = false;
      save();
    },
    delete(key) {
      if (entries.delete(key)) save();
    },
    open: () =>
      [...entries.entries()]
        .filter(([, stored]) => stored.open)
        .map(([sessionKey, stored]) => ({
          sessionKey,
          origin: stored.origin,
          target: stored.target ?? null,
        })),
  };
}
