import { z } from "zod";

/**
 * Replies of the pairing endpoint of the Inbox's local interface
 * (docs/reference/local-api.rst of ANet Inbox). Fields the ANet page does not use are ignored.
 */

/** `POST /v1/pair`: `{text, code, expires, aid}`. */
export const wirePairSchema = z.object({
  text: z.string().min(1),
  code: z.string(),
  expires: z.number(),
  aid: z.string(),
});
export type WirePair = z.output<typeof wirePairSchema>;
