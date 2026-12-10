import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve as resolvePath } from "node:path";
import {
  ANET_ONE_AGENT_RUNTIME,
  isANetOneAgentRuntimeId,
  sanitizeANetOneRuntimeEnvInPlace,
} from "@anet-one/shared";
import { getDataBaseDir, getProviderWorkspaceConfigDir } from "../paths.js";
import { buildRuntimeProcessEnvPatch } from "./runtimeCommandEnv.js";

const ANET_ONE_AGENT_WORKDIR_ENV = "ANET_ONE_AGENT_WORKDIR";

/** 返回 provider + workspace 在应用内的专属配置目录路径 */
export function resolveProviderConfigDir(
  _legacyProvider: string,
  _workspacePath: string,
  _workspaceIdentity?: string,
): string {
  return getProviderWorkspaceConfigDir();
}

/** 构建干净的 Node.js 环境，去掉 Electron/GPU 相关变量 */
export function buildCleanEnv(
  provider: string,
  _configDir: string,
  extra?: Record<string, string>,
): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!value) continue;
    // 过滤掉 Electron 特有的和 GPU 相关的环境变量
    if (key.startsWith("ELECTRON_")) continue;
    if (key.startsWith("ORIGINAL_XDG_")) continue;
    if (key === "NODE_OPTIONS") continue;
    // Bugfix: Windows 下 git bash / WSL 环境会把 SHELL=/usr/bin/bash 注入到 process.env，
    // agent runtime 在 Windows 上用 SHELL 来启动子进程（stdio MCP server），
    // 传入无效的 POSIX shell 路径会导致所有 stdio MCP 启动失败。
    // 不能直接删掉 SHELL，否则 agent 找不到 shell 也会导致 MCP 连接失败。
    // 这里把无效的 POSIX 路径替换为 Windows 原生 shell（优先 ComSpec，回退 cmd.exe）。
    if (key === "SHELL" && process.platform === "win32") {
      const winShell = process.env.ComSpec || "cmd.exe";
      env.SHELL = winShell;
      continue;
    }
    if (key === "GOOGLE_API_KEY") continue;
    env[key] = value;
  }
  // 修复原因：provider/agent runtime 子进程不能默认继承 shell 里的 NODE_ENV、代理或证书变量。
  // 这些运行时输入必须来自 ANET_ONE_* 显式配置或 app 设置页，避免用户环境污染模型请求和工具子进程。
  sanitizeANetOneRuntimeEnvInPlace(env);
  // Bugfix: Windows 环境变量名大小写不敏感，但 JS 普通对象区分大小写。
  // process.env 枚举时 PATH 通常以 "Path"（title case）出现，
  // 复制到普通对象后，下游 buildRuntimeProcessEnvPatch 按 "PATH"（全大写）查找会得到 undefined，
  // 导致它创建仅含工具路径的 PATH 条目，子进程初始化时 "PATH" 覆盖了 "Path"，
  // 最终 agent 及其子进程丢失整个系统 PATH，无法找到 git / node / cmd 等系统命令。
  // 这里统一把 Path → PATH，保证后续代码使用一致的大写 key。
  if (process.platform === "win32") {
    const nonCanonicalPathKey = Object.keys(env).find(
      (k) => k.toUpperCase() === "PATH" && k !== "PATH",
    );
    if (nonCanonicalPathKey && env[nonCanonicalPathKey]) {
      env.PATH = env[nonCanonicalPathKey]!;
      delete env[nonCanonicalPathKey];
    }
  }
  // provider 可能来自存量数据，4.3.0 及更早的运行时 id 同样视为 Agent 运行时。
  if (isANetOneAgentRuntimeId(provider)) {
    const agentHome = getDataBaseDir();
    // Bugfix: Agent 运行时会把 config/session 产物写到 dataBaseDir 下的 ~/.anet-one/cli。
    // 这里统一把子进程 HOME 切到 dataBaseDir，保证“写入目录”和“运行时读取目录”始终一致。
    env.HOME = agentHome;
    if (process.platform === "win32") {
      env.USERPROFILE = agentHome;
    }
  }
  Object.assign(env, buildRuntimeProcessEnvPatch(env));
  if (extra) Object.assign(env, extra);
  return env;
}

