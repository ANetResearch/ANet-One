import type { ANetInboxReply } from "./contract.js";
import { ANetInboxApiError, type ANetInboxClient } from "./inboxClient.js";

/**
 * Host 侧 ANet Inbox 服务（anetInboxService.ts）与其他电脑、协作授权的操作（remoteOperations.ts）
 * 共用的输入检查与调用辅助。
 */

/** 与 Inbox 的 contract.MaxTextRunes 一致。 */
export const MAX_TEXT_CHARACTERS = 4000;
export const MAX_ID_LENGTH = 64;
export const MAX_INBOX_LENGTH = 128;

export function invalidRequest(field: string): Error {
  return Object.assign(new Error(`anet-inbox.invalid-request: ${field}`), {
    code: "anet-inbox.invalid-request",
  });
}

export function checkId(
  value: unknown,
  field: string,
  maxLength: number,
  allowEmpty: boolean,
): string {
  if (typeof value !== "string" || value.length > maxLength || (!allowEmpty && value === "")) {
    throw invalidRequest(field);
  }
  return value;
}

/** 去掉首尾空白后 1–4000 个字符。 */
export function checkText(value: unknown): string {
  if (typeof value !== "string") throw invalidRequest("text");
  const text = value.trim();
  if (text === "" || [...text].length > MAX_TEXT_CHARACTERS) throw invalidRequest("text");
  return text;
}

export function utf8Length(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

/** Inbox 不认识这个请求：较早的版本没有相应的本机接口（404 或 405）。 */
export function isUnsupported(error: unknown): boolean {
  return (
    error instanceof ANetInboxApiError && (error.httpStatus === 404 || error.httpStatus === 405)
  );
}

/** Inbox 的业务拒绝（HTTP 400–499），不是离线。 */
export function isRefusal(error: unknown): error is ANetInboxApiError {
  return error instanceof ANetInboxApiError && error.httpStatus >= 400 && error.httpStatus < 500;
}

/** 检查套接字、调用 Inbox，并把传输失败变为离线情形。 */
export type WithInbox = <T extends object>(
  run: (client: ANetInboxClient) => Promise<T>,
) => Promise<ANetInboxReply<T>>;
