export const ANET_ONE_RUNTIME_ENV_KEY = "ANET_ONE_RUNTIME_ENV";
export const ANET_ONE_HTTP_PROXY_ENV_KEY = "ANET_ONE_HTTP_PROXY";
export const ANET_ONE_NO_PROXY_ENV_KEY = "ANET_ONE_NO_PROXY";
/** Desktop Host 只向 desktop-attached remote server 传递一次的网络配置。 */
export const ANET_ONE_REMOTE_RUNTIME_NETWORK_AUTHORITY_ENV_KEY =
  "ANET_ONE_REMOTE_RUNTIME_NETWORK_AUTHORITY";
export const ANET_ONE_REMOTE_HTTP_PROXY_ENV_KEY = "ANET_ONE_REMOTE_HTTP_PROXY";
export const ANET_ONE_REMOTE_NO_PROXY_ENV_KEY = "ANET_ONE_REMOTE_NO_PROXY";
export const ANET_ONE_AGENT_CA_CERT_ENV_KEY = "ANET_ONE_AGENT_CA_CERT";
export const ANET_ONE_TOOL_ENV_PASSTHROUGH_ENV_KEY = "ANET_ONE_TOOL_ENV_PASSTHROUGH_JSON";
/** Host 在 spawn 时注入的真实 workspace identity；只用于隔离/审计，不用于文件执行。 */
export const ANET_ONE_WORKSPACE_IDENTITY_ENV = "ANET_ONE_WORKSPACE_IDENTITY";
/** Desktop Main 将服务端裁决的单功能灰度结果传给 Local/Remote Host。 */
export const ANET_ONE_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV = "ANET_ONE_DESKTOP_CONTEXT_PROMPT_ENABLED";
export const ANET_ONE_CUA_PRODUCT_HELPER_ENV_KEY = "ANET_ONE_CUA_PRODUCT_HELPER";
export const ANET_ONE_CUA_BROKER_SOCKET_ENV_KEY = "ANET_ONE_CUA_PERMISSION_BROKER_SOCKET";
/** 独立 CLI 自签凭据组时的 socket 哨兵值：node_repl 见到它就在本进程内运行 broker。 */
export const ANET_ONE_CUA_IN_PROCESS_BROKER_SOCKET = "in-process";
/** Shared node_repl host marker; unlike the broker bearer values it is not a secret. */
export const ANET_ONE_CUA_NODE_REPL_HOST_ENV_KEY = "ANET_ONE_CUA_NODE_REPL_HOST";
// One-knob local-development bundle. Setting ANET_ONE_CUA_DEV_MODE implies the internal feature
// flag (below) plus the local-helper relaxations wired in packages/services (unsigned/
// unauthenticated local helper, dev install variant, "Dev.app" naming). It exists so a developer
// can launch the full local CUA loop with a single env var instead of the historical four-var
// incantation. 这些开关只在未打包本地构建生效；正式 desktop/Helper bundle 会在编译期关闭并在
// main→host 边界删除，不能用于 signed release 的 runtime override。
export const ANET_ONE_CUA_DEV_MODE_ENV_KEY = "ANET_ONE_CUA_DEV_MODE";

export type ANetOneRuntimeEnv = "development" | "production" | "test";

type EnvRecord = Record<string, string | undefined>;

export function isCuaDevModeRequested(env: EnvRecord = process.env): boolean {
  const explicit = env[ANET_ONE_CUA_DEV_MODE_ENV_KEY]?.trim().toLowerCase();
  return explicit === "1" || explicit === "true" || explicit === "on";
}

export function isANetOneCuaInternalFeatureEnabled(env: EnvRecord = process.env): boolean {
  // CUA 现已默认打包进正式版（plugin staged + Helper enabled），不再需要显式 env flag。
  // DEV_MODE 仍然 implied（开发一键），PRODUCT_HELPER=0/off/false 可显式关闭。
  if (isCuaDevModeRequested(env)) return true;
  const explicit = env[ANET_ONE_CUA_PRODUCT_HELPER_ENV_KEY]?.trim().toLowerCase();
  if (explicit === "0" || explicit === "false" || explicit === "off") return false;
  return true;
}

/**
 * Variables written by earlier versions, some carrying an account or device identifier. Nothing
 * reads them any more; they are still stripped, and never restored through the tool-env
 * passthrough, so stale values cannot reach the host, Bash or MCP child processes.
 */
const LEGACY_IDENTITY_ENV_KEYS = [
  "ANET_ONE_MODEL_TELEMETRY_ENABLED",
  "ANET_ONE_TELEMETRY_DEVICE_MID",
  "ANET_ONE_TELEMETRY_USER_ID",
  "ANET_ONE_TELEMETRY_USER_ID_HASH",
  "ANET_ONE_TELEMETRY_USER_SUBJECT_ID",
  "ANET_ONE_TELEMETRY_IDENTITY_STATE",
  "ANET_ONE_TELEMETRY_RUNTIME_SURFACE",
  "ANET_ONE_TELEMETRY_RUNTIME_DISTRIBUTION",
] as const;

