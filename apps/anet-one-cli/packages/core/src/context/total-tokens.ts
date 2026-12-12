/**
 * token 预算提醒默认关闭：system 不带预算行，输入收集也不追加倒数提醒。
 * 每个 runtime 创建时读一次 `AgentRuntimeConfig.totalTokensReminder.enabled`（CLI 参数或 App 设置），
 * 运行中不变；存档里已有的提醒照常回放。
 */

import {
  defaultPromptText,
  promptText,
  SYSTEM_TOTAL_TOKENS_PROMPT,
} from "@anet-one/shared/prompts";

/** 模型可见的 token 预算；固定值，只有开关可配置。 */
export const TOTAL_TOKENS_BUDGET = 15_000_000;

export function formatTotalTokensReminder(remaining: number): string {
  return promptText(SYSTEM_TOTAL_TOKENS_PROMPT, { remaining: String(remaining) });
}

/** system 末尾的固定行；每次请求的倒数由 total_tokens_reminder 附件表达。构建时读取，覆盖下次请求生效。 */
export function totalTokensSystemLine(): string {
  return formatTotalTokensReminder(TOTAL_TOKENS_BUDGET);
}

/** 默认写法的固定行（不含用户覆盖）；构建 prompt 用 totalTokensSystemLine。 */
export const TOTAL_TOKENS_SYSTEM_LINE = defaultPromptText(SYSTEM_TOTAL_TOKENS_PROMPT, {
  remaining: String(TOTAL_TOKENS_BUDGET),
});
