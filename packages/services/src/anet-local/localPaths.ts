import { homedir } from "node:os";
import { join, resolve } from "node:path";

/** ANet Local 目录的环境变量（测试与开发用）；缺省为 ~/.anet-local。 */
export const ANET_LOCAL_DIR_ENV = "ANET_LOCAL_DIR";
/** ANet Local 自己的运行目录变量（Base.swift Paths.run）：套接字直接位于其中。 */
export const ANET_LOCAL_RUN_ENV = "ANETLOCAL_RUN";

export type ANetLocalSocketLocation =
  | {
      readonly supported: true;
      readonly socketPath: string;
      /** 套接字不存在时报告的情形：macOS 为未安装，其他平台为不支持。 */
      readonly whenMissing: "not-installed" | "unsupported";
    }
  | { readonly supported: false };

/**
 * 本机接口套接字，依次取：`$ANET_LOCAL_DIR/run/api.sock`（测试覆盖）、`$ANETLOCAL_RUN/api.sock`
 * （核心自己的运行目录变量）、`~/.anet-local/run/api.sock`；相对路径按当前目录取绝对路径。
 * ANet Local 目前只有 macOS 版本：其他平台没有套接字时报告不支持，有套接字时照常连接。
 * Windows 的命名管道不在本期范围内，报告不支持。
 */
export function resolveANetLocalSocket(
  options: {
    env?: Readonly<Record<string, string | undefined>>;
    platform?: NodeJS.Platform;
    homeDir?: string;
    cwd?: string;
  } = {},
): ANetLocalSocketLocation {
  const platform = options.platform ?? process.platform;
  if (platform === "win32") return { supported: false };
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const configured = env[ANET_LOCAL_DIR_ENV];
  const run = env[ANET_LOCAL_RUN_ENV];
  const runDir = configured
    ? join(resolve(cwd, configured), "run")
    : run
      ? resolve(cwd, run)
      : join(options.homeDir ?? homedir(), ".anet-local", "run");
  return {
    supported: true,
    socketPath: join(runDir, "api.sock"),
    whenMissing: platform === "darwin" ? "not-installed" : "unsupported",
  };
}
