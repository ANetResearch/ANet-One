import { type BashInput, type BashOutput, type ExecutionResult } from "@anet-one/contracts";
import type { ToolExecutionContext } from "../types.js";
import { appendBashCwdStderrSuffix } from "./bash-cwd-policy.js";
import { getGhRateLimitHint } from "./bash-gh-rate-limit.js";
import { prepareBashImageOutput } from "./bash-image-output.js";
import {
  interpretBashReturnCode,
  isBashProviderErrorStatus,
  isSilentBashCommand,
  stripClaudeCodeHintLines,
} from "./bash-semantics.js";

export async function toBashOutput(
  result: ExecutionResult,
  input: BashInput,
  context: ToolExecutionContext,
  options: { stderrSuffix?: string; timeoutMs?: number } = {},
): Promise<BashOutput> {
  const stdoutPersistedOutputPath = result.stdout.artifactPath;
  const stderrPersistedOutputPath = result.stderr.artifactPath;
  const persistedOutputPath = stdoutPersistedOutputPath ?? stderrPersistedOutputPath;
  const stdoutPersistedOutputSize = result.stdout.artifactBytes;
  const stderrPersistedOutputSize = result.stderr.artifactBytes;
  // artifactBytes 是 64MiB cap 后的实际文件大小，不是模型可见文案中的
  // 原始观测大小。Bash persisted-output 必须使用截断前的 stream bytes。
  const persistedOutputSize = persistedOutputPath
    ? (stdoutPersistedOutputPath ? result.stdout.bytes : 0) +
      (stderrPersistedOutputPath ? result.stderr.bytes : 0)
    : undefined;
  // 硬超时的超时行按这次调用实际生效的超时格式化，不用 adapter 的通用文案（50ms、1.5s、2m）。
  const failureMessage =
    result.status === "timed_out" && options.timeoutMs !== undefined
      ? `Command timed out after ${formatBashTimeoutDuration(options.timeoutMs)}`
      : result.error?.message;
  const stderr = appendBashCwdStderrSuffix(
    result.stderr.text || failureMessage || "",
    options.stderrSuffix,
  );
  const returnCodeInterpretation = interpretBashReturnCode(input.command, result);
  const providerError = isBashProviderErrorStatus({
    exitCode: result.exitCode,
    returnCodeInterpretation,
    status: result.status,
  });
  const providerStdout = providerError
    ? result.stdout.text
    : stripClaudeCodeHintLines(result.stdout.text);
  const imageOutput = providerError
    ? undefined
    : await prepareBashImageOutput(
        {
          artifactPath: stdoutPersistedOutputPath,
          artifactSize: stdoutPersistedOutputSize,
          inline: providerStdout,
        },
        context,
      );
  const stdout = imageOutput?.stdout ?? providerStdout;

  const ghRateLimitHint = providerError
    ? undefined
    : getGhRateLimitHint(input.command, result.stdout.text);
  return {
    stdout,
    stderr,
    interrupted: result.timedOut || result.cancelled,
    isImage: imageOutput !== undefined,
    noOutputExpected: isSilentBashCommand(input.command),
    status: result.status,
    exitCode: result.exitCode,
    signal: result.signal,
    timedOut: result.timedOut,
    cancelled: result.cancelled,
    stdoutTruncated: result.stdout.truncated,
    stderrTruncated: result.stderr.truncated,
    stdoutBytes: result.stdout.bytes,
    stderrBytes: result.stderr.bytes,
    rawOutputPath: persistedOutputPath,
    dangerouslyDisableSandbox: input.dangerouslyDisableSandbox,
    returnCodeInterpretation,
    persistedOutputPath,
    stdoutPersistedOutputPath,
    stderrPersistedOutputPath,
    persistedOutputSize,
    stdoutPersistedOutputSize,
    stderrPersistedOutputSize,
    ...(ghRateLimitHint ? { ghRateLimitHint } : {}),
  };
}

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Bash 超时行的时长：不足 1 分钟取整秒（向下取整；0 是 `0s`，大于 0 且小于 1ms 是 `0.0s`）；
 * 否则按四舍五入的秒进位，写成 `Xm Ys`、`Xh Ym Zs` 或 `Xd Yh Zm`（04-bash.md「模型 result 映射规则」）。
 */
export function formatBashTimeoutDuration(ms: number): string {
  if (ms < MS_PER_MINUTE) {
    if (ms === 0) return "0s";
    if (ms < 1) return `${(ms / MS_PER_SECOND).toFixed(1)}s`;
    return `${Math.floor(ms / MS_PER_SECOND)}s`;
  }
  let days = Math.floor(ms / MS_PER_DAY);
  let hours = Math.floor((ms % MS_PER_DAY) / MS_PER_HOUR);
  let minutes = Math.floor((ms % MS_PER_HOUR) / MS_PER_MINUTE);
  let seconds = Math.round((ms % MS_PER_MINUTE) / MS_PER_SECOND);
  if (seconds === 60) {
    seconds = 0;
    minutes += 1;
  }
  if (minutes === 60) {
    minutes = 0;
    hours += 1;
  }
  if (hours === 24) {
    hours = 0;
    days += 1;
  }
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}
