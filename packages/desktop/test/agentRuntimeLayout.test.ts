import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ANET_ONE_AGENT_RUNTIME, ANET_ONE_AGENT_RUNTIME_ID } from "@anet-one/shared";
import {
  AGENT_RUNTIME_RESOURCE_DIR,
  resolveBundledAgentRuntimeDir,
} from "../scripts/agent-runtime-layout.mjs";
import { verifyStagedKoffi } from "../scripts/koffi-package-assets.mjs";
import { resolvePackagedSharpDir } from "../scripts/sharp-package-assets.mjs";
import {
  resolveWindowsPackagedResourceLockMarkers,
  snapshotWindowsPackagedResources,
} from "../src/main/windowsInstallResourceLocks.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DESKTOP_ROOT = resolve(REPO_ROOT, "packages/desktop");

// 打包脚本、安装包布局与运行时解析必须指向同一个 Agent 运行时资源目录；
// 任何一处漏改都会产出没有 Agent 的安装包，或运行时找不到随包 Agent。
describe("Agent 运行时资源目录", () => {
  it("打包脚本常量与运行时描述一致，且使用当前运行时标识", () => {
    expect(AGENT_RUNTIME_RESOURCE_DIR).toBe(ANET_ONE_AGENT_RUNTIME.bundledResourceDir);
    expect(AGENT_RUNTIME_RESOURCE_DIR).toBe(ANET_ONE_AGENT_RUNTIME_ID);
    expect(resolveBundledAgentRuntimeDir(DESKTOP_ROOT, "darwin-arm64")).toBe(
      join(DESKTOP_ROOT, "bundled-agents", "darwin-arm64", "anet-one-agent"),
    );
  });

  it("真实 electron-builder 配置把暂存目录打进 Resources，并交给预签名", () => {
    const output = execFileSync(
      process.execPath,
      [resolve(REPO_ROOT, "scripts/mac-signing-plan.mjs"), "--arch", "arm64", "--roots", "--json"],
      { cwd: REPO_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    const roots = JSON.parse(output) as Array<{ source: string; destination: string }>;
    expect(roots).toContainEqual(
      expect.objectContaining({
        source: resolveBundledAgentRuntimeDir(DESKTOP_ROOT, "darwin-arm64"),
        destination: AGENT_RUNTIME_RESOURCE_DIR,
      }),
    );
  });

  it("打包后校验、Windows 更新锁检测按同一目录查找", () => {
    const resourcesDir = join("/install", "resources");
    expect(resolvePackagedSharpDir({ resourcesDir })).toBe(
      join(
        resourcesDir,
        "anet-one-agent",
        "packages",
        "browser-use-plugin",
        "node_modules",
        "sharp",
      ),
    );
    expect(
      verifyStagedKoffi({ resourcesDir, targetPlatform: { os: "darwin", arch: "arm64" } })[0],
    ).toContain(join(resourcesDir, "anet-one-agent", "packages", "anet-one-cua-plugin"));
    expect(resolveWindowsPackagedResourceLockMarkers(resourcesDir)).toEqual([
      join(resourcesDir, "anet-one-agent"),
      join(resourcesDir, "tools"),
    ]);
    expect(snapshotWindowsPackagedResources(resourcesDir).map((entry) => entry.dir)).toEqual([
      "anet-one-agent",
      "tools",
    ]);
  });
});
