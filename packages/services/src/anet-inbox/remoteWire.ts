import { z } from "zod";
import { wireMessageSchema, wireStatusObjectSchema } from "./inboxWire.js";

/**
 * ANet Inbox 0.3.0 本机接口中其他电脑的应答结构（Inbox 源码 internal/localapi 的 upstreamRoutes、
 * internal/core/upstream.go、internal/store 的 Upstream 与 RemoteTask）。规则同 inboxWire：只声明
 * ANet One 读取的字段，未知字段被丢弃，列表中格式不对的条目被跳过，null 列表按空列表处理。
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

const optionalText = z.string().optional();

/** store.Upstream：本机加入的电脑。 */
export const wireUpstreamEntrySchema = z.object({
  aid: z.string().min(1),
  name: z.string(),
  added: z.number().optional(),
  peer: z.boolean().optional(),
});
export type WireUpstreamEntry = z.output<typeof wireUpstreamEntrySchema>;

/** GET /v1/upstreams。 */
export const wireUpstreamsSchema = z.object({ inboxes: listOf(wireUpstreamEntrySchema) });

/** core.MirrorTask：镜像中的一个任务（store.RemoteTask 加电脑名称、peer 与等待的请求）。 */
export const wireMirrorTaskSchema = z.object({
  inbox: z.string().min(1),
  id: z.string().min(1),
  thread: optionalText,
  title: optionalText,
  app: optionalText,
  agent: optionalText,
  from: optionalText,
  host: optionalText,
  after: optionalText,
  state: z.string(),
  progress: wireStatusObjectSchema.nullish(),
  result: optionalText,
  started: z.number().optional(),
  created: z.number(),
  updated: z.number(),
  inbox_name: optionalText,
  peer: z.boolean().optional(),
  waiting: z.array(z.string()).nullish(),
  // 合同 1.2：那台电脑的任务对象中的会话键、轮次、提示与提示的来源（镜像保存时给出）。
  session: z.string().nullish(),
  turn: z.number().int().nullish(),
  prompt: z.string().nullish(),
  origin: z.string().nullish(),
});
export type WireMirrorTask = z.output<typeof wireMirrorTaskSchema>;

/** GET /v1/upstreams/tasks 与 GET /v1/upstreams/{aid}/tasks。 */
export const wireMirrorTasksSchema = z.object({ tasks: listOf(wireMirrorTaskSchema) });

/** POST /v1/upstreams/{aid}/tasks/refresh：读到的任务数。 */
export const wireRefreshedSchema = z.object({ tasks: z.number().int() });

/**
 * POST /v1/upstreams/{aid}/hello：对方 Inbox 对 inbox.query/1 hello 的应答（core.Hello）——
 * 对方 Inbox 的描述，以及它为本机记录的设备（含合同版本）。
 */
export const wireHelloSchema = z.object({
  inbox: z
    .object({
      aid: optionalText,
      name: optionalText,
      version: optionalText,
      contract: optionalText,
      features: z.array(z.string()).nullish(),
    })
    .optional(),
  device: z.object({ contract: optionalText, hello_at: z.number().optional() }).optional(),
  time: z.number().optional(),
});
export type WireHello = z.output<typeof wireHelloSchema>;

/**
 * store.Remote：镜像中的一条消息——那台电脑发来的（state new，请求为 waiting 等），或本机发出的
 * （state sent、delivered、refused、failed）。verdict 是 JSON 文本：对本机回答或消息的确认
 * （contract.Ack）、关闭（contract.Close）或投递失败 {error}。
 */
export const wireRemoteRowSchema = z.object({
  id: z.string().min(1),
  inbox: optionalText,
  kind: z.string(),
  message: wireMessageSchema,
  state: z.string(),
  received: z.number(),
  updated: z.number().optional(),
  verdict: optionalText,
  task_id: optionalText,
});
export type WireRemoteRow = z.output<typeof wireRemoteRowSchema>;

/** GET /v1/upstreams/{aid}/tasks/{id}：core.MirrorDetail。 */
export const wireMirrorDetailSchema = z.object({
  task: wireMirrorTaskSchema,
  messages: listOf(wireRemoteRowSchema),
});
export type WireMirrorDetail = z.output<typeof wireMirrorDetailSchema>;

/** 发往那台电脑的消息、取消与新任务：{id, state: "sent"}。 */
export const wireSentUpstreamSchema = z.object({ id: z.string().min(1), state: optionalText });

/** store.Grant：协作授权（kind peer）与回答创建的范围授权（kind scope）。 */
export const wireGrantSchema = z.object({
  id: z.string().min(1),
  kind: z.string(),
  aid: optionalText,
  label: optionalText,
  threads: z.array(z.string()).nullish(),
  may: z.array(z.string()).nullish(),
  max_risk: z.number().int().optional(),
  until: z.number().optional(),
  created: z.number(),
  revoked: z.number().optional(),
  allowed_by_us: z.boolean().optional(),
});
export type WireGrant = z.output<typeof wireGrantSchema>;

/** GET /v1/grants[?all=1]。 */
export const wireGrantsSchema = z.object({ grants: listOf(wireGrantSchema) });
