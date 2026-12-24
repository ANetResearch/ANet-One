import { z } from "zod";

/**
 * Replies of the pairing and computer endpoints of the Inbox's local interface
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

/** core.Computer. */
export const wireComputerAcceptSchema = z.object({
  aid: z.string(),
  name: z.string().optional().default(""),
  via: z.string().optional().default(""),
  accept: z.boolean().optional().default(false),
  takes: z.boolean().optional().default(false),
  last_seen: z.number().optional(),
});
export type WireComputerAccept = z.output<typeof wireComputerAcceptSchema>;

/** `GET /v1/computers`. */
export const wireComputerAcceptListSchema = z.object({
  computers: z.array(wireComputerAcceptSchema).nullable().optional(),
});