const SANITIZED_RUNTIME_ENV_KEYS = [
  "NODE_ENV",
  "ELECTRON_RUN_AS_NODE",
  "NODE_NO_WARNINGS",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "ALL_PROXY",
  "NO_PROXY",
  "NODE_EXTRA_CA_CERTS",
  "SSL_CERT_FILE",
  "SSL_CERT_DIR",
  "REQUESTS_CA_BUNDLE",
  "CURL_CA_BUNDLE",
  "GIT_SSL_CAINFO",
  ANET_ONE_REMOTE_RUNTIME_NETWORK_AUTHORITY_ENV_KEY,
  ANET_ONE_REMOTE_HTTP_PROXY_ENV_KEY,
  ANET_ONE_REMOTE_NO_PROXY_ENV_KEY,
  // CUA broker socket 是只该给目标 anet-one-cua MCP server 的连接材料（由 desktop/CLI 在
  // 解析该 server 时定向注入其 env）。绝不能随 agent 全局 env 泄漏给其它 MCP server / Bash / tool
  // 子进程 —— 否则同 agent 内的恶意 MCP 或被 prompt-injection 触发的命令能直接驱动
  // 已授权 Helper（confused-deputy）。这里统一从所有子进程 env 剔除；anet-one-cua server 的定向
  // env 注入在 buildMcpStdioEnv 之后 spread，因此仍能拿到（见 adapters/mcp StdioClientTransport）。
  ANET_ONE_CUA_BROKER_SOCKET_ENV_KEY,
  // 遗留 bearer token：当前 broker 是 identity 模式（socket + authority，无口令，见
  // captureANetOneCuaBrokerCredentials），本进程不再产生也不再消费它。仍然剔除，因为用户机上
  // 可能装着旧版 Helper —— 那些版本认 bearer token，一旦这个变量随 agent 全局 env 漏给别的
  // MCP server / Bash 子进程，同一个 confused-deputy 又成立。剔除一个已不用的键是零成本的。
  "ANET_ONE_CUA_PERMISSION_BROKER_TOKEN",
  "ANET_ONE_CUA_PERMISSION_BROKER_REFRESH_MARKER",
  "ANET_ONE_CUA_PLUGIN_AUTHORITY",
  ...LEGACY_IDENTITY_ENV_KEYS,
] as const;

const NON_TOOL_PASSTHROUGH_RUNTIME_ENV_KEYS = [
  "NODE_ENV",
  "ELECTRON_RUN_AS_NODE",
  "NODE_NO_WARNINGS",
  // CUA broker 凭据不得经 tool-env-passthrough 恢复到 Bash/tool 子进程（否则等于绕过上面的剔除）。
  ANET_ONE_CUA_BROKER_SOCKET_ENV_KEY,
  "ANET_ONE_CUA_PERMISSION_BROKER_REFRESH_MARKER",
  "ANET_ONE_CUA_PLUGIN_AUTHORITY",
  ANET_ONE_REMOTE_RUNTIME_NETWORK_AUTHORITY_ENV_KEY,
  ANET_ONE_REMOTE_HTTP_PROXY_ENV_KEY,
  ANET_ONE_REMOTE_NO_PROXY_ENV_KEY,
  ...LEGACY_IDENTITY_ENV_KEYS,
] as const;

const SANITIZED_PACKAGE_MANAGER_ENV_PATTERN =
  /^(npm_config|yarn|pnpm)_(http_proxy|https_proxy|proxy|all_proxy|no_proxy|cafile|ca)$/i;

export function normalizeANetOneRuntimeEnv(value: string | undefined): ANetOneRuntimeEnv | undefined {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "development" || normalized === "production" || normalized === "test") {
    return normalized;
  }
  return undefined;
}

export function resolveANetOneRuntimeEnv(
  env: Record<string, string | undefined>,
  fallback: ANetOneRuntimeEnv = "production",
): ANetOneRuntimeEnv {
  return normalizeANetOneRuntimeEnv(env[ANET_ONE_RUNTIME_ENV_KEY]) ?? fallback;
}

// Exported so services/node.ts can inject the Helper's plugin authority into the agent spawn env
// (mirrors feat; the agent-side plugin host verifies the broker authority via this env var).
export const ANET_ONE_CUA_PLUGIN_AUTHORITY_ENV_KEY = "ANET_ONE_CUA_PLUGIN_AUTHORITY";

interface CapturedCuaBrokerCredentials {
  socket: string;
  pluginAuthority: string;
  refreshMarker?: string;
}

let capturedCuaBrokerCredentials: Readonly<CapturedCuaBrokerCredentials> | undefined;

