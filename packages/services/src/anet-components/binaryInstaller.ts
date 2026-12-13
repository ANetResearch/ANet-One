import { chmod, copyFile, lstat, readlink, realpath, rename, rm, symlink } from "node:fs/promises";
import { join } from "node:path";
import {
  NOT_INSTALLED,
  StepLog,
  anetLocalPresent,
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
import { checkDataFormatSpace } from "./anetUpgrade.js";
import { PREVIOUS_SUFFIX, componentTarget } from "./layout.js";
import type { ANetComponentManifestEntry } from "./manifest.js";
import { versionFromOutput } from "./version.js";

/**
 * 可执行文件组件：anet 守护进程与 ANet Inbox，装在 `~/.local/bin`（specs/anet-components.md）；
 * Windows 上只有 anet.exe，装在 `%LOCALAPPDATA%\Programs\anet`。
 * 不创建身份、不启动守护进程、不写 `~/.anet/config.json`；ANet Inbox 的注册与撤回用它自己的命令。
 *
 * Windows 不能覆盖或删除正在运行的程序文件，只能改名：保留上一版本时先把当前文件改名为
 * `<名称>.anet-one-prev`（正在运行的节点继续使用它，直到本人重启节点），再把新文件改名为目标。
 * 旧的保留文件仍在运行而删不掉时，改名为 anet 自己的安装程序使用的 `<名称>.old-<毫秒>`，由它日后清理。
 */

const VERSION_ARGS: Readonly<Record<"anet" | "anet-inbox", readonly string[]>> = {
  anet: ["--version"],
  "anet-inbox": ["version"],
};

export async function probeBinary(
  context: InstallerContext,
  id: "anet" | "anet-inbox",
  target: string,
): Promise<ComponentProbe> {
  const info = await lstat(target).catch(() => null);
  if (!info) return NOT_INSTALLED;
  const executable = await realpath(target).catch(() => target);
  const result = await context.system.run(target, VERSION_ARGS[id], {
    timeoutMs: context.timing.versionTimeoutMs,
    env: context.env,
  });
  const version =
    result.code === 0
      ? (versionFromOutput(result.stdout) ?? versionFromOutput(result.stderr))
      : null;
  return { installed: true, version, executable, bundleId: null };
}

/** 腾出保留位置：删除旧的保留文件；Windows 上它仍在运行时改名让开。 */
async function clearPrevious(
  context: InstallerContext,
  target: string,
  previous: string,
): Promise<void> {
  try {
    await rm(previous, { recursive: true, force: true });
  } catch (error) {
    if (context.layout.platform !== "win32") throw error;
    await rename(previous, `${target}.old-${context.system.now()}`);
  }
}

async function keepPrevious(
  context: InstallerContext,
  target: string,
  previous: string,
): Promise<void> {
  await clearPrevious(context, target, previous);
  if (context.layout.platform === "win32") {
    // 正在运行的 .exe 只能改名；改名后目标位置空出，新文件随后改名进入。
    await rename(target, previous);
    return;
  }
  const info = await lstat(target);
  if (info.isSymbolicLink()) {
    await symlink(await readlink(target), previous);
  } else {
    await copyFile(target, previous);
  }
}

async function replaceBinary(
  context: InstallerContext,
  entry: ANetComponentManifestEntry,
  target: string,
  previous: string,
  hadPrevious: boolean,
  steps: StepLog,
): Promise<boolean> {
  const source = join(context.bundleDir, entry.path);
  const sourceDigest = await digestOrNull("binary", source);
  if (sourceDigest !== entry.sha256) {
    steps.failed(
      "verify-source",
      sourceDigest === null ? "source-missing" : "checksum-mismatch",
      source,
    );
    return false;
  }
  steps.done("verify-source", source);

  const dir = context.layout.binDir;
  if (!(await writableDirectory(dir, true))) {
    steps.failed("prepare-target", "not-writable", dir);
    return false;
  }
  await removeStaleStaging(dir, target);
  steps.done("prepare-target", dir);

  const staging = join(dir, stagingName(target));
  try {
    await copyFile(source, staging);
    await chmod(staging, 0o755);
  } catch (error) {
    await rm(staging, { force: true });
    steps.failed("copy", errorCode(error), errorDetail(error));
    return false;
  }
  steps.done("copy", staging);

  if ((await digestOrNull("binary", staging)) !== entry.sha256) {
    await rm(staging, { force: true });
    steps.failed("verify-copy", "checksum-mismatch", staging);
    return false;
  }
  steps.done("verify-copy", staging);

  if (hadPrevious) {
    try {
      await keepPrevious(context, target, previous);
    } catch (error) {
      await rm(staging, { force: true });
      steps.failed("backup", errorCode(error), errorDetail(error));
      return false;
    }
    steps.done("backup", previous);
  } else {
    steps.skipped("backup", "nothing-to-keep");
  }

  try {
    await rename(staging, target);
  } catch (error) {
    await rm(staging, { force: true });
    if (hadPrevious && context.layout.platform === "win32") {
      // 当前文件已改名为保留文件：放回原名。
      await rename(previous, target).catch(() => undefined);
    }
    steps.failed("replace", errorCode(error), errorDetail(error));
    return false;
  }
  if ((await digestOrNull("binary", target)) !== entry.sha256) {
    await restoreBinary(target, previous, hadPrevious);
    steps.failed("replace", "checksum-mismatch", target);
    return false;
  }
  steps.done("replace", target);
  return true;
}

async function restoreBinary(
  target: string,
  previous: string,
  hadPrevious: boolean,
): Promise<void> {
  if (hadPrevious) {
    await rm(target, { force: true }).catch(() => undefined);
    await rename(previous, target).catch(() => undefined);
  } else {
    await rm(target, { force: true }).catch(() => undefined);
  }
}

async function anetArgs(context: InstallerContext): Promise<string[]> {
  const anet = componentTarget(context.layout, "anet");
  return (await exists(anet)) ? ["--anet", anet] : [];
}

/**
 * 等待本机核心的数据目录或套接字出现（同一次运行中刚启动核心时）。只在随包携带本机核心的 macOS 上等待。
 */
async function waitForANetLocal(context: InstallerContext): Promise<void> {
  if (context.layout.platform !== "darwin") return;
  if (!context.coreCarried) return;
  const deadline = context.system.now() + context.timing.appStartWaitMs;
  while (!(await anetLocalPresent(context.layout))) {
    if (context.system.now() >= deadline) return;
    await context.system.sleep(context.timing.pollMs);
  }
}

/** ANet Inbox 自带的安装：声明能力并在登录时启动（`install --service`）。 */
async function registerInbox(
  context: InstallerContext,
  target: string,
  steps: StepLog,
): Promise<boolean> {
  await waitForANetLocal(context);
  const result = await context.system.run(
    target,
    ["install", "--service", "--yes", ...(await anetArgs(context))],
    { timeoutMs: context.timing.commandTimeoutMs, env: context.env },
  );
  if (result.code === 0) {
    steps.done("register-service", lastLine(result.stdout));
    return true;
  }
  steps.failed(
    "register-service",
    result.timedOut ? "timeout" : (result.error ?? "command-failed"),
    lastLine(result.stderr) ?? lastLine(result.stdout),
  );
  return false;
}

export async function installBinary(
  context: InstallerContext,
  entry: ANetComponentManifestEntry & { readonly id: "anet" | "anet-inbox" },
  action: "install" | "repair",
): Promise<InstallOutcome> {
  const steps = new StepLog();
  const target = componentTarget(context.layout, entry.id);
  const previous = `${target}${PREVIOUS_SUFFIX}`;
  const probe = await probeBinary(context, entry.id, target);
  let copyNeeded = true;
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
      copyNeeded = false;
      steps.done("check", probe.version, "files-match");
    } else {
      steps.done(
        "check",
        probe.version,
        comparison === "same" ? "files-differ" : `${comparison}-version`,
      );
    }
  } else {
    steps.done("check", null, "not-installed");
  }

  if (
    copyNeeded &&
    entry.id === "anet" &&
    probe.installed &&
    !(await checkDataFormatSpace(context.layout.anetHome, probe.version, entry.version, steps))
  ) {
    return { outcome: "failed", steps: steps.list };
  }

  if (
    copyNeeded &&
    !(await replaceBinary(context, entry, target, previous, probe.installed, steps))
  ) {
    return { outcome: "failed", steps: steps.list };
  }

  if (entry.id === "anet-inbox" && !(await registerInbox(context, target, steps))) {
    if (copyNeeded) {
      if (!probe.installed) {
        // 首次安装失败：用 Inbox 自己的卸载命令撤回可能已写下的登录项与声明，再删除程序。
        await context.system.run(target, ["uninstall", "--yes", ...(await anetArgs(context))], {
          timeoutMs: context.timing.commandTimeoutMs,
          env: context.env,
        });
      }
      await restoreBinary(target, previous, probe.installed);
    }
    return { outcome: "failed", steps: steps.list };
  }
  if (!copyNeeded && entry.id === "anet") return { outcome: "unchanged", steps: steps.list };
  return { outcome: "done", steps: steps.list };
}

