import { createHash } from "node:crypto";

/** 错误消息里的 digest 只保留前 12 位。 */
export function digestSummary(value: string): string {
  return value.length <= 12 ? value : value.slice(0, 12);
}

/** workspace identity 是绝对路径；错误消息里只写它的 SHA-256 短摘要。 */
export function workspaceIdentitySummary(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}
