import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { takeNsisUninstallerWithoutWine } from "../scripts/nsis-uninstaller-without-wine.mjs";

/* Windows 安装包在 Linux 构建机上的卸载程序（scripts/nsis-uninstaller-without-wine.mjs）：
   只在 Linux 构建 Windows 目标时改用 electron-builder 的 UninstallerReader，不需要 wine。 */

const require = createRequire(import.meta.url);
const macosVersion = require("app-builder-lib/out/util/macosVersion") as {
  isMacOsCatalina: () => boolean;
};

describe("NSIS uninstaller without wine", () => {
  it("changes nothing for other hosts or targets", () => {
    const original = macosVersion.isMacOsCatalina;
    expect(takeNsisUninstallerWithoutWine({ hostPlatform: "darwin", targetOs: "win32" })).toBe(
      false,
    );
    expect(takeNsisUninstallerWithoutWine({ hostPlatform: "linux", targetOs: "linux" })).toBe(
      false,
    );
    expect(takeNsisUninstallerWithoutWine({ hostPlatform: "win32", targetOs: "win32" })).toBe(
      false,
    );
    expect(macosVersion.isMacOsCatalina).toBe(original);
  });

  it("extracts the uninstaller with electron-builder's reader on a Linux host", () => {
    const original = macosVersion.isMacOsCatalina;
    try {
      expect(takeNsisUninstallerWithoutWine({ hostPlatform: "linux", targetOs: "win32" })).toBe(
        true,
      );
      expect(macosVersion.isMacOsCatalina()).toBe(true);
    } finally {
      macosVersion.isMacOsCatalina = original;
    }
  });

  it("relies on a check that only the NSIS target reads", async () => {
    const { readFile } = await import("node:fs/promises");
    const { dirname, join } = await import("node:path");
    const root = dirname(require.resolve("app-builder-lib/package.json"));
    const nsis = await readFile(join(root, "out/targets/nsis/NsisTarget.js"), "utf8");
    expect(nsis).toContain("isMacOsCatalina)()");
    expect(nsis).toContain("UninstallerReader.exec(installerPath, uninstallerPath)");
  });
});
