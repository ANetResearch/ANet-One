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

export const wireAskSchema = z.object({
  type: z.string(),
  risk: z.number().int(),
  kind: optionalText,
  category: optionalText,
  expires: z.number(),
  options: z.array(z.string()).nullish(),
  deny: z.number().int(),
  reason: optionalText,
  detail: optionalText,
  preview: optionalText,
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
  status: z.object({ state: z.string(), step: optionalText }).optional(),
  result: z.object({ state: z.string() }).optional(),
  ask: wireAskSchema.optional(),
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

export const wireUpstreamSchema = z.object({ aid: z.string(), name: z.string() });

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
  readonly risk: number;
  readonly category?: string;
  readonly reason?: string;
  readonly detail?: string;
  readonly source?: string;
}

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