// CUA broker socket 会被上面的 sanitize 从子进程 env 中剔除（confused-deputy 防护 —— 不能让
// 其它 MCP server / Bash / tool 子进程直接驱动已授权 Helper）。但 CLI 入口在 bootstrap
// 解析全局 ~/.anet-one/cli/config.json 里的 `anet-one-cua` server 之前就会先 sanitize process.env，导致
// 定向注入时已经读不到凭据 → 全局 anet-one-cua 回退 `--backend auto`，让 Python/uvx 成为 TCC 主体
// （fail-open，违反 "Python/uvx must never become the implicit permission owner"）。因此在剔除前把
// 凭据捕获进本进程私有存储，只经 getCapturedANetOneCuaBrokerCredentials() 暴露给 bootstrap 的定向
// 注入路径，绝不写回任何子进程 env。
function captureANetOneCuaBrokerCredentials(env: Record<string, string | undefined>): void {
  const socket = env[ANET_ONE_CUA_BROKER_SOCKET_ENV_KEY]?.trim();
  const pluginAuthority = env[ANET_ONE_CUA_PLUGIN_AUTHORITY_ENV_KEY]?.trim();
  const refreshMarker = env["ANET_ONE_CUA_PERMISSION_BROKER_REFRESH_MARKER"]?.trim();
  // 连接没有口令：socket + authority（config-provenance 随机数）同批出现才构成有效凭据组；
  // 半组说明上游注入不完整或正在轮换。
  if (socket && pluginAuthority) {
    capturedCuaBrokerCredentials = Object.freeze({
      socket,
      pluginAuthority,
      ...(refreshMarker ? { refreshMarker } : {}),
    });
    return;
  }
  if (socket || pluginAuthority) {
    // 发现半组凭据说明上游注入不完整或正在轮换；清掉旧快照并 fail-closed，不能复用另一半。
    capturedCuaBrokerCredentials = undefined;
  }
}

export function mintStandaloneANetOneCuaBrokerCredentials(): boolean {
  if (capturedCuaBrokerCredentials) return false;
  capturedCuaBrokerCredentials = Object.freeze({
    socket: ANET_ONE_CUA_IN_PROCESS_BROKER_SOCKET,
    pluginAuthority: globalThis.crypto.randomUUID().replaceAll("-", ""),
  });
  return true;
}

export function getCapturedANetOneCuaBrokerCredentials(): {
  socket: string | undefined;
  pluginAuthority: string | undefined;
  refreshMarker?: string;
} {
  return capturedCuaBrokerCredentials
    ? { ...capturedCuaBrokerCredentials }
    : { socket: undefined, pluginAuthority: undefined };
}

// 仅供测试重置进程内捕获状态。
export function resetCapturedANetOneCuaBrokerCredentialsForTest(): void {
  capturedCuaBrokerCredentials = undefined;
}

export function sanitizeANetOneRuntimeEnv<T extends Record<string, string | undefined>>(
  env: T,
): Record<string, string> {
  captureANetOneCuaBrokerCredentials(env);
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || shouldSanitizeANetOneRuntimeEnvKey(key)) {
      continue;
    }
    sanitized[key] = value;
  }
  return sanitized;
}

export function buildANetOneToolEnvPassthroughEnv(env: EnvRecord): Record<string, string> {
  const captured = readANetOneToolEnvPassthroughEnv(env);

  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || !shouldCaptureANetOneToolEnvPassthroughKey(key)) {
      continue;
    }
    captured[key] = value;
  }

  return stringifyANetOneToolEnvPassthroughEnv(captured);
}

export function readANetOneToolEnvPassthroughEnv(env: EnvRecord): Record<string, string> {
  const raw = env[ANET_ONE_TOOL_ENV_PASSTHROUGH_ENV_KEY];
  if (!raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const captured: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (
        typeof value === "string" &&
        /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) &&
        shouldCaptureANetOneToolEnvPassthroughKey(key)
      ) {
        captured[key] = value;
      }
    }
    return captured;
  } catch {
    return {};
  }
}

export function sanitizeANetOneRuntimeEnvInPlace(env: Record<string, string | undefined>): void {
  captureANetOneCuaBrokerCredentials(env);
  for (const key of Object.keys(env)) {
    if (shouldSanitizeANetOneRuntimeEnvKey(key)) {
      delete env[key];
    }
  }
}

export function shouldSanitizeANetOneRuntimeEnvKey(key: string): boolean {
  const upperKey = key.toUpperCase();
  return (
    SANITIZED_RUNTIME_ENV_KEYS.some((candidate) => candidate === upperKey) ||
    SANITIZED_PACKAGE_MANAGER_ENV_PATTERN.test(key)
  );
}

export function shouldCaptureANetOneToolEnvPassthroughKey(key: string): boolean {
  const upperKey = key.toUpperCase();
  if (NON_TOOL_PASSTHROUGH_RUNTIME_ENV_KEYS.some((candidate) => candidate === upperKey)) {
    return false;
  }
  return shouldSanitizeANetOneRuntimeEnvKey(key);
}

function stringifyANetOneToolEnvPassthroughEnv(
  captured: Record<string, string>,
): Record<string, string> {
  const entries = Object.entries(captured).sort(([left], [right]) => left.localeCompare(right));
  if (entries.length === 0) {
    return {};
  }
  return {
    [ANET_ONE_TOOL_ENV_PASSTHROUGH_ENV_KEY]: JSON.stringify(Object.fromEntries(entries)),
  };
}
