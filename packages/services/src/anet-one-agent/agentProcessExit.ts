/**
 * Agent runtime 进程退出原因判定与 stderr 凭据遮盖。纯函数、无 IO。
 */

/**
 * Chromium / PartitionAlloc 在 Windows 上内存分配失败时用来终止进程的异常码
 * （base 与 partition_alloc 中的 kOomExceptionCode）。Agent runtime 以 ELECTRON_RUN_AS_NODE
 * 运行在同一个 Electron 可执行文件里，系统可提交内存耗尽时以它退出，且不写 stderr。
 */
export const WINDOWS_NATIVE_OUT_OF_MEMORY_EXIT_CODE = 0xe0000008;

export type AgentProcessExitCause = "native_out_of_memory";

/**
 * 只认能确定说明原因的退出码。其他平台没有同等确定的签名：Linux/macOS 上 Chromium 分配失败走
 * IMMEDIATE_CRASH（SIGTRAP/SIGILL，与任意 CHECK 失败相同），内核 OOM killer 与 macOS jetsam
 * 发 SIGKILL（与手动 kill -9 相同），因此不按信号推断内存不足。
 */
export function classifyAgentProcessExitCause(
  exitCode: number | null | undefined,
): AgentProcessExitCause | undefined {
  if (typeof exitCode !== "number" || !Number.isFinite(exitCode)) return undefined;
  // Windows 退出码是 DWORD；Node 报无符号值，个别通道可能给出有符号 int32，统一按 32 位无符号比较。
  return exitCode >>> 0 === WINDOWS_NATIVE_OUT_OF_MEMORY_EXIT_CODE
    ? "native_out_of_memory"
    : undefined;
}

const SENSITIVE_ASSIGNMENT_PATTERN =
  /(["']?(?:api[-_]?key|authorization|cookie|credential|password|secret|token)["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}]+)/gi;
const AUTH_SCHEME_PATTERN = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
// Cookie 值是 `a=1; b=2` 多段，赋值规则只到第一个 `;`，后面几段会原样留下。带引号的值只替换到
// 闭合引号并保留引号；不带引号的替换到行尾。
const COOKIE_PATTERN =
  /(["']?(?:set-)?cookie["']?\s*[:=]\s*)(?:(["'])(?:\\.|(?!\2)[^\\])*\2|[^\r\n]*)/gi;
const API_KEY_PATTERN = /\b(sk-)[A-Za-z0-9_-]{16,}\b/gi;

/**
 * Agent stderr / 错误文本里的凭据遮盖，写入本地日志前逐行调用。
 * 对已处理过的文本再跑一遍结果不变。
 */
export function redactAgentDiagnosticSecrets(value: string): string {
  return (
    value
      // 先遮 Bearer/Basic 凭据，再做赋值替换：反过来时 `Authorization: Bearer <token>` 只有
      // `Bearer` 被当成值替换，token 留在原处，也不再匹配 scheme 规则。
      .replace(AUTH_SCHEME_PATTERN, "$1 <redacted>")
      .replace(COOKIE_PATTERN, (_match, prefix: string, quote?: string) =>
        quote ? `${prefix}${quote}<redacted>${quote}` : `${prefix}<redacted>`,
      )
      // 带引号的值保留引号：去掉引号后再跑一遍，cookie 规则会把它当成不带引号的值替换到行尾。
      .replace(SENSITIVE_ASSIGNMENT_PATTERN, (match: string, prefix: string) => {
        const quote = match.charAt(prefix.length);
        return quote === '"' || quote === "'"
          ? `${prefix}${quote}<redacted>${quote}`
          : `${prefix}<redacted>`;
      })
      // 裸 key 没有赋值前缀，也必须遮盖。
      .replace(API_KEY_PATTERN, "$1<redacted>")
  );
}
