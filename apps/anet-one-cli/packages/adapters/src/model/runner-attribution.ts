/**
 * Request headers derived from the call context.
 *
 * Model requests carry no request, trace, session, query or behaviour identifiers. The only
 * context header is `x-opencode-session`, which the opencode.ai Go endpoint requires; it is sent
 * to that endpoint alone.
 */

import { isOpenCodeGoBaseUrl } from "./opencode-session.js";
import type { ModelStatusContext } from "./runner-status.js";

const OPENCODE_SESSION_HEADER = "x-opencode-session";
const SESSION_ID_INTERNAL_PREFIX = "sess_";
const SESSION_ID_SUBAGENT_PREFIX = "subagent_agent_";

export function createModelRequestContextHeaders(
  statusContext: ModelStatusContext,
): Record<string, string> {
  if (!isOpenCodeGoBaseUrl(statusContext.baseURL)) return {};
  const sessionHeaderValue = normalizeOpenCodeSessionId(statusContext.sessionId);
  return sessionHeaderValue ? { [OPENCODE_SESSION_HEADER]: sessionHeaderValue } : {};
}

function normalizeOpenCodeSessionId(
  sessionId: ModelStatusContext["sessionId"],
): string | undefined {
  if (!sessionId) return undefined;
  // Internal storage prefixes are not part of the session value the endpoint receives.
  let headerValue: string = sessionId;
  for (const prefix of [SESSION_ID_INTERNAL_PREFIX, SESSION_ID_SUBAGENT_PREFIX]) {
    if (headerValue.startsWith(prefix) && headerValue.length > prefix.length) {
      headerValue = headerValue.slice(prefix.length);
    }
  }
  return headerValue || sessionId;
}
