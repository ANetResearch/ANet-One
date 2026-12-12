import { z } from "zod";

/**
 * ANet Inbox 本机接口的应答结构（Inbox 源码 internal/localapi、internal/core、internal/store、
 * contract）。只声明 ANet One 读取的字段：未知字段被丢弃，列表中格式不对的条目被跳过，
 * 与契约「接收方忽略不认识的字段」一致。Go 的 nil 切片编码为 null，列表一律按空列表处理。
 */

/** 列表：null 或缺省为空列表；逐项校验，跳过格式不对的条目。 */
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

const optionalText = z.string().optional();

/** contract.Question（1.1，form questions 的一题）。 */
export const wireQuestionSchema = z.object({
  text: z.string(),
  header: optionalText,
  options: listOf(z.object({ label: z.string(), desc: optionalText })),
  multi: z.boolean().optional(),
  free: z.number().int().optional(),
});
export type WireQuestion = z.output<typeof wireQuestionSchema>;

export const wireAskSchema = z.object({
  type: z.string(),
  risk: z.number().int(),
  kind: optionalText,
  category: optionalText,
  expires: z.number(),
  options: z.array(z.string()).nullish(),
  deny: z.number().int(),
  scopes: z.array(z.string()).nullish(),
  reason: optionalText,
  detail: optionalText,
  preview: optionalText,
  // 合同 1.1：表单与其参数；1.0 的 Inbox 不给出这些字段。
  form: optionalText,
  free: z.number().int().optional(),
  multi: z.object({ min: z.number().int(), max: z.number().int() }).nullish(),
  questions: listOf(wireQuestionSchema),
  default: z.number().int().nullish(),
  src: optionalText,
});
export type WireAsk = z.output<typeof wireAskSchema>;

/** contract.Status（1.1 增加 ev、pct、ask）。 */
export const wireStatusObjectSchema = z.object({
  state: z.string(),
  step: optionalText,
  ev: optionalText,
  n: z.number().int().optional(),
  of: z.number().int().optional(),
  pct: z.number().optional(),
  ask: optionalText,
});
export type WireStatusObject = z.output<typeof wireStatusObjectSchema>;

/** contract.TaskObject（1.1）：消息所属任务的描述。 */
export const wireTaskObjectSchema = z.object({
  title: optionalText,
  app: optionalText,
  from: optionalText,
  host: optionalText,
  started: z.number().optional(),
  after: optionalText,
});

export const wireMessageSchema = z.object({
  id: z.string(),
  kind: z.string(),
  at: z.number(),
  text: optionalText,
  reply_to: optionalText,
  thread: optionalText,
  agent: optionalText,
  title: optionalText,
  status: wireStatusObjectSchema.optional(),
  result: z.object({ state: z.string() }).optional(),
  ask: wireAskSchema.optional(),
  task: wireTaskObjectSchema.nullish(),
  pri: z.number().int().optional(),
});
export type WireMessage = z.output<typeof wireMessageSchema>;

export const wireDeviceSchema = z.object({
  aid: z.string(),
  kind: z.string(),
  name: z.string(),
  max_risk: z.number().int(),
  added: z.number(),
  via: optionalText,
  last_seen: z.number().optional(),
});
export type WireDevice = z.output<typeof wireDeviceSchema>;

export const wireStatusSchema = z.object({
  aid: z.string(),
  name: z.string(),
  version: z.string(),
  devices: listOf(wireDeviceSchema),
  pending: z.array(z.unknown()).nullish(),
  node_up: z.boolean(),
  node_version: optionalText,
  // 合同 1.1（Inbox 0.2.0 起）：合同版本与 Inbox 实现的特性；0.1.0 不给出。
  contract: optionalText,
  features: z.array(z.string()).nullish(),
});
export type WireStatus = z.output<typeof wireStatusSchema>;

export const wireDevicesSchema = z.object({ devices: listOf(wireDeviceSchema) });

export const wirePanelItemSchema = z.object({
  id: z.string(),
  inbox: z.string(),
  inbox_name: z.string(),
  message: wireMessageSchema,
  state: z.string(),
  verdict: z.unknown().optional(),
  received: z.number(),
});
export type WirePanelItem = z.output<typeof wirePanelItemSchema>;

export const wireUpstreamSchema = z.object({
  aid: z.string(),
  name: z.string(),
  /** Inbox 0.3.0：另一个人的电脑（协作授权）。 */
  peer: z.boolean().optional(),
});

export const wirePanelSchema = z.object({
  seq: z.number(),
  name: z.string(),
  asks: listOf(wirePanelItemSchema),
  recent: listOf(wirePanelItemSchema),
  inboxes: listOf(wireUpstreamSchema),
});
export type WirePanel = z.output<typeof wirePanelSchema>;

export const wireStoredMessageSchema = z.object({
  peer: optionalText,
  dir: z.string(),
  received: z.number(),
  message: wireMessageSchema,
});
export type WireStoredMessage = z.output<typeof wireStoredMessageSchema>;

export const wireMessagesSchema = z.object({ messages: listOf(wireStoredMessageSchema) });

/** contract.Ack：本机请求的仲裁结果，或发往上游时的 {state: "queued"}。 */
export const wireAckSchema = z.object({
  id: z.string(),
  state: z.string(),
  accepted: z.boolean().optional(),
  reason: optionalText,
  by: optionalText,
  choice: z.number().int().optional(),
});
export type WireAck = z.output<typeof wireAckSchema>;

export const wireSentSchema = z.object({ id: z.string() });
export const wireNotifiedSchema = z.object({ id: z.string(), devices: z.number().int() });

