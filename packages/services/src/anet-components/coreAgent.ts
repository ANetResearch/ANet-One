import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { ANetComponentsLayout } from "./layout.js";
import { LOCAL_CORE_AGENT_LABEL, LOCAL_CORE_BACKGROUND_ARG } from "./layout.js";
import type { ANetComponentsCommandResult, ANetComponentsSystem } from "./system.js";

/**
 * 本机核心的 LaunchAgent（specs/anet-components.md「Local core」）。
 *
 * ANet One 写 `~/Library/LaunchAgents/chat.anet.one.core.plist`，程序是 ANet One 应用程序包内核心的
 * 可执行文件加 `--background`；用 `launchctl bootstrap` 与 `bootout` 在本人的 GUI 域载入与卸下，
 * 用 `launchctl kickstart` 启动、`launchctl print` 读取状态。launchd 负责运行与登录时启动；
 * ANet One 从不向核心进程发送信号，停止核心经它自己的本机接口（POST /api/app/quit）。
 */

export const LAUNCHCTL = "/bin/launchctl";
const LAUNCHCTL_TIMEOUT_MS = 10_000;
/** launchd 两次启动之间至少相隔的秒数（核心异常退出时）。 */
export const LOCAL_CORE_THROTTLE_SECONDS = 10;

export interface CoreAgentSpec {
  /** 核心可执行文件的绝对路径（ANet One 应用程序包内）。 */
  readonly program: string;
  /** 登录时启动（「关闭 ANet One 后本机服务继续运行」）。 */
  readonly runAtLoad: boolean;
  /** ANet One 的 bundle identifier：系统设置的「登录项」把这一项记在 ANet One 名下。 */
  readonly associatedBundleId: string | null;
  /**
   * 核心的标准错误输出：Settings > Security and control「Log files」开启时为
   * `~/Library/Logs/ANet One/local-core.log`；关闭时为 null，标准输出与标准错误都写入 /dev/null
   * （docs/anet/control.rst「Records on this computer」）。
   */
  readonly stderrPath: string | null;
}

/** 日志关闭时 LaunchAgent 的标准输出与标准错误。 */
export const DISCARDED_OUTPUT_PATH = "/dev/null";

function xmlText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * LaunchAgent 的内容。KeepAlive 只在异常退出时重启（SuccessfulExit = false）：核心经本机接口正常退出
 * （停止、更新、迁移、ANet One 退出时不保留）后保持停止，直到 ANet One 再次启动它。
 */
export function renderCoreAgentPlist(spec: CoreAgentSpec): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    "<dict>",
    "\t<key>Label</key>",
    `\t<string>${LOCAL_CORE_AGENT_LABEL}</string>`,
    "\t<key>ProgramArguments</key>",
    "\t<array>",
    `\t\t<string>${xmlText(spec.program)}</string>`,
    `\t\t<string>${LOCAL_CORE_BACKGROUND_ARG}</string>`,
    "\t</array>",
    "\t<key>RunAtLoad</key>",
    spec.runAtLoad ? "\t<true/>" : "\t<false/>",
    "\t<key>KeepAlive</key>",
    "\t<dict>",
    "\t\t<key>SuccessfulExit</key>",
    "\t\t<false/>",
    "\t</dict>",
    "\t<key>ThrottleInterval</key>",
    `\t<integer>${LOCAL_CORE_THROTTLE_SECONDS}</integer>`,
    "\t<key>ProcessType</key>",
    "\t<string>Interactive</string>",
    "\t<key>LimitLoadToSessionType</key>",
    "\t<string>Aqua</string>",
    ...(spec.stderrPath === null
      ? [
          "\t<key>StandardOutPath</key>",
          `\t<string>${DISCARDED_OUTPUT_PATH}</string>`,
          "\t<key>StandardErrorPath</key>",
          `\t<string>${DISCARDED_OUTPUT_PATH}</string>`,
        ]
      : ["\t<key>StandardErrorPath</key>", `\t<string>${xmlText(spec.stderrPath)}</string>`]),
  ];
  if (spec.associatedBundleId) {
    lines.push(
      "\t<key>AssociatedBundleIdentifiers</key>",
      "\t<array>",
      `\t\t<string>${xmlText(spec.associatedBundleId)}</string>`,
      "\t</array>",
    );
  }
  lines.push("</dict>", "</plist>", "");
  return lines.join("\n");
}

