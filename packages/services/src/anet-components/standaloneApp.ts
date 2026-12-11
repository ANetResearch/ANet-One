import { chmod, cp, lstat, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  NOT_INSTALLED,
  exists,
  isRunning,
  type ComponentProbe,
  type InstallerContext,
} from "./installSteps.js";
import { ANET_LOCAL_APP_NAME } from "./layout.js";
import { isSafeComponentPath } from "./manifest.js";
import { isComponentVersion } from "./version.js";

/**
 * 应用程序包的读取，以及 4.4.0 及更早装在 /Applications 的独立 ANet Local 的处理
 * （specs/anet-components.md「Migration from the standalone application」）：读 Info.plist、
 * 经 Apple 事件请它退出（本机接口之外的退路）、移到备份目录与放回。从不发送信号。
 */

const MAX_PLIST_BYTES = 1024 * 1024;
const OSASCRIPT_TIMEOUT_MS = 15_000;
const OPEN_TIMEOUT_MS = 15_000;

function decodeXml(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function plistString(xml: string, key: string): string | null {
  const match = new RegExp(`<key>\\s*${key}\\s*</key>\\s*<string>([^<]*)</string>`).exec(xml);
  return match?.[1] !== undefined ? decodeXml(match[1]).trim() : null;
}

export interface BundleInfo {
  readonly version: string | null;
  readonly bundleId: string | null;
  readonly executable: string | null;
}

/** 读应用程序包的 Info.plist（XML；二进制 plist 在 macOS 上经 plutil 转成 XML）。 */
export async function readBundleInfo(
  context: Pick<InstallerContext, "system" | "layout" | "env">,
  appPath: string,
): Promise<BundleInfo | null> {
  const plistPath = join(appPath, "Contents", "Info.plist");
  let raw: Buffer;
  try {
    const info = await lstat(plistPath);
    if (!info.isFile() || info.size > MAX_PLIST_BYTES) return null;
    raw = await readFile(plistPath);
  } catch {
    return null;
  }
  let xml: string;
  if (raw.subarray(0, 6).toString("latin1") === "bplist") {
    if (context.layout.platform !== "darwin") return null;
    const converted = await context.system.run(
      "/usr/bin/plutil",
      ["-convert", "xml1", "-o", "-", plistPath],
      { timeoutMs: 5_000, env: context.env },
    );
    if (converted.code !== 0) return null;
    xml = converted.stdout;
  } else {
    xml = raw.toString("utf8");
  }
  const version = plistString(xml, "CFBundleShortVersionString");
  const bundleId = plistString(xml, "CFBundleIdentifier");
  const executable = plistString(xml, "CFBundleExecutable");
  return {
    version: version && isComponentVersion(version) ? version : null,
    bundleId: bundleId && /^[A-Za-z0-9.-]{1,255}$/.test(bundleId) ? bundleId : null,
    executable: executable && isSafeComponentPath(executable) ? executable : null,
  };
}

/** 应用程序包是否存在、版本与主程序。 */
export async function probeApp(
  context: Pick<InstallerContext, "system" | "layout" | "env">,
  appPath: string,
): Promise<ComponentProbe> {
  if (!(await exists(appPath))) return NOT_INSTALLED;
  const info = await readBundleInfo(context, appPath);
  return {
    installed: true,
    version: info?.version ?? null,
    executable: info?.executable ? join(appPath, "Contents", "MacOS", info.executable) : null,
    bundleId: info?.bundleId ?? null,
  };
}

/** Apple 事件的退出（本机接口不可用时的退路）：`tell application id "<bundle id>" to quit`。 */
export async function quitAppByAppleEvent(
  context: InstallerContext,
  bundleId: string,
): Promise<boolean> {
  const result = await context.system.run(
    "/usr/bin/osascript",
    ["-e", `tell application id "${bundleId}" to quit`],
    { timeoutMs: OSASCRIPT_TIMEOUT_MS, env: context.env },
  );
  return result.code === 0;
}

/** 等待主程序从进程表中消失；超时返回 false。 */
export async function waitUntilNotRunning(
  context: InstallerContext,
  executable: string | null,
): Promise<boolean> {
  const deadline = context.system.now() + context.timing.quitWaitMs;
  while (await isRunning(context, executable)) {
    if (context.system.now() >= deadline) return false;
    await context.system.sleep(context.timing.pollMs);
  }
  return true;
}

/** 在后台打开应用（`open -g -j`：不切到前台、隐藏启动）。 */
export async function openAppHidden(
  context: InstallerContext,
  appPath: string,
): Promise<{ ok: boolean; detail: string | null }> {
  const result = await context.system.run("/usr/bin/open", ["-g", "-j", appPath], {
    timeoutMs: OPEN_TIMEOUT_MS,
    env: context.env,
  });
  return {
    ok: result.code === 0,
    detail: result.code === 0 ? null : (result.error ?? (result.stderr.trim() || "command-failed")),
  };
}

/** 备份位置：`<backups>/ANet Local.app`（只保留最近一份）。 */
export function backupLocation(context: Pick<InstallerContext, "layout">): string {
  return join(context.layout.backupsDir, ANET_LOCAL_APP_NAME);
}

async function moveTree(from: string, to: string): Promise<void> {
  try {
    await rename(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
    await cp(from, to, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });
    await rm(from, { recursive: true, force: true });
  }
}

/** 把应用程序包移到备份目录（替换较早的备份）；返回备份位置。 */
export async function moveToBackup(context: InstallerContext, appPath: string): Promise<string> {
  await mkdir(context.layout.backupsDir, { recursive: true });
  const backup = backupLocation(context);
  await rm(backup, { recursive: true, force: true });
  await moveTree(appPath, backup);
  return backup;
}

/** 把备份放回原处（迁移的后续步骤失败时，或本人选择恢复之前的版本时）。 */
export async function restoreFromBackup(context: InstallerContext, appPath: string): Promise<void> {
  await moveTree(backupLocation(context), appPath);
}

/** 密钥文件的回退副本：`<backups>/secrets.json`（权限 600）。 */
export function secretsBackupLocation(context: Pick<InstallerContext, "layout">): string {
  return join(context.layout.backupsDir, "secrets.json");
}

/**
 * 首次启动内嵌核心之前复制 secrets.json（正式签名的核心会把其中的密钥迁入钥匙串并删除该文件；
 * 较早的独立应用只读文件，恢复它时须放回这份副本）。没有该文件时返回 false。
 */
export async function copySecretsToBackup(context: InstallerContext): Promise<boolean> {
  let content: Buffer;
  try {
    content = await readFile(context.layout.anetLocalSecrets);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
  await mkdir(context.layout.backupsDir, { recursive: true });
  const target = secretsBackupLocation(context);
  await writeFile(`${target}.tmp`, content, { mode: 0o600 });
  await chmod(`${target}.tmp`, 0o600);
  await rename(`${target}.tmp`, target);
  return true;
}

/**
 * 放回 secrets.json 的副本（恢复之前的版本时）。数据目录中已有的 secrets.json（尚未迁入钥匙串的密钥）
 * 先改名保留，不覆盖。没有副本时返回 false。
 */
export async function restoreSecretsFromBackup(context: InstallerContext): Promise<boolean> {
  const source = secretsBackupLocation(context);
  let content: Buffer;
  try {
    content = await readFile(source);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
  const target = context.layout.anetLocalSecrets;
  if (await exists(target)) {
    await rename(target, `${target}.before-restore-${context.system.now()}`);
  }
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, { mode: 0o600 });
  await chmod(target, 0o600);
  return true;
}

/** 迁移记录：`<backups>/migration.json`。对照一致时备份保留 30 天后删除；不一致时一直保留。 */
export interface MigrationRecord {
  readonly movedAt: number;
  readonly fromVersion: string | null;
  /** 迁移前后的设备、服务与节点对照一致；没有可对照的状态时为 null。 */
  readonly matched: boolean | null;
  readonly secrets: boolean;
  /** 独立应用迁移前的登录项（恢复时据此重新登记）。 */
  readonly loginItem: boolean | null;
}

export function migrationRecordLocation(context: Pick<InstallerContext, "layout">): string {
  return join(context.layout.backupsDir, "migration.json");
}

export async function readMigrationRecord(
  context: Pick<InstallerContext, "layout">,
): Promise<MigrationRecord | null> {
  try {
    const raw = JSON.parse(await readFile(migrationRecordLocation(context), "utf8")) as Record<
      string,
      unknown
    >;
    if (typeof raw.movedAt !== "number") return null;
    return {
      movedAt: raw.movedAt,
      fromVersion: typeof raw.fromVersion === "string" ? raw.fromVersion : null,
      matched: typeof raw.matched === "boolean" ? raw.matched : null,
      secrets: raw.secrets === true,
      loginItem: typeof raw.loginItem === "boolean" ? raw.loginItem : null,
    };
  } catch {
    return null;
  }
}

export async function writeMigrationRecord(
  context: Pick<InstallerContext, "layout">,
  record: MigrationRecord,
): Promise<void> {
  await mkdir(context.layout.backupsDir, { recursive: true });
  await writeFile(
    migrationRecordLocation(context),
    `${JSON.stringify({ version: 1, ...record }, null, 2)}\n`,
    { mode: 0o600 },
  );
}

/** 删除迁移的备份（应用包、secrets.json 副本与记录）。 */
export async function removeMigrationBackup(context: InstallerContext): Promise<void> {
  await rm(backupLocation(context), { recursive: true, force: true });
  await rm(secretsBackupLocation(context), { force: true });
  await rm(migrationRecordLocation(context), { force: true });
}