/**
 * localapi.AskResult：POST /v1/ask 与 GET /v1/ask 的应答。state 为 waiting、allowed、denied、
 * chosen、expired、cancelled；已决定时带 choice、option、scope 与决定方名称 by。
 */
export const wireAskResultSchema = z.object({
  id: z.string().min(1),
  state: z.string(),
  choice: z.number().int().optional(),
  option: optionalText,
  scope: optionalText,
  by: optionalText,
  expires: z.number(),
  // 合同 1.1：问题类表单的回答（每题所选的标签或自由文本）、多选、文字、回答的表面与授权。
  text: optionalText,
  choices: z.array(z.number().int()).nullish(),
  values: z.array(z.array(z.string()).nullish()).nullish(),
  via: optionalText,
  grant: optionalText,
  until: z.number().optional(),
  form: optionalText,
});
export type WireAskResult = z.output<typeof wireAskResultSchema>;

/** POST /v1/ask/cancel 的确认。 */
export const wireOkSchema = z.object({ ok: z.boolean() });

/**
 * core.AskRequest 中 ANet One 使用的字段（JSON 名与 Inbox 一致）。type 缺省为 approval，
 * options 缺省为 Inbox 按其语言给出的「允许一次 / 拒绝」，ttl_s 缺省按 Inbox 配置。
 */
export interface WireAskRequest {
  readonly text: string;
  readonly thread?: string;
  readonly agent?: string;
  readonly type?: "approval" | "choice";
  readonly risk: number;
  readonly category?: string;
  readonly options?: readonly string[];
  readonly reason?: string;
  readonly detail?: string;
  readonly source?: string;
  readonly ttl_s?: number;
  /** 合同 1.1：请求所属的 Agent 任务（POST /v1/agent/tasks 的 id）与其应用。 */
  readonly task_id?: string;
  readonly app?: string;
  readonly form?: string;
  readonly free?: number;
  readonly multi?: { readonly min: number; readonly max: number };
  readonly questions?: readonly {
    readonly text: string;
    readonly header?: string;
    readonly options?: readonly { readonly label: string; readonly desc?: string }[];
    readonly multi?: boolean;
    readonly free?: number;
  }[];
}

/** POST /v1/agent/tasks 的应答（Inbox 0.2.0）。 */
export const wireAgentTaskSchema = z.object({
  id: z.string().min(1),
  fresh: z.boolean().optional(),
  state: z.string().optional(),
  provisional: z.boolean().optional(),
});
export type WireAgentTask = z.output<typeof wireAgentTaskSchema>;

/** store.Input：本人发给任务的一条消息。 */
export const wireInputSchema = z.object({
  task_id: optionalText,
  id: z.string(),
  text: z.string(),
  at: z.number(),
  from: optionalText,
  taken: z.boolean().optional(),
});
export type WireInput = z.output<typeof wireInputSchema>;

/** GET /v1/agent/tasks/{id}/inbound 的应答。 */
export const wireInboundSchema = z.object({
  inputs: listOf(wireInputSchema),
  state: optionalText,
  ended: z.boolean().optional(),
});
export type WireInbound = z.output<typeof wireInboundSchema>;

/** POST /v1/turns 的应答。 */
export const wireTurnSchema = z.object({
  task: z.string().optional(),
  state: optionalText,
  provisional: z.boolean().optional(),
});

/** core.TaskInfo：本人看到的一个任务。 */
export const wireTaskInfoSchema = z.object({
  id: z.string().min(1),
  thread: z.string(),
  title: z.string(),
  text: optionalText,
  state: z.string(),
  app: optionalText,
  agent: optionalText,
  from: optionalText,
  after: optionalText,
  created: z.number(),
  updated: z.number(),
  progress: wireStatusObjectSchema.nullish(),
  result: optionalText,
  waiting: z.array(z.string()).nullish(),
  held: z.number().int().optional(),
  // 合同 1.2（接收方声明 session）：会话键、轮次、遮盖后的提示与提示的来源。
  session: z.string().nullish(),
  turn: z.number().int().nullish(),
  prompt: z.string().nullish(),
  origin: z.string().nullish(),
});
export type WireTaskInfo = z.output<typeof wireTaskInfoSchema>;

export const wireTasksSchema = z.object({ tasks: listOf(wireTaskInfoSchema) });

/** core.TaskDetail：任务与它的消息、请求与本人的文字。 */
export const wireTaskDetailSchema = z.object({
  task: wireTaskInfoSchema,
  messages: listOf(wireStoredMessageSchema),
  asks: listOf(wireMessageSchema),
  inputs: listOf(wireInputSchema),
});
export type WireTaskDetail = z.output<typeof wireTaskDetailSchema>;

/** POST /v1/tasks/{id}/message 的应答：task 为 input（交给任务）或 accepted（开始后续任务）。 */
export const wireTaskMessageSchema = z.object({ id: z.string(), task: optionalText });

/**
 * routing.Policy（GET /v1/routing）：本人的路由策略。只校验为对象，各字段由映射按已知结构读取，
 * 未知字段原样保留在 raw 中，界面只修改它认识的字段（合并补丁）。
 */
export const wireRoutingSchema = z.record(z.string(), z.unknown());
export type WireRouting = z.output<typeof wireRoutingSchema>;

/** 本机接口的拒绝：HTTP 400/422 与 {error, message}。 */
export const wireErrorSchema = z.object({ error: z.string().min(1), message: optionalText });

/** 面板条目的 verdict：确认（contract.Ack）、关闭（contract.Close）或投递失败 {error}。 */
export const wireVerdictSchema = z.object({
  accepted: z.boolean().optional(),
  reason: optionalText,
  by: optionalText,
  choice: z.number().int().optional(),
  error: optionalText,
});
