import { createRequire } from "node:module";

/**
 * NSIS 卸载程序在 Linux 构建机上的生成方式。
 *
 * electron-builder 先编译一个只写出卸载程序的安装程序，再运行它取得卸载程序：Windows 上直接运行，
 * Linux 上经 wine 运行；macOS（Catalina 起）不运行它，而用纯 JavaScript 的 UninstallerReader
 * 从编译结果中取出卸载程序。Linux 构建机没有 wine，这里让 Linux 走与 macOS 相同的取出路径。
 * electron-builder 只在 NSIS 目标中读取 isMacOsCatalina（app-builder-lib/out/targets/nsis），
 * 因此替换只影响卸载程序的生成。取出失败时 electron-builder 仍按原逻辑报错，不会产出缺卸载程序的安装包。
 *
 * @param {{ hostPlatform?: NodeJS.Platform, targetOs: string }} options
 * @returns {boolean} 是否改用了取出路径
 */
export function takeNsisUninstallerWithoutWine({ hostPlatform = process.platform, targetOs }) {
  if (hostPlatform !== "linux" || targetOs !== "win32") return false;
  const require = createRequire(import.meta.url);
  const macosVersion = require("app-builder-lib/out/util/macosVersion");
  if (typeof macosVersion.isMacOsCatalina !== "function") {
    throw new Error(
      "app-builder-lib no longer exposes isMacOsCatalina; review the NSIS uninstaller path",
    );
  }
  macosVersion.isMacOsCatalina = () => true;
  return true;
}
