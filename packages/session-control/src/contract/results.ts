import { z } from "zod";
import {
  actionSchema,
  identifierSchema,
  messageSchema,
  sessionRefSchema,
  type SessionRef,
} from "#session-control/contract/common";
import { operationRefSchema } from "#session-control/contract/observation";

export const sessionSummarySchema = z.strictObject({
  session: sessionRefSchema,
  title: z.string(),
  status: z.enum(["unknown", "idle", "running", "needs_attention"]),
  availableActions: z.array(actionSchema),
  updatedAt: z.string().optional(),
  executionId: identifierSchema.optional(),
  archived: z.boolean().optional(),
  pinned: z.boolean().optional(),
});
export type SessionSummary<R extends SessionRef = SessionRef> = Omit<
  z.infer<typeof sessionSummarySchema>,
  "session"
> & { session: R };
export const listSessionsResultSchema = z.strictObject({
  sessions: z.array(sessionSummarySchema),
  nextCursor: identifierSchema.optional(),
});
export type ListSessionsResult<R extends SessionRef = SessionRef> = {
  sessions: SessionSummary<R>[];
  nextCursor?: string;
};
export const readSessionResultSchema = z.discriminatedUnion("view", [
  z.strictObject({ view: z.literal("summary"), summary: sessionSummarySchema }),
  z.strictObject({
    view: z.literal("messages"),
    session: sessionRefSchema,
    messages: z.array(messageSchema),
    nextCursor: identifierSchema.optional(),
  }),
]);
export type ReadSessionResult<R extends SessionRef = SessionRef> =
  | { view: "summary"; summary: SessionSummary<R> }
  | {
      view: "messages";
      session: R;
      messages: z.infer<typeof messageSchema>[];
      nextCursor?: string;
    };
export const admissionSchema = z.enum(["accepted", "rejected", "unknown"]);
// joined：收件人正在工作，消息并入当前工作（下一步读到）。
export const deliverySchema = z.enum(["start_now", "queued", "joined", "none", "unknown"]);
/** 发件人看到的一句话：发生了什么、是否需要再做什么。 */
const feedbackSchema = z
  .string()
  .max(1024)
  .describe("One sentence that states what happened. Follow it; do not repeat the request.");
export const sendToSessionResultSchema = z
  .strictObject({
    // 规格 0.14：重试身份由回执给出，模型不发明 id。
    requestId: identifierSchema.describe(
      "This request's identity. Pass it as `retryOf` only if you must retry this exact request.",
    ),
    session: sessionRefSchema,
    operation: operationRefSchema,
    admission: admissionSchema,
    delivery: deliverySchema,
    reason: z.string().optional(),
    feedback: feedbackSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (!validDelivery(value.admission, value.delivery))
      ctx.addIssue({ code: "custom", message: "Admission and delivery disagree" });
  });
function validDelivery(
  admission: z.infer<typeof admissionSchema>,
  delivery: z.infer<typeof deliverySchema>,
): boolean {
  if (admission === "accepted")
    return (
      delivery === "start_now" ||
      delivery === "queued" ||
      delivery === "joined" ||
      delivery === "unknown"
    );
  if (admission === "rejected") return delivery === "none";
  return delivery === "unknown";
}
export type SendToSessionResult<R extends SessionRef = SessionRef> = Omit<
  z.infer<typeof sendToSessionResultSchema>,
  "session" | "operation"
> & { session: R; operation: { session: R; sessionId: string; commandId: string } };
export const createSessionResultSchema = z
  .strictObject({
    // 规格 0.14：重试身份由回执给出，模型不发明 id。
    requestId: identifierSchema.describe(
      "This request's identity. Pass it as `retryOf` only if you must retry this exact request.",
    ),
    // queued：超过工作上限，创建已排队（spec-base 5.4，D5）；开始时创建者收到通知。
    // delegated：工作交给了本人的另一台电脑（spec-base 6.6）；没有本机会话，进展与结果以通知送达。
    creation: z.enum(["created", "queued", "delegated", "rejected", "unknown"]),
    firstInput: admissionSchema,
    delivery: deliverySchema,
    session: sessionRefSchema.optional(),
    operation: operationRefSchema.optional(),
    delegation: z
      .strictObject({
        id: identifierSchema.describe("The subtask's identity on ANet Inbox."),
        computer: z.string().describe("The computer that runs the subtask."),
      })
      .optional(),
    reason: z.string().optional(),
    feedback: feedbackSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (!validDelivery(value.firstInput, value.delivery))
      ctx.addIssue({ code: "custom", message: "First-input admission and delivery disagree" });
    if (value.creation === "created" && !value.session)
      ctx.addIssue({ code: "custom", message: "Created session requires a session reference" });
    if (value.firstInput === "accepted" && (value.creation !== "created" || !value.operation))
      ctx.addIssue({
        code: "custom",
        message: "Accepted input requires created session and operation",
      });
    if (value.operation && !value.session)
      ctx.addIssue({ code: "custom", message: "Operation requires session" });
    if (value.creation === "queued" && (value.session || value.operation || !value.feedback))
      ctx.addIssue({
        code: "custom",
        message: "A queued creation has no session yet and must explain itself",
      });
    if (
      value.creation === "delegated" &&
      (value.session || value.operation || !value.delegation || !value.feedback)
    )
      ctx.addIssue({
        code: "custom",
        message:
          "A delegated creation has no local session, names its delegation and explains itself",
      });
    if (value.delegation && value.creation !== "delegated")
      ctx.addIssue({ code: "custom", message: "Only a delegated creation names a delegation" });
  });
// operation 与 schema（operationRefSchema）一致带 sessionId：facade 按 schema 解析输出，类型曾少写这一项，
// 扩展的能力表按 schema 推导返回类型时对不上（P3c）。
export type CreateSessionResult<R extends SessionRef = SessionRef> = Omit<
  z.infer<typeof createSessionResultSchema>,
  "session" | "operation"
> & { session?: R; operation?: { session: R; sessionId: string; commandId: string } };
export const forkSessionResultSchema = z
  .strictObject({
    status: z.enum(["created", "rejected", "unknown"]),
    session: sessionRefSchema.optional(),
    // 规格 0.14：重试身份由回执给出；fork 没有 operation，所以直接挂在结果上。
    requestId: identifierSchema.describe(
      "This request's identity. Pass it as `retryOf` only if you must retry this exact request.",
    ),
    reason: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.status === "created" && !value.session)
      ctx.addIssue({ code: "custom", message: "Created fork requires session" });
  });
export type ForkSessionResult<R extends SessionRef = SessionRef> = Omit<
  z.infer<typeof forkSessionResultSchema>,
  "session"
> & { session?: R };
