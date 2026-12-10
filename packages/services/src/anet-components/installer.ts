import { installApp, probeApp, uninstallApp } from "./appInstaller.js";
import { installBinary, probeBinary, uninstallBinary } from "./binaryInstaller.js";
import type { ANetComponentId } from "./contract.js";
import { type ComponentProbe, type InstallOutcome, type InstallerContext } from "./installSteps.js";
import { componentTarget } from "./layout.js";
import type { ANetComponentManifestEntry } from "./manifest.js";

/**
 * 组件安装器的入口（specs/anet-components.md「Installation steps」）：按组件种类分派到
 * 可执行文件（binaryInstaller）或应用程序包（appInstaller）。
 */

export {
  DEFAULT_ANET_COMPONENTS_TIMING,
  anetDaemonRunning,
  anetLocalPresent,
  compareInstalled,
  installedMatches,
  runningOf,
  type ANetComponentsTiming,
  type ComponentProbe,
  type InstallOutcome,
  type InstallerContext,
} from "./installSteps.js";
export { readBundleInfo, type BundleInfo } from "./appInstaller.js";

export function probeComponent(
  context: InstallerContext,
  id: ANetComponentId,
): Promise<ComponentProbe> {
  const target = componentTarget(context.layout, id);
  return id === "anet-local" ? probeApp(context, target) : probeBinary(context, id, target);
}

export function installComponent(
  context: InstallerContext,
  entry: ANetComponentManifestEntry,
  action: "install" | "repair",
): Promise<InstallOutcome> {
  if (entry.id === "anet-local") return installApp(context, entry, action);
  return installBinary(context, { ...entry, id: entry.id }, action);
}

export function uninstallComponent(
  context: InstallerContext,
  id: ANetComponentId,
): Promise<InstallOutcome> {
  return id === "anet-local" ? uninstallApp(context) : uninstallBinary(context, id);
}
