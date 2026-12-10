import { cp, lstat, mkdir, readFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  NOT_INSTALLED,
  StepLog,
  compareInstalled,
  digestOrNull,
  errorCode,
  errorDetail,
  exists,
  installedMatches,
  isRunning,
  lastLine,
  removeStaleStaging,
  stagingName,
  writableDirectory,
  type ComponentProbe,
  type InstallOutcome,
  type InstallerContext,
} from "./installSteps.js";
import { ANET_LOCAL_APP_NAME, componentTarget } from "./layout.js";
import { isSafeComponentPath, type ANetComponentManifestEntry } from "./manifest.js";
import { isComponentVersion } from "./version.js";

/**
 * 应用程序包组件：ANet Local（只在 macOS），装在 `/Applications`（specs/anet-components.md）。
 * 正在运行的旧版本经它自己的退出路径退出（本机接口或 Apple 事件），从不发送信号；
 * 被替换或卸载的版本移到 `~/Library/Application Support/ANet One/component-backups`，数据不动。
 */

const MAX_PLIST_BYTES = 1024 * 1024;
const API_TIMEOUT_MS = 5_000;
const OSASCRIPT_TIMEOUT_MS = 15_000;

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

export async function probeApp(context: InstallerContext, target: string): Promise<ComponentProbe> {
  if (!(await exists(target))) return NOT_INSTALLED;
  const info = await readBundleInfo(context, target);
  return {
    installed: true,
    version: info?.version ?? null,
    executable: info?.executable ? join(target, "Contents", "MacOS", info.executable) : null,
    bundleId: info?.bundleId ?? null,
  };
}

async function apiAvailable(context: InstallerContext): Promise<boolean> {
  return exists(context.layout.anetLocalApiSocket);
}

/** 经正常的退出路径请 ANet Local 退出：先用它的本机接口，否则用 Apple 事件；不发送信号。 */
async function quitApp(context: InstallerContext, probe: ComponentProbe): Promise<string | null> {
  let via: string | null = null;
  if (await apiAvailable(context)) {
    try {
      const reply = await context.system.requestLocalApi(
        context.layout.anetLocalApiSocket,
        "POST",
        "/api/app/quit",
        {},
        API_TIMEOUT_MS,
      );
      if (reply.status === 200) via = "interface";
    } catch {
      via = null;
    }
  }
  if (!via && probe.bundleId) {
    const result = await context.system.run(
      "/usr/bin/osascript",
      ["-e", `tell application id "${probe.bundleId}" to quit`],
      { timeoutMs: OSASCRIPT_TIMEOUT_MS, env: context.env },
    );
    if (result.code === 0) via = "apple-event";
  }
  if (!via) return null;
  const deadline = context.system.now() + context.timing.quitWaitMs;
  while (await isRunning(context, probe.executable)) {
    if (context.system.now() >= deadline) return null;
    await context.system.sleep(context.timing.pollMs);
  }
  return via;
}

async function openApp(context: InstallerContext, target: string, steps: StepLog): Promise<void> {
  const result = await context.system.run("/usr/bin/open", [target], {
    timeoutMs: OSASCRIPT_TIMEOUT_MS,
    env: context.env,
  });
  if (result.code === 0) steps.done("open-app", target);
  else steps.failed("open-app", result.error ?? "command-failed", lastLine(result.stderr));
}

async function setLoginItem(
  context: InstallerContext,
  enabled: boolean,
  waitForInterface: boolean,
  steps: StepLog,
): Promise<void> {
  if (waitForInterface) {
    const deadline = context.system.now() + context.timing.appStartWaitMs;
    while (!(await apiAvailable(context))) {
      if (context.system.now() >= deadline) break;
      await context.system.sleep(context.timing.pollMs);
    }
  }
  if (!(await apiAvailable(context))) {
    steps.skipped("login-item", "no-interface");
    return;
  }
  try {
    const reply = await context.system.requestLocalApi(
      context.layout.anetLocalApiSocket,
      "POST",
      "/api/settings",
      { launchAtLogin: enabled },
      API_TIMEOUT_MS,
    );
    const body = reply.body as { launchAtLogin?: unknown } | null;
    if (reply.status !== 200) steps.failed("login-item", `http-${reply.status}`);
    else if (typeof body?.launchAtLogin !== "boolean") steps.skipped("login-item", "not-offered");
    else steps.done("login-item", null, body.launchAtLogin ? "enabled" : "disabled");
  } catch (error) {
    // 套接字文件还在但没有人应答（应用已退出）：与没有本机接口相同。
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ECONNREFUSED" || code === "ENOENT") steps.skipped("login-item", "no-interface");
    else steps.failed("login-item", "connection-failed", errorDetail(error));
  }
}

/** 把应用程序包移到备份目录（只保留最近一份）；返回备份位置。 */
async function moveToBackup(context: InstallerContext, target: string): Promise<string> {
  await mkdir(context.layout.backupsDir, { recursive: true });
  const backup = join(context.layout.backupsDir, ANET_LOCAL_APP_NAME);
  await rm(backup, { recursive: true, force: true });
  try {
    await rename(target, backup);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
    await cp(target, backup, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });
    await rm(target, { recursive: true, force: true });
  }
  return backup;
}