function decodeXml(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

/** 已有 LaunchAgent 的程序路径（ProgramArguments 的第一项）；读不到时为 null。 */
export function agentProgramOf(plist: string): string | null {
  const match = /<key>ProgramArguments<\/key>\s*<array>\s*<string>([^<]*)<\/string>/.exec(plist);
  return match?.[1] !== undefined ? decodeXml(match[1]) : null;
}

export async function readCoreAgentPlist(layout: ANetComponentsLayout): Promise<string | null> {
  try {
    return await readFile(layout.coreAgentPlist, "utf8");
  } catch {
    return null;
  }
}

/**
 * 原子写入 LaunchAgent（同目录临时文件后改名），权限 644。LaunchAgent 写日志时同时建好日志目录
 * （launchd 不建目录）；日志关闭时不建。
 */
export async function writeCoreAgentPlist(
  layout: ANetComponentsLayout,
  content: string,
): Promise<void> {
  await mkdir(layout.launchAgentsDir, { recursive: true });
  if (content.includes(xmlText(layout.coreLogFile))) {
    await mkdir(dirname(layout.coreLogFile), { recursive: true });
  }
  const temporary = `${layout.coreAgentPlist}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(temporary, content, { mode: 0o644 });
  try {
    await rename(temporary, layout.coreAgentPlist);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}

export async function removeCoreAgentPlist(layout: ANetComponentsLayout): Promise<void> {
  await unlink(layout.coreAgentPlist).catch(() => undefined);
}

/** launchctl print 中 ANet One 用到的部分。 */
export interface CoreAgentState {
  /** launchd 已载入这个 label。 */
  readonly loaded: boolean;
  /** 正在运行的进程号；没有运行为 null。 */
  readonly pid: number | null;
  /** 上一次退出的状态码；从未退出或读不到为 null。 */
  readonly lastExitCode: number | null;
  /** 载入的程序路径（第一个参数）；读不到为 null。 */
  readonly program: string | null;
}

export const NOT_LOADED: CoreAgentState = {
  loaded: false,
  pid: null,
  lastExitCode: null,
  program: null,
};

/**
 * 解析 `launchctl print gui/<uid>/<label>` 的输出（只取 pid、last exit code 与 program）。
 * 该输出不是稳定的接口：读不到的项为 null，不当作错误。
 */
export function parseLaunchctlPrint(output: string): CoreAgentState {
  const number = (pattern: RegExp): number | null => {
    const match = pattern.exec(output);
    if (!match?.[1]) return null;
    const value = Number.parseInt(match[1], 10);
    return Number.isFinite(value) ? value : null;
  };
  const pid = number(/^\s*pid = (\d+)\s*$/m);
  const program = /^\s*program = (.+)$/m.exec(output)?.[1]?.trim() ?? null;
  return {
    loaded: true,
    pid: pid !== null && pid > 0 ? pid : null,
    lastExitCode: number(/^\s*last exit code = (-?\d+)/m),
    program,
  };
}

export function guiDomain(system: ANetComponentsSystem): string {
  return `gui/${system.userId()}`;
}

export function coreServiceTarget(system: ANetComponentsSystem): string {
  return `${guiDomain(system)}/${LOCAL_CORE_AGENT_LABEL}`;
}

function launchctl(
  system: ANetComponentsSystem,
  env: NodeJS.ProcessEnv,
  args: readonly string[],
): Promise<ANetComponentsCommandResult> {
  return system.run(LAUNCHCTL, args, { timeoutMs: LAUNCHCTL_TIMEOUT_MS, env });
}

export async function readCoreAgentState(
  system: ANetComponentsSystem,
  env: NodeJS.ProcessEnv,
): Promise<CoreAgentState> {
  const result = await launchctl(system, env, ["print", coreServiceTarget(system)]);
  return result.code === 0 ? parseLaunchctlPrint(result.stdout) : NOT_LOADED;
}

/** `launchctl bootstrap gui/<uid> <plist>`：载入 LaunchAgent（RunAtLoad 时 launchd 随即启动核心）。 */
export function bootstrapCoreAgent(
  system: ANetComponentsSystem,
  env: NodeJS.ProcessEnv,
  layout: ANetComponentsLayout,
): Promise<ANetComponentsCommandResult> {
  return launchctl(system, env, ["bootstrap", guiDomain(system), layout.coreAgentPlist]);
}

/**
 * `launchctl bootout gui/<uid>/<label>`：卸下 LaunchAgent。调用前核心已经经本机接口退出；
 * 只有核心不应答又不退出时，停止才由 launchd 结束这个任务（specs「Stop」）。
 */
export function bootoutCoreAgent(
  system: ANetComponentsSystem,
  env: NodeJS.ProcessEnv,
): Promise<ANetComponentsCommandResult> {
  return launchctl(system, env, ["bootout", coreServiceTarget(system)]);
}

/**
 * `launchctl kickstart gui/<uid>/<label>`：没有运行时启动核心。`restart` 时带 -k：launchd 先结束这个任务
 * 自己的进程再启动（只用于进程在运行、本机接口却不应答的核心），从不涉及其他进程。
 */
export function kickstartCoreAgent(
  system: ANetComponentsSystem,
  env: NodeJS.ProcessEnv,
  options: { readonly restart?: boolean } = {},
): Promise<ANetComponentsCommandResult> {
  return launchctl(
    system,
    env,
    options.restart ? ["kickstart", "-k", coreServiceTarget(system)] : ["kickstart", coreServiceTarget(system)],
  );
}

/** 核心运行锁的持有者（锁文件中的 JSON）。 */
export interface InstanceLockHolder {
  readonly pid: number;
  readonly version: string | null;
  readonly executable: string | null;
}

/** 读取核心的运行锁文件；没有持有者（文件不存在、为空或格式不符）时为 null。 */
export async function readInstanceLock(path: string): Promise<InstanceLockHolder | null> {
  try {
    const value: unknown = JSON.parse(await readFile(path, "utf8"));
    if (typeof value !== "object" || value === null) return null;
    const record = value as Record<string, unknown>;
    const pid = record["pid"];
    if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) return null;
    const text = (key: string) => (typeof record[key] === "string" && record[key] ? (record[key] as string) : null);
    return { pid, version: text("version"), executable: text("executable") };
  } catch {
    return null;
  }
}
