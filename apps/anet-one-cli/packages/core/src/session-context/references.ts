import { type SessionId } from "@anet-one/contracts";
import { promptText, REMINDER_SESSION_REFERENCES_PROMPT } from "@anet-one/shared/prompts";

// 旧 Host 的 session_ 已进入持久化正文，引用原样透传给读取工具，不能静默丢弃或改写。
const SESSION_REFERENCE_PATTERN = /#((?:sess|session)_[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)/g;

export function extractSessionReferences(input: string): SessionId[] {
  const unique = new Set<string>();
  for (const match of input.matchAll(SESSION_REFERENCE_PATTERN)) {
    unique.add(match[1]!);
  }
  return [...unique] as SessionId[];
}

export function buildReferencedSessionContextReminderBody(input: string): string | null {
  const sessionIds = extractSessionReferences(input);
  if (sessionIds.length === 0) return null;

  return promptText(REMINDER_SESSION_REFERENCES_PROMPT, {
    sessionList: sessionIds.map((sessionId) => `- ${sessionId}`).join("\n"),
  });
}
