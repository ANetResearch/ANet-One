import { z } from "zod";

/**
 * 合同 1.2 的会话应答结构（inbox.query/1 的 sessions、session、transcript、entry；设计见
 * notes/inbox-contract-1.2.md）。规则同 inboxWire：只声明 ANet One 读取的字段，未知字段被丢弃，列表中
 * 格式不对的条目被跳过，Go 的 nil 切片（null）按空列表处理，可省略的字段缺省按「没有」处理。
 */

function listOf<T extends z.ZodType>(item: T) {
  return z
    .array(z.unknown())
    .nullish()
    .transform((entries) =>
      (entries ?? []).flatMap((entry) => {
        const parsed = item.safeParse(entry);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }),
    );
}

const optionalText = z.string().nullish();
const optionalNumber = z.number().nullish();

/** sessions 的 last。 */
export const wireSessionLastSchema = z.object({
  prompt: optionalText,
  reply: optionalText,
  step: optionalText,
  tool: optionalText,
  at: optionalNumber,
});

/** sessions 的一项（也是 session 应答中的会话）。 */
export const wireSessionSchema = z.object({
  id: z.string().min(1),
  thread: optionalText,
  app: optionalText,
  agent: optionalText,
  host: optionalText,
  label: optionalText,
  title: optionalText,
  state: optionalText,
  started: optionalNumber,
  updated: optionalNumber,
  turns: optionalNumber,
  task: optionalText,
  waiting: z.array(z.string()).nullish(),
  last: wireSessionLastSchema.nullish(),
  transcript: z.boolean().nullish(),
  resumable: z.boolean().nullish(),
  // 合同 1.3 特性 subtasks：父会话的键与子任务计数；1.2 与没有该特性的 Inbox 不给出。
  parent: optionalText,
  children: z
    .object({
      working: optionalNumber,
      waiting: optionalNumber,
      done: optionalNumber,
      failed: optionalNumber,
      // 子任务的待决请求：请求 id 的列表（Go 的 []string，没有时为空列表或 null）。
      asks: listOf(z.string().min(1)),
    })
    .nullish(),
});
export type WireSession = z.output<typeof wireSessionSchema>;

export const wireSessionsSchema = z.object({
  sessions: listOf(wireSessionSchema),
  more: z.boolean().nullish(),
});
export type WireSessions = z.output<typeof wireSessionsSchema>;

/** 一轮的里程碑：文字，或带 step / text、at、n、of 的对象。 */
export const wireSessionStepSchema = z.union([
  z.string(),
  z.object({
    step: optionalText,
    text: optionalText,
    at: optionalNumber,
    n: optionalNumber,
    of: optionalNumber,
  }),
]);
export type WireSessionStep = z.output<typeof wireSessionStepSchema>;

export const wireSessionTurnSchema = z.object({
  task: z.string().min(1),
  n: z.number().int(),
  title: optionalText,
  prompt: optionalText,
  origin: optionalText,
  state: optionalText,
  started: optionalNumber,
  ended: optionalNumber,
  result: optionalText,
  steps: listOf(wireSessionStepSchema),
  waiting: z.array(z.string()).nullish(),
});
export type WireSessionTurn = z.output<typeof wireSessionTurnSchema>;

/**
 * session 的应答：会话对象与它的 turns。设计写作「会话对象（同上）与 turns」；会话以 session 字段给出，
 * 也接受会话字段与 turns 平铺在同一对象中。
 */
export const wireSessionDetailSchema = z.preprocess(
  (value) => {
    if (value === null || typeof value !== "object") return value;
    const record = value as Record<string, unknown>;
    const nested = record.session;
    if (nested !== null && typeof nested === "object") return record;
    // Flat: the session's count of turns and the list of turns share the name; the list wins.
    const { turns, ...fields } = record;
    return {
      ...record,
      session: typeof turns === "number" ? { ...fields, turns } : fields,
    };
  },
  z.object({
    session: wireSessionSchema,
    turns: listOf(wireSessionTurnSchema),
    more: z.boolean().nullish(),
  }),
);
export type WireSessionDetail = z.output<typeof wireSessionDetailSchema>;

export const wireTranscriptToolSchema = z.object({
  id: optionalText,
  name: z.string(),
  label: optionalText,
  state: optionalText,
});

export const wireTranscriptEntrySchema = z.object({
  seq: z.number().int(),
  at: optionalNumber,
  turn: optionalNumber,
  role: z.string(),
  text: optionalText,
  cut: z.boolean().nullish(),
  tool: wireTranscriptToolSchema.nullish(),
  sub: z.boolean().nullish(),
});
export type WireTranscriptEntry = z.output<typeof wireTranscriptEntrySchema>;

export const wireTranscriptSchema = z.object({
  entries: listOf(wireTranscriptEntrySchema),
  first: optionalNumber,
  last: optionalNumber,
  more: z.boolean().nullish(),
});
export type WireTranscript = z.output<typeof wireTranscriptSchema>;

/** entry 的应答：输入可以是文字或 JSON 值（显示时按 JSON 缩进）；cut 指输入被截短。 */
export const wireTranscriptEntryDetailSchema = z.object({
  seq: optionalNumber,
  input: z.unknown().optional(),
  cut: z.boolean().nullish(),
  diff: optionalText,
  output: optionalText,
});
export type WireTranscriptEntryDetail = z.output<typeof wireTranscriptEntryDetailSchema>;

/**
 * POST /v1/tasks/{id}/message 的应答（合同 1.2 起可带 resumed 与新一轮的 id）。task 为 input、accepted，
 * 或（继续会话时）新一轮的任务 id。
 */
export const wireResumeSentSchema = z.object({
  id: z.string(),
  task: optionalText,
  resumed: z.boolean().nullish(),
  turn: optionalText,
});
export type WireResumeSent = z.output<typeof wireResumeSentSchema>;
