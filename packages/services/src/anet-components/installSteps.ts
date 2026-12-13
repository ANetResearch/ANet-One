import { randomBytes } from "node:crypto";
import { access, constants, lstat, mkdir, readdir, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import type {
  ANetComponentComparison,
  ANetComponentStep,
  ANetComponentStepId,
} from "./contract.js";
import { STAGING_MARKER, componentTarget, type ANetComponentsLayout } from "./layout.js";
import { componentDigest, type ANetComponentManifestEntry } from "./manifest.js";
import type { ANetComponentsSystem } from "./system.js";
import { compareComponentVersions } from "./version.js";

/**
 * 组件安装器（specs/anet-components.md「Installation steps」）。
 *
 * 每个操作是一串可重复执行的步骤：校验随包文件、复制到同目录的临时名、校验副本、保留上一版本、
 * 原子替换、再校验。任何一步失败都停在原状态并报告该步。安装从不需要管理员权限。
 */

export interface ANetComponentsTiming {
  /** 询问已安装程序版本的时限。 */
  readonly versionTimeoutMs: number;
  /** `anet-inbox install --service` 与 `uninstall` 的时限。 */
  readonly commandTimeoutMs: number;
  /** 请本机核心或独立的 ANet Local 退出后，等待它退出、套接字消失的时限。 */
  readonly quitWaitMs: number;
  /** 启动本机核心后等待它的本机接口应答的时限。 */
  readonly appStartWaitMs: number;
  readonly pollMs: number;
}

export const DEFAULT_ANET_COMPONENTS_TIMING: ANetComponentsTiming = {
  versionTimeoutMs: 5_000,
  commandTimeoutMs: 120_000,
  quitWaitMs: 20_000,
  appStartWaitMs: 15_000,
  pollMs: 250,
};

export interface InstallerContext {
  readonly layout: ANetComponentsLayout;
  readonly system: ANetComponentsSystem;
  /** 随包组件目录（含 manifest.json）。 */
  readonly bundleDir: string;
  /** 外部命令的环境（componentCommandEnv）。 */
  readonly env: NodeJS.ProcessEnv;
  readonly timing: ANetComponentsTiming;
  /** 本构建携带本机核心（macOS）：ANet Inbox 注册前等待核心出现。 */
  readonly coreCarried: boolean;
}

export interface ComponentProbe {
  readonly installed: boolean;
  readonly version: string | null;
  /** 判断是否运行时要找的可执行文件（应用程序包为其主程序）。 */
  readonly executable: string | null;
  /** 应用程序包的 CFBundleIdentifier。 */
  readonly bundleId: string | null;
}

export interface InstallOutcome {
  readonly outcome: "done" | "unchanged" | "failed";
  readonly steps: readonly ANetComponentStep[];
}

export const NOT_INSTALLED: ComponentProbe = {
  installed: false,
  version: null,
  executable: null,
  bundleId: null,
};
export const MAX_DETAIL_LENGTH = 300;

export class StepLog {
  readonly list: ANetComponentStep[] = [];

  done(step: ANetComponentStepId, detail: string | null = null, code: string | null = null): void {
    this.list.push({ step, outcome: "done", code, detail: clip(detail) });
  }

  skipped(step: ANetComponentStepId, code: string, detail: string | null = null): void {
    this.list.push({ step, outcome: "skipped", code, detail: clip(detail) });
  }

  failed(step: ANetComponentStepId, code: string, detail: string | null = null): void {
    this.list.push({ step, outcome: "failed", code, detail: clip(detail) });
  }
}

export function clip(value: string | null): string | null {
  if (value === null) return null;
  const text = value.trim();
  if (text === "") return null;
  return text.length > MAX_DETAIL_LENGTH ? `${text.slice(0, MAX_DETAIL_LENGTH - 1)}…` : text;
}

export function lastLine(text: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines.at(-1) ?? null;
}

export function errorCode(error: unknown): string {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (code === "EACCES" || code === "EPERM" || code === "EROFS") return "not-writable";
  return code ?? "io-error";
}

export function errorDetail(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function exists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}

export async function digestOrNull(
  kind: ANetComponentManifestEntry["kind"],
  path: string,
): Promise<string | null> {
  try {
    return await componentDigest(kind, path);
  } catch {
    return null;
  }
}

export function compareInstalled(
  installedVersion: string | null,
  carriedVersion: string,
): ANetComponentComparison {
  if (!installedVersion) return "unknown";
  const order = compareComponentVersions(installedVersion, carriedVersion);
  if (order === null) return "unknown";
  return order < 0 ? "older" : order > 0 ? "newer" : "same";
}

export function stagingName(target: string): string {
  return `.${basename(target)}${STAGING_MARKER}${randomBytes(4).toString("hex")}`;
}

/** 删除上一次中断留下的临时副本（只删本安装器命名的条目）。 */
export async function removeStaleStaging(dir: string, target: string): Promise<void> {
  const prefix = `.${basename(target)}${STAGING_MARKER}`;
  const names = await readdir(dir).catch(() => [] as string[]);
  await Promise.all(
    names
      .filter((name) => name.startsWith(prefix))
      .map((name) => rm(join(dir, name), { recursive: true, force: true }).catch(() => undefined)),
  );
}

export async function writableDirectory(dir: string, create: boolean): Promise<boolean> {
  try {
    if (create) await mkdir(dir, { recursive: true, mode: 0o755 });
    await access(dir, constants.W_OK | constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/** Windows 的进程表路径为小写（system.ts），比较前把要找的路径也转成小写。 */
export function runningOf(
  executables: ReadonlySet<string> | null,
  executable: string | null,
  platform: NodeJS.Platform = process.platform,
): boolean | null {
  if (!executables || !executable) return null;
  return executables.has(platform === "win32" ? executable.toLowerCase() : executable);
}

export async function isRunning(
  context: InstallerContext,
  executable: string | null,
): Promise<boolean> {
  if (!executable) return false;
  return (
    runningOf(await context.system.listExecutables(), executable, context.layout.platform) === true
  );
}

/** 路径的最后一段：两种分隔符都认（Windows 的进程表路径用反斜杠）。 */
function lastSegment(path: string): string {
  return path.slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1);
}

/** anet 守护进程是否在运行：进程表中有名为 anet（Windows 为 anet.exe）的可执行文件。 */
export function anetDaemonRunning(executables: ReadonlySet<string> | null): boolean {
  if (!executables) return false;
  for (const path of executables) {
    const name = lastSegment(path);
    if (name === "anet" || name.toLowerCase() === "anet.exe") return true;
  }
  return false;
}

/** 本机核心是否在这台电脑上运行过（ANet Inbox 据此把声明交给它，而不需要节点正在运行）。 */
export async function anetLocalPresent(layout: ANetComponentsLayout): Promise<boolean> {
  for (const marker of layout.anetLocalMarkers) if (await exists(marker)) return true;
  return false;
}

/** 版本相同时比较已安装文件与随包摘要。 */
export async function installedMatches(
  context: InstallerContext,
  entry: ANetComponentManifestEntry & { readonly id: "anet" | "anet-inbox" },
): Promise<boolean | null> {
  const digest = await digestOrNull(entry.kind, componentTarget(context.layout, entry.id));
  return digest === null ? null : digest === entry.sha256;
}