export async function installApp(
  context: InstallerContext,
  entry: ANetComponentManifestEntry,
  action: "install" | "repair",
): Promise<InstallOutcome> {
  const steps = new StepLog();
  const target = componentTarget(context.layout, "anet-local");
  const probe = await probeApp(context, target);
  if (probe.installed) {
    const comparison = compareInstalled(probe.version, entry.version);
    if (comparison === "newer") {
      steps.skipped("check", "newer-version", probe.version);
      return { outcome: "unchanged", steps: steps.list };
    }
    if (action === "install" && comparison !== "older") {
      steps.skipped(
        "check",
        comparison === "same" ? "same-version" : "unknown-version",
        probe.version,
      );
      return { outcome: "unchanged", steps: steps.list };
    }
    if (comparison === "same" && (await installedMatches(context, entry)) === true) {
      steps.skipped("check", "files-match", probe.version);
      return { outcome: "unchanged", steps: steps.list };
    }
    steps.done(
      "check",
      probe.version,
      comparison === "same" ? "files-differ" : `${comparison}-version`,
    );
  } else {
    steps.done("check", null, "not-installed");
  }

  const source = join(context.bundleDir, entry.path);
  const sourceDigest = await digestOrNull("app", source);
  if (sourceDigest !== entry.sha256) {
    steps.failed(
      "verify-source",
      sourceDigest === null ? "source-missing" : "checksum-mismatch",
      source,
    );
    return { outcome: "failed", steps: steps.list };
  }
  steps.done("verify-source", source);

  const dir = context.layout.applicationsDir;
  if (!(await writableDirectory(dir, false))) {
    steps.failed("prepare-target", "not-writable", dir);
    return { outcome: "failed", steps: steps.list };
  }
  await removeStaleStaging(dir, target);
  steps.done("prepare-target", dir);

  const staging = join(dir, stagingName(target));
  const dropStaging = () => rm(staging, { recursive: true, force: true }).catch(() => undefined);
  try {
    await cp(source, staging, {
      recursive: true,
      verbatimSymlinks: true,
      preserveTimestamps: true,
      errorOnExist: true,
      force: false,
    });
  } catch (error) {
    await dropStaging();
    steps.failed("copy", errorCode(error), errorDetail(error));
    return { outcome: "failed", steps: steps.list };
  }
  steps.done("copy", staging);
  if ((await digestOrNull("app", staging)) !== entry.sha256) {
    await dropStaging();
    steps.failed("verify-copy", "checksum-mismatch", staging);
    return { outcome: "failed", steps: steps.list };
  }
  steps.done("verify-copy", staging);

  let wasRunning = false;
  if (probe.installed && (await isRunning(context, probe.executable))) {
    wasRunning = true;
    const via = await quitApp(context, probe);
    if (!via) {
      await dropStaging();
      steps.failed("quit-app", "still-running", probe.executable);
      return { outcome: "failed", steps: steps.list };
    }
    steps.done("quit-app", null, via);
  } else {
    steps.skipped("quit-app", "not-running");
  }

  let backup: string | null = null;
  if (probe.installed) {
    try {
      backup = await moveToBackup(context, target);
    } catch (error) {
      await dropStaging();
      steps.failed("backup", errorCode(error), errorDetail(error));
      if (wasRunning) await openApp(context, target, steps);
      return { outcome: "failed", steps: steps.list };
    }
    steps.done("backup", backup);
  } else {
    steps.skipped("backup", "nothing-to-keep");
  }

  const restore = async () => {
    await rm(target, { recursive: true, force: true }).catch(() => undefined);
    if (backup) await rename(backup, target).catch(() => undefined);
    if (wasRunning) await openApp(context, target, steps);
  };
  try {
    await rename(staging, target);
  } catch (error) {
    await dropStaging();
    steps.failed("replace", errorCode(error), errorDetail(error));
    await restore();
    return { outcome: "failed", steps: steps.list };
  }
  if ((await digestOrNull("app", target)) !== entry.sha256) {
    steps.failed("replace", "checksum-mismatch", target);
    await restore();
    return { outcome: "failed", steps: steps.list };
  }
  steps.done("replace", target);

  // 首次安装与替换前在运行时启动新版本；替换前已停止的不自行启动。
  if (!probe.installed || wasRunning) await openApp(context, target, steps);
  else steps.skipped("open-app", "was-not-running");
  // 登录时启动只在首次安装时经 ANet Local 自己的设置登记；升级保留本人的选择。
  if (!probe.installed) await setLoginItem(context, true, true, steps);
  return { outcome: "done", steps: steps.list };
}

export async function uninstallApp(context: InstallerContext): Promise<InstallOutcome> {
  const steps = new StepLog();
  const target = componentTarget(context.layout, "anet-local");
  const probe = await probeApp(context, target);
  if (!probe.installed) {
    steps.skipped("check", "not-installed", target);
    return { outcome: "unchanged", steps: steps.list };
  }
  steps.done("check", target);
  // 移走后登录项不应再指向备份：经 ANet Local 自己的设置先关闭。
  await setLoginItem(context, false, false, steps);
  let wasRunning = false;
  if (await isRunning(context, probe.executable)) {
    wasRunning = true;
    const via = await quitApp(context, probe);
    if (!via) {
      steps.failed("quit-app", "still-running", probe.executable);
      return { outcome: "failed", steps: steps.list };
    }
    steps.done("quit-app", null, via);
  } else {
    steps.skipped("quit-app", "not-running");
  }
  try {
    steps.done("remove", await moveToBackup(context, target), "data-kept");
  } catch (error) {
    steps.failed("remove", errorCode(error), errorDetail(error));
    if (wasRunning) await openApp(context, target, steps);
    return { outcome: "failed", steps: steps.list };
  }
  return { outcome: "done", steps: steps.list };
}
