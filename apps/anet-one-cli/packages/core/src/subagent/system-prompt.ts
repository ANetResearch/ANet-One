import {
  promptText,
  SUBAGENT_LAUNCHER_MESSAGES_PROMPT,
  SUBAGENT_NOTES_PROMPT,
} from "@anet-one/shared/prompts";

// 子代理 system 在 agent 正文和 Notes 之间的一段：启动方消息只指导工作，不代表用户授权（文字与措辞理由见
// registry 的 subagent.launcher-messages）。

/** 默认写法（不含用户覆盖）；构建 system prompt 用 buildSubagentLauncherMessagesNote。 */
export const SUBAGENT_LAUNCHER_MESSAGES_NOTE = SUBAGENT_LAUNCHER_MESSAGES_PROMPT.defaultText;

export function buildSubagentLauncherMessagesNote(): string {
  return promptText(SUBAGENT_LAUNCHER_MESSAGES_PROMPT);
}

export function buildSubagentCommonNotes(): string {
  return promptText(SUBAGENT_NOTES_PROMPT);
}
