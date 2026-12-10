import { z } from "zod";
export const remoteConversationTelemetryEventSchema = z
  .object({
    elementName: z.enum(["message_completion", "agent_step"]),
    eventRegion: z.literal("app"),
    eventType: z.literal("agent_trace"),
    talkId: z.string().min(1),
    messageId: z.string().min(1),
    eventExtraDetail: z
      .record(z.string(), z.string())
      .refine((detail) => detail.client_kind === "mobile"),
  })
  .strict()
  .refine(
    (event) =>
      event.elementName !== "agent_step" || Boolean(event.eventExtraDetail.step_id?.trim()),
    { message: "agent_step requires step_id" },
  );
export type RemoteConversationTelemetryEvent = z.infer<
  typeof remoteConversationTelemetryEventSchema
>;

