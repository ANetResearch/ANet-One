import { createHash } from "node:crypto";
import type { ConversationRow } from "@anet-one/shared/anet-one-protocol-v4";
import type { WireOneEntry } from "./oneWire.js";

/**
 * Pure mapping from the rows of an ANet One conversation to the compact entries of contract 1.2
 * that the Inbox keeps as the copy of the session (spec-base 5.5, decision D2). The publisher
 * (transcriptPublisher.ts) owns the state and the calls.
 *
 * - User input, the agent's replies, tool calls, subagents and files become entries; reasoning,
 *   hooks and timeline markers stay on the computer.
 * - The row id is the entry's seq: it is stable within the conversation's log epoch.
 * - The turn is the ordinal of the row's turn among the turns the publisher has seen.
 * - Limits of the Inbox are applied before sending: 4,000 characters of text, 16 KiB of each
 *   detail; a tool's output only when the Inbox reports that a device may read it.
 */

/** contract.MaxEntryRunes */
export const ENTRY_TEXT_CHARACTERS = 4000;
/** contract.MaxDetailBytes */
export const ENTRY_DETAIL_BYTES = 16 * 1024;
/** contract.MaxActivityBytes: the label of a tool call. */
const TOOL_LABEL_BYTES = 120;
const TOOL_NAME_BYTES = 64;

/** An entry without its revision, as the mapping produces it. */
export type MappedEntry = Omit<WireOneEntry, "rev">;

function clipCharacters(value: string, max: number): { text: string; cut: boolean } {
  const characters = [...value];
  if (characters.length <= max) return { text: value, cut: false };
  return { text: characters.slice(0, max).join(""), cut: true };
}

