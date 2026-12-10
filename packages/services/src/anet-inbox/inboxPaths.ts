import { homedir } from "node:os";
import { join, resolve } from "node:path";

/** Inbox 目录的环境变量，与 Inbox 自身（internal/paths）一致。 */
export const ANET_INBOX_DIR_ENV = "ANET_INBOX_DIR";

export type ANetInboxSocketLocation =
  | { readonly supported: true; readonly socketPath: string }
  | { readonly supported: false };

/**
 * 本机接口套接字：`$ANET_INBOX_DIR`（相对路径按当前目录取绝对路径），否则 `~/.anet-inbox`，
 * 其下 `run/inbox.sock`。Windows 上 Inbox 使用命名管道，不在本期范围内，报告不支持。
 */
export function resolveANetInboxSocket(
  options: {
    env?: Readonly<Record<string, string | undefined>>;
    platform?: NodeJS.Platform;
    homeDir?: string;
    cwd?: string;
  } = {},
): ANetInboxSocketLocation {
  if ((options.platform ?? process.platform) === "win32") return { supported: false };
  const configured = (options.env ?? process.env)[ANET_INBOX_DIR_ENV];
  const root = configured
    ? resolve(options.cwd ?? process.cwd(), configured)
    : join(options.homeDir ?? homedir(), ".anet-inbox");
  return { supported: true, socketPath: join(root, "run", "inbox.sock") };
}