export async function uninstallBinary(
  context: InstallerContext,
  id: "anet" | "anet-inbox",
): Promise<InstallOutcome> {
  const steps = new StepLog();
  const target = componentTarget(context.layout, id);
  const previous = `${target}${PREVIOUS_SUFFIX}`;
  if (!(await exists(target))) {
    steps.skipped("check", "not-installed", target);
    return { outcome: "unchanged", steps: steps.list };
  }
  steps.done("check", target);
  if (id === "anet-inbox") {
    const result = await context.system.run(
      target,
      ["uninstall", "--yes", ...(await anetArgs(context))],
      { timeoutMs: context.timing.commandTimeoutMs, env: context.env },
    );
    if (result.code !== 0) {
      steps.failed(
        "unregister-service",
        result.timedOut ? "timeout" : (result.error ?? "command-failed"),
        lastLine(result.stderr) ?? lastLine(result.stdout),
      );
      return { outcome: "failed", steps: steps.list };
    }
    steps.done("unregister-service", lastLine(result.stdout));
  }
  const running = await isRunning(context, await realpath(target).catch(() => target));
  try {
    await clearPrevious(context, target, previous);
    await rename(target, previous);
  } catch (error) {
    steps.failed("remove", errorCode(error), errorDetail(error));
    return { outcome: "failed", steps: steps.list };
  }
  steps.done("remove", previous, running ? "still-running" : null);
  return { outcome: "done", steps: steps.list };
}
