import { installBinary, probeBinary, uninstallBinary } from "./binaryInstaller.js";
import type { ANetInstallableComponentId } from "./contract.js";
import { type ComponentProbe, type InstallOutcome, type InstallerContext } from "./installSteps.js";
import { componentTarget } from "./layout.js";
import type { ANetComponentManifestEntry } from "./manifest.js";

/**
 * 可安装组件（anet 与 ANet Inbox）的安装器入口（specs/anet-components.md「Installation」）。
 * 本机核心不安装：它留在 ANet One 的应用程序包内，由 coreLifecycle 经 LaunchAgent 运行。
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

export function probeComponent(
  context: InstallerContext,
  id: ANetInstallableComponentId,
): Promise<ComponentProbe> {
  return probeBinary(context, id, componentTarget(context.layout, id));
}

export function installComponent(
  context: InstallerContext,
  entry: ANetComponentManifestEntry & { readonly id: ANetInstallableComponentId },
  action: "install" | "repair",
): Promise<InstallOutcome> {
  return installBinary(context, entry, action);
}

export function uninstallComponent(
  context: InstallerContext,
  id: ANetInstallableComponentId,
): Promise<InstallOutcome> {
  return uninstallBinary(context, id);
}