/** At most max bytes of UTF-8, cut at a character boundary. */
export function clipBytes(value: string, max: number): { text: string; cut: boolean } {
  const bytes = Buffer.from(value, "utf8");
  if (bytes.length <= max) return { text: value, cut: false };
  let end = max;
  while (end > 0 && (bytes[end]! & 0xc0) === 0x80) end -= 1;
  return { text: bytes.subarray(0, end).toString("utf8"), cut: true };
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function secondsOf(timestamp: number): number {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 0;
  // Rows carry milliseconds; contract entries carry Unix seconds.
  return Math.floor(timestamp > 1e11 ? timestamp / 1000 : timestamp);
}

const LABEL_KEYS = [
  "description",
  "command",
  "file_path",
  "path",
  "notebook_path",
  "pattern",
  "query",
  "url",
  "prompt",
] as const;

/** A short label for a tool call: the most telling field of its input. */
export function toolLabelOf(input: unknown, inputText: string): string {
  let value: unknown = input;
  if (value === undefined && inputText) {
    try {
      value = JSON.parse(inputText);
    } catch {
      value = undefined;
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    for (const key of LABEL_KEYS) {
      const field = record[key];
      if (typeof field === "string" && field.trim()) {
        return clipBytes(oneLine(field), TOOL_LABEL_BYTES).text;
      }
    }
  }
  return "";
}

type ToolState = NonNullable<WireOneEntry["tool"]>["state"];

function toolStateOf(
  status: string,
  error: { readonly code: string; readonly message: string } | undefined,
): ToolState {
  switch (status) {
    case "success":
      return "done";
    case "error":
    case "cancelled":
      return error && /denied|reject|refus/i.test(`${error.code} ${error.message}`)
        ? "denied"
        : "error";
    default:
      return "running";
  }
}

function detail(
  value: string | undefined,
): { readonly text: string; readonly cut: boolean } | null {
  if (!value) return null;
  return clipBytes(value, ENTRY_DETAIL_BYTES);
}

/** The turn ordinals of a session: a turn id gets the next ordinal when it is first seen. */
export class TurnOrdinals {
  private readonly ordinals = new Map<string, number>();
  private next = 1;

  of(turnId: string): number {
    if (!turnId) return 0;
    let ordinal = this.ordinals.get(turnId);
    if (ordinal === undefined) {
      ordinal = this.next;
      this.next += 1;
      this.ordinals.set(turnId, ordinal);
      // Bounded: very old turns lose their ordinal, which only affects grouping on devices.
      if (this.ordinals.size > 4096) {
        const oldest = this.ordinals.keys().next().value;
        if (oldest !== undefined) this.ordinals.delete(oldest);
      }
    }
    return ordinal;
  }
}

/** How the origin of input that the owner did not write is shown on devices. */
const ORIGIN_TEXTS = {
  en: {
    fromSession: "Message from {sender}",
    anotherSession: "another session",
  },
  zh: {
    fromSession: "来自 {sender} 的消息",
    anotherSession: "另一个会话",
  },
} as const;

export interface EntryContext {
  /** The Inbox's tool_output flag: without it no output is sent. */
  readonly toolOutput: boolean;
  /**
   * The row of the conversation's first input when an agent wrote it (the brief of a subtask
   * delegated by another computer): it is an event, not the owner's message.
   */
  readonly agentInputRowId?: number | null;
  readonly locale?: "en" | "zh";
}

/**
 * The role of input: only the owner's own messages (typed, or guided into a running turn) are
 * `user`. Messages from other sessions or subagents, background results and synthetic input are
 * `event`, so that a device or an agent reading the copy never takes them for the owner's words.
 */
function inputEntryOf(
  row: Extract<ConversationRow, { kind: "userInput" }>,
  context: EntryContext,
): Pick<MappedEntry, "role" | "text" | "cut"> | null {
  if (!row.text.trim()) return null;
  const owner = row.origin === "realUser" && row.rowId !== context.agentInputRowId;
  let value = row.text;
  if (row.origin === "mailbox") {
    const texts = ORIGIN_TEXTS[context.locale ?? "en"];
    const sender = oneLine(row.originMeta?.senderLabel ?? "") || texts.anotherSession;
    value = `${texts.fromSession.replace("{sender}", sender)}\n\n${row.text}`;
  }
  const clipped = clipCharacters(value, ENTRY_TEXT_CHARACTERS);
  return {
    role: owner ? "user" : "event",
    text: clipped.text,
    ...(clipped.cut ? { cut: true } : {}),
  };
}

/** The entry of a row, or null when the row stays on the computer. */
export function entryOfRow(
  row: ConversationRow,
  turns: TurnOrdinals,
  contextOrToolOutput: EntryContext | boolean,
): MappedEntry | null {
  const context: EntryContext =
    typeof contextOrToolOutput === "boolean"
      ? { toolOutput: contextOrToolOutput }
      : contextOrToolOutput;
  const toolOutput = context.toolOutput;
  if (row.kind === "unreadable" || row.rowId <= 0) return null;
  const base = {
    seq: row.rowId,
    at: secondsOf(row.createdAt),
    turn: turns.of(row.turnId),
  };
  switch (row.kind) {
    case "userInput": {
      const input = inputEntryOf(row, context);
      return input ? { ...base, ...input } : null;
    }
    case "assistantText": {
      if (!row.text.trim()) return null;
      const clipped = clipCharacters(row.text, ENTRY_TEXT_CHARACTERS);
      return {
        ...base,
        role: "agent",
        text: clipped.text,
        ...(clipped.cut ? { cut: true } : {}),
      };
    }
    case "toolCall": {
      const input = detail(row.inputText);
      const output = toolOutput ? detail(row.output?.text) : null;
      return {
        ...base,
        role: "tool",
        tool: {
          id: clipBytes(row.toolCallId, 128).text,
          name: clipBytes(row.toolName || "Tool", TOOL_NAME_BYTES).text,
          label: toolLabelOf(row.input, row.inputText),
          state: toolStateOf(row.status, row.error),
        },
        ...(input ? { input: input.text, ...(input.cut ? { input_cut: true } : {}) } : {}),
        ...(output ? { output: output.text, ...(output.cut ? { output_cut: true } : {}) } : {}),
      };
    }
    case "subagent": {
      const state: ToolState =
        row.status === "success" ? "done" : row.status === "running" ? "running" : "error";
      return {
        ...base,
        role: "tool",
        tool: {
          id: clipBytes(row.parentToolCallId ?? `subagent-${row.rowId}`, 128).text,
          name: "Agent",
          label: clipBytes(oneLine(row.summaryText || row.subagentType), TOOL_LABEL_BYTES).text,
          state,
        },
      };
    }
    case "artifact":
      return {
        ...base,
        role: "event",
        text: clipCharacters(row.displayName, 200).text,
      };
    default:
      return null;
  }
}

/** A fingerprint of an entry's content: an unchanged entry is not sent again. */
export function entryFingerprint(entry: MappedEntry): string {
  return createHash("sha256").update(JSON.stringify(entry)).digest("base64url").slice(0, 22);
}

const TOKEN = /^[A-Za-z0-9._:-]+$/u;

/**
 * A token of the Inbox ([A-Za-z0-9._:-], at most max characters): the value itself when it is
 * one, otherwise a prefix and a hash of it.
 */
export function tokenOf(value: string, max: number, prefix: string): string {
  if (value.length <= max && TOKEN.test(value)) return value;
  const hash = createHash("sha256").update(value).digest("hex");
  return `${prefix}${hash}`.slice(0, max);
}

/**
 * The epoch of the copy: the conversation's log epoch and the publisher's start. A new log epoch
 * (the CLI renumbered the rows) or a restart of the publisher (its revisions start again) starts a
 * new copy.
 */
export function copyEpochOf(logEpoch: string, publisherStart: string): string {
  return `e${createHash("sha256").update(`${logEpoch}\u0000${publisherStart}`).digest("hex").slice(0, 24)}`;
}