const packagedResourcesPath =
  typeof (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath === "string"
    ? (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath
    : null;

function resolveExistingPath(candidates: Array<string | null | undefined>): string | null {
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function resolvePlatformScopedBundledAgentRoots(moduleDir?: string): Array<string | null> {
  const platformKey = `${process.platform}-${process.arch}`;
  return [
    resolvePath(process.cwd(), "bundled-agents", platformKey),
    resolvePath(process.cwd(), "packages", "desktop", "bundled-agents", platformKey),
    // dev:web 会用 pnpm --filter @anet-one/server dev 启动，cwd 落在 packages/server。
    // ANet One Agent 资源可能位于桌面包或仓库根的 bundled-agents/<platform>。
    // 这里统一补齐仓库内所有平台化目录候选，desktop/web/server 共享一套解析链路。
    resolvePath(process.cwd(), "..", "desktop", "bundled-agents", platformKey),
    moduleDir ? resolvePath(moduleDir, "..", "..", "desktop", "bundled-agents", platformKey) : null,
    moduleDir ? resolvePath(moduleDir, "..", "..", "bundled-agents", platformKey) : null,
  ];
}

function resolveLegacyBundledResourceRoots(moduleDir?: string): Array<string | null> {
  return [
    resolvePath(process.cwd(), "bundled-resources"),
    resolvePath(process.cwd(), "packages", "desktop", "bundled-resources"),
    resolvePath(process.cwd(), "..", "desktop", "bundled-resources"),
    moduleDir ? resolvePath(moduleDir, "..", "..", "desktop", "bundled-resources") : null,
    moduleDir ? resolvePath(moduleDir, "..", "..", "bundled-resources") : null,
  ];
}

export function findANetOneAgentRuntimeBinary(): string | null {
  const runtime = ANET_ONE_AGENT_RUNTIME;
  const entrySegments = runtime.resolveEntrySegments(process.platform);
  const resourceSegments = [runtime.bundledResourceDir, ...entrySegments];
  const envPath = process.env[runtime.binaryEnvVar];
  if (envPath && existsSync(envPath)) {
    return envPath;
  }

  // import.meta.dirname 在打包后的 CJS bundle（anet-one-server.cjs）中是 undefined，
  // 直接传给 resolvePath 会报 "paths[0]" argument must be of type string。
  // 这里做空值保护，只有 import.meta.dirname 存在时才构建对应的候选路径。
  const moduleDir: string | undefined = import.meta.dirname;
  const platformScopedRoots = resolvePlatformScopedBundledAgentRoots(moduleDir);
  const legacyRoots = resolveLegacyBundledResourceRoots(moduleDir);

  const candidates = [
    packagedResourcesPath ? resolvePath(packagedResourcesPath, ...resourceSegments) : null,
    resolvePath(homedir(), ".anet-one", "server", "agents", ...resourceSegments),
    ...platformScopedRoots.map((root) =>
      root ? resolvePath(root, runtime.bundledResourceDir, ...entrySegments) : null,
    ),
    ...legacyRoots.map((root) => (root ? resolvePath(root, ...resourceSegments) : null)),
  ];
  return resolveExistingPath(candidates);
}

/**
 * 查找 agent 的 JS bundle（Agent 运行时资源目录下的 anet-one.cjs）。
 * 桌面打包态用 app 内置的 Electron Node runtime 直接执行这个 bundle，不再随包内置独立 Node 二进制。
 * 候选目录与 findANetOneAgentRuntimeBinary 完全平行，只是入口换成平台无关的 nodeBundleEntryFile。
 * 不查 runtime.binaryEnvVar 指定的环境变量——它指向原生二进制，语义不同。
 */
export function findANetOneAgentRuntimeNodeBundle(): string | null {
  const runtime = ANET_ONE_AGENT_RUNTIME;
  const entrySegments = runtime.resolveNodeBundleSegments();
  const resourceSegments = [runtime.bundledResourceDir, ...entrySegments];

  // 与 findANetOneAgentRuntimeBinary 一致，打包后的 CJS bundle 里 import.meta.dirname 为 undefined，
  // 这里做空值保护后再构建仓库内候选路径。
  const moduleDir: string | undefined = import.meta.dirname;
  const platformScopedRoots = resolvePlatformScopedBundledAgentRoots(moduleDir);
  const legacyRoots = resolveLegacyBundledResourceRoots(moduleDir);

  const candidates = [
    packagedResourcesPath ? resolvePath(packagedResourcesPath, ...resourceSegments) : null,
    resolvePath(homedir(), ".anet-one", "server", "agents", ...resourceSegments),
    ...platformScopedRoots.map((root) =>
      root ? resolvePath(root, runtime.bundledResourceDir, ...entrySegments) : null,
    ),
    ...legacyRoots.map((root) => (root ? resolvePath(root, ...resourceSegments) : null)),
  ];
  return resolveExistingPath(candidates);
}

/** 根据 provider 查找对应 binary 路径 */
export function findBinary(provider: string): string | null {
  if (!isANetOneAgentRuntimeId(provider)) {
    return null;
  }
  // Agent 运行时开发态：ANET_ONE_AGENT_WORKDIR 或相邻目录发现，返回源码入口路径作为 "binary"
  const devEntry = findAgentDevEntry();
  if (devEntry) {
    return devEntry.agentPath;
  }
  return findANetOneAgentRuntimeBinary();
}

/**
 * Agent 运行时开发态源码入口发现。
 * 优先读取 ANET_ONE_AGENT_WORKDIR。
 * 未设置时在仓库根或 cwd 的相邻目录查找 anet-one-cli。
 */
interface AgentDevEntry {
  workdir: string;
  entryArg: string;
  agentPath: string;
}

function resolveAgentDevEntry(workdir: string): AgentDevEntry | null {
  const candidates = [
    ["packages", "cli", "src", "main.ts"],
    ["src", "cli.ts"],
  ];
  for (const segments of candidates) {
    const agentPath = resolvePath(workdir, ...segments);
    if (existsSync(agentPath)) {
      return {
        workdir,
        entryArg: segments.join("/"),
        agentPath,
      };
    }
  }
  return null;
}

function findAgentDevEntry(): AgentDevEntry | null {
  const workdir = process.env[ANET_ONE_AGENT_WORKDIR_ENV];
  if (workdir) {
    const entry = resolveAgentDevEntry(workdir);
    if (entry) {
      return entry;
    }
  }
  // Bugfix: desktop dev 进程的 cwd 是 packages/desktop，旧逻辑只查 cwd 的父级，
  // 会误找 packages/anet-one-cli，而不是仓库旁边的 ../anet-one-cli。这里先向上定位仓库根，
  // 再按“仓库相邻目录”发现本地 Agent 运行时源码，同时保留 cwd 相邻目录作为非 monorepo 兜底。
  const repoRoot = findWorkspaceRoot(process.cwd());
  const anchorDirs = [repoRoot, process.cwd()].filter((anchor): anchor is string =>
    Boolean(anchor),
  );
  // 历史研发目录会意外抢占发行入口；自定义目录统一由 ANET_ONE_AGENT_WORKDIR 显式指定。
  const candidates = ["anet-one-cli"];
  const seen = new Set<string>();
  for (const anchorDir of anchorDirs) {
    for (const name of candidates) {
      const candidate = resolvePath(anchorDir, "..", name);
      if (seen.has(candidate)) {
        continue;
      }
      seen.add(candidate);
      const entry = resolveAgentDevEntry(candidate);
      if (entry) {
        return entry;
      }
    }
  }
  return null;
}

function findWorkspaceRoot(startDir: string): string | null {
  let current = resolvePath(startDir);
  while (true) {
    if (existsSync(resolvePath(current, "pnpm-workspace.yaml"))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
}
