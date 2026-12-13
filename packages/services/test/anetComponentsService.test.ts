import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createANetComponentsHost,
  type ANetComponentsHost,
} from "../src/anet-components/anetComponentsService.js";
import type { ANetInstallableComponentId } from "../src/anet-components/contract.js";
import {
  fileDigest,
  parseANetComponentsManifest,
  treeDigest,
} from "../src/anet-components/manifest.js";
import {
  createDefaultANetComponentsSystem,
  type ANetComponentsSystem,
} from "../src/anet-components/system.js";
import { compareComponentVersions, versionFromOutput } from "../src/anet-components/version.js";
import {
  checkDataFormatSpace,
  crossesDataFormat,
  largestStore,
} from "../src/anet-components/anetUpgrade.js";
import { StepLog, anetDaemonRunning, runningOf } from "../src/anet-components/installSteps.js";
import {
  componentCommandEnv,
  componentTarget,
  resolveANetComponentsLayout,
} from "../src/anet-components/layout.js";
import { parseWindowsExecutables } from "../src/anet-components/system.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* 随包 ANet 组件的安装器（specs/anet-components.md）：anet 与 ANet Inbox。所有安装都在临时 home 目录中
   进行，组件是记录参数的假脚本；从不运行真实的 open、osascript、launchctl 或 ps，也不碰本机真实的
   ~/.local/bin、/Applications、~/.anet 或 ~/.anet-inbox。本机核心的生命周期见 anetLocalCoreLifecycle.test.ts。 */

const isWindows = process.platform === "win32";
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const roots: string[] = [];

afterEach(async () => {
  for (const root of roots.splice(0)) {
    await chmod(join(root, "home", ".local", "bin"), 0o755).catch(() => undefined);
    await rm(root, { recursive: true, force: true });
  }
});

const SILENT: ServiceLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

/** 假 anet / anet-inbox：报告版本，把每次调用的参数记到 $HOME/calls.log。 */
function fakeBinary(name: "anet" | "anet-inbox", version: string): string {
  return [
    "#!/bin/sh",
    'echo "$(basename "$0") $*" >> "$HOME/calls.log"',
    'case "$1" in',
    `  --version|version) echo "${name} ${version} (test build)"; exit 0 ;;`,
    '  install) if [ -f "$HOME/fail-install" ]; then echo "anet-inbox: the anet node is not running" >&2; exit 1; fi',
    '    echo "Installed. Pair a device: anet-inbox pair"; exit 0 ;;',
    '  uninstall) echo "Withdrawn."; exit 0 ;;',
    "esac",
    "exit 0",
    "",
  ].join("\n");
}

function infoPlist(version: string): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<plist version="1.0">',
    "<dict>",
    "    <key>CFBundleExecutable</key><string>ANetLocal</string>",
    "    <key>CFBundleIdentifier</key><string>cn.org.agentnetwork.anetlocal</string>",
    `    <key>CFBundleShortVersionString</key><string>${version}</string>`,
    "</dict>",
    "</plist>",
    "",
  ].join("\n");
}

async function writeApp(path: string, version: string): Promise<void> {
  await mkdir(join(path, "Contents", "MacOS"), { recursive: true });
  await mkdir(join(path, "Contents", "Resources", "bin"), { recursive: true });
  await writeFile(join(path, "Contents", "Info.plist"), infoPlist(version));
  await writeFile(
    join(path, "Contents", "MacOS", "ANetLocal"),
    `#!/bin/sh\n# ANet Local ${version}\n`,
    {
      mode: 0o755,
    },
  );
  await writeFile(
    join(path, "Contents", "Resources", "bin", "anet-local-tool"),
    `tool ${version}\n`,
    {
      mode: 0o755,
    },
  );
}

interface World {
  readonly root: string;
  readonly home: string;
  readonly bin: string;
  readonly apps: string;
  readonly bundle: string;
  readonly state: string;
  /** 假进程表（可执行文件的绝对路径）。 */
  readonly running: Set<string>;
  /** 拦截下来的系统命令（open、osascript）。 */
  readonly systemCalls: string[];
  host: ANetComponentsHost;
}

async function makeWorld(
  platform: "linux" | "darwin" | "win32",
  carried: { anet?: string; inbox?: string; local?: string },
): Promise<World> {
  const root = await mkdtemp(join(tmpdir(), "anet-components-"));
  roots.push(root);
  const home = join(root, "home");
  // Windows：anet.exe 装在 %LOCALAPPDATA%\Programs\anet（这里是临时目录）。
  const localAppData = join(root, "LocalAppData");
  const bin =
    platform === "win32" ? join(localAppData, "Programs", "anet") : join(home, ".local", "bin");
  const exe = platform === "win32" ? ".exe" : "";
  const apps = join(root, "Applications");
  const bundle = join(root, "bundle");
  const state = join(root, "state");
  await mkdir(home, { recursive: true });
  await mkdir(apps, { recursive: true });
  await mkdir(bundle, { recursive: true });
  const arch = process.arch;
  const components: object[] = [];
  if (carried.anet) {
    await writeFile(join(bundle, `anet${exe}`), fakeBinary("anet", carried.anet), { mode: 0o755 });
    components.push({
      id: "anet",
      kind: "binary",
      version: carried.anet,
      platform,
      arch,
      path: `anet${exe}`,
      sha256: await fileDigest(join(bundle, `anet${exe}`)),
    });
  }
  if (carried.local) {
    await writeApp(join(bundle, "ANet Local.app"), carried.local);
    components.push({
      id: "anet-local",
      kind: "app",
      version: carried.local,
      platform,
      arch,
      path: "ANet Local.app",
      sha256: await treeDigest(join(bundle, "ANet Local.app")),
    });
  }
  if (carried.inbox) {
    await writeFile(join(bundle, "anet-inbox"), fakeBinary("anet-inbox", carried.inbox), {
      mode: 0o755,
    });
    components.push({
      id: "anet-inbox",
      kind: "binary",
      version: carried.inbox,
      platform,
      arch,
      path: "anet-inbox",
      sha256: await fileDigest(join(bundle, "anet-inbox")),
    });
  }
  await writeFile(
    join(bundle, "manifest.json"),
    JSON.stringify({ schema: 1, platform, arch, components }, null, 2),
  );

  const running = new Set<string>();
  const systemCalls: string[] = [];
  const real = createDefaultANetComponentsSystem("linux");
  const system: ANetComponentsSystem = {
    run: async (file, args, runOptions) => {
      if (file === "/usr/bin/open" || file === "/usr/bin/osascript" || file === "/usr/bin/plutil") {
        systemCalls.push([file, ...args].join(" "));
        return { code: 0, stdout: "", stderr: "", timedOut: false, error: null };
      }
      return real.run(file, args, runOptions);
    },
    listExecutables: async () => new Set(running),
    sleep: (ms) => new Promise((done) => setTimeout(done, Math.min(ms, 5))),
    now: () => Date.now(),
    userId: () => 501,
  };
  const world: World = {
    root,
    home,
    bin,
    apps,
    bundle,
    state,
    running,
    systemCalls,
    host: undefined as unknown as ANetComponentsHost,
  };
  world.host = createANetComponentsHost({
    bundleDir: bundle,
    platform,
    arch,
    homeDir: home,
    applicationsDir: apps,
    localAppDataDir: localAppData,
    stateDir: state,
    inheritedEnv: {},
    system,
    logger: SILENT,
    timing: { quitWaitMs: 300, appStartWaitMs: 300, pollMs: 5 },
  });
  return world;
}

async function calls(world: World): Promise<string[]> {
  try {
    return (await readFile(join(world.home, "calls.log"), "utf8")).trim().split("\n");
  } catch {
    return [];
  }
}

async function exists(path: string): Promise<boolean> {
  return lstat(path).then(
    () => true,
    () => false,
  );
}

function stepOf(result: { steps: readonly { step: string }[] }, step: string) {
  return result.steps.find((item) => item.step === step);
}

async function statusOf(world: World, id: ANetInstallableComponentId) {
  const status = await world.host.service.getStatus();
  const component = status.components.find((item) => item.id === id);
  if (!component) throw new Error(`no status for ${id}`);
  return component;
}

describe("component versions", () => {
  it("compares versions like semver and reads them from command output", () => {
    expect(compareComponentVersions("0.3.9", "0.3.10")).toBe(-1);
    expect(compareComponentVersions("1.0.0", "1.0.0-rc.1")).toBe(1);
    expect(compareComponentVersions("0.1.0-dev", "0.1.0")).toBe(-1);
    expect(compareComponentVersions("1.0.0-alpha.2", "1.0.0-alpha.10")).toBe(-1);
    expect(compareComponentVersions("1.0.0+build.1", "1.0.0")).toBe(0);
    expect(compareComponentVersions("one", "1.0.0")).toBeNull();
    expect(
      versionFromOutput("anet 0.3.9 (commit d1ad854c, built 2026-10-23)\nmodules: a2a\n"),
    ).toBe("0.3.9");
    expect(versionFromOutput("anet-inbox 0.1.0-dev\n")).toBe("0.1.0-dev");
    expect(versionFromOutput("no version here")).toBeNull();
  });

  it("rejects malformed manifests", () => {
    const entry = {
      id: "anet",
      kind: "binary",
      version: "0.3.9",
      platform: "linux",
      arch: "x64",
      path: "anet",
      sha256: "a".repeat(64),
    };
    const parse = (components: unknown[]) =>
      parseANetComponentsManifest(JSON.stringify({ schema: 1, components }));
    expect(parse([entry]).state).toBe("ok");
    expect(parse([{ ...entry, path: "../anet" }]).state).toBe("invalid");
    expect(parse([{ ...entry, kind: "app" }]).state).toBe("invalid");
    expect(parse([{ ...entry, sha256: "xyz" }]).state).toBe("invalid");
    expect(parse([entry, entry]).state).toBe("invalid");
    expect(parseANetComponentsManifest("{").state).toBe("invalid");
  });
});

describe.skipIf(isWindows)("ANet components installer (temporary home)", () => {
  it("reports a build without components and installs nothing", async () => {
    const world = await makeWorld("linux", {});
    const host = createANetComponentsHost({
      bundleDir: null,
      platform: "linux",
      homeDir: world.home,
      stateDir: world.state,
      inheritedEnv: {},
      logger: SILENT,
    });
    const status = await host.service.getStatus();
    expect(status.availability).toBe("not-included");
    expect(status.components.map((item) => item.carriedVersion)).toEqual([null, null]);
    expect(await host.runAutomatic()).toBeNull();
    expect((await host.service.install({ id: "anet" })).outcome).toBe("unavailable");
    // 空 manifest（构建未设置 ANET_ONE_COMPONENTS_DIR）同样是「不携带」。
    expect((await world.host.service.getStatus()).availability).toBe("not-included");
    expect(await readdir(world.home)).toEqual([]);
    expect(
      (
        await createANetComponentsHost({
          platform: "freebsd",
          homeDir: world.home,
          stateDir: world.state,
          logger: SILENT,
        }).service.getStatus()
      ).availability,
    ).toBe("unsupported");
  });

  it("installs fresh components automatically without touching the node", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9", inbox: "0.1.0" });
    world.running.add("/usr/lib/anet/anet"); // 一个正在运行的 anet 节点，Inbox 可以声明能力。
    const activity = await world.host.runAutomatic();
    expect(activity?.trigger).toBe("automatic");
    expect(activity?.state).toBe("finished");
    expect(activity?.items.map((item) => [item.id, item.state, item.toVersion])).toEqual([
      ["anet", "done", "0.3.9"],
      ["anet-inbox", "done", "0.1.0"],
    ]);
    for (const name of ["anet", "anet-inbox"]) {
      const info = await lstat(join(world.bin, name));
      expect(info.mode & 0o777).toBe(0o755);
      expect(await fileDigest(join(world.bin, name))).toBe(
        await fileDigest(join(world.bundle, name)),
      );
      expect(await exists(join(world.bin, `${name}.anet-one-prev`))).toBe(false);
    }
    expect(await calls(world)).toContain(
      `anet-inbox install --service --yes --anet ${join(world.bin, "anet")}`,
    );
    // 不创建身份、不启动守护进程、不写 ~/.anet/config.json。
    expect(await exists(join(world.home, ".anet"))).toBe(false);
    expect((await calls(world)).some((line) => line.startsWith("anet up"))).toBe(false);
    expect((await readdir(world.home)).sort()).toEqual([".local", "calls.log"]);
    expect((await readdir(world.bin)).sort()).toEqual(["anet", "anet-inbox"]);
    const anet = await statusOf(world, "anet");
    expect(anet).toMatchObject({
      installed: true,
      installedVersion: "0.3.9",
      comparison: "same",
      matchesCarried: true,
      running: false,
    });
    expect((await world.host.service.getActivity()).activity?.state).toBe("finished");
  });

  it("leaves an equal version alone", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9" });
    await mkdir(world.bin, { recursive: true });
    await writeFile(join(world.bin, "anet"), fakeBinary("anet", "0.3.9"), { mode: 0o755 });
    const before = await fileDigest(join(world.bin, "anet"));
    expect(await world.host.runAutomatic()).toBeNull();
    const result = await world.host.service.install({ id: "anet" });
    expect(result.outcome).toBe("unchanged");
    expect(stepOf(result, "check")).toMatchObject({ outcome: "skipped", code: "same-version" });
    expect(await fileDigest(join(world.bin, "anet"))).toBe(before);
    expect(await exists(join(world.bin, "anet.anet-one-prev"))).toBe(false);
  });

  it("never replaces a newer version, not even by repair", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9" });
    await mkdir(world.bin, { recursive: true });
    await writeFile(join(world.bin, "anet"), fakeBinary("anet", "0.4.0"), { mode: 0o755 });
    const before = await fileDigest(join(world.bin, "anet"));
    expect(await world.host.runAutomatic()).toBeNull();
    for (const action of ["install", "repair"] as const) {
      const result = await world.host.service[action]({ id: "anet" });
      expect(result.outcome).toBe("unchanged");
      expect(stepOf(result, "check")).toMatchObject({ code: "newer-version", detail: "0.4.0" });
    }
    expect(await fileDigest(join(world.bin, "anet"))).toBe(before);
    expect(await statusOf(world, "anet")).toMatchObject({
      comparison: "newer",
      installedVersion: "0.4.0",
    });
  });

  it("upgrades an older version and keeps the previous file", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9" });
    await mkdir(world.bin, { recursive: true });
    const old = fakeBinary("anet", "0.3.8");
    await writeFile(join(world.bin, "anet"), old, { mode: 0o755 });
    expect((await statusOf(world, "anet")).comparison).toBe("older");
    const activity = await world.host.runAutomatic();
    expect(activity?.items).toEqual([
      { id: "anet", action: "install", fromVersion: "0.3.8", toVersion: "0.3.9", state: "done" },
    ]);
    expect(await readFile(join(world.bin, "anet.anet-one-prev"), "utf8")).toBe(old);
    expect(await fileDigest(join(world.bin, "anet"))).toBe(
      await fileDigest(join(world.bundle, "anet")),
    );
    expect((await readdir(world.bin)).sort()).toEqual(["anet", "anet.anet-one-prev"]);
  });

  it("stops at a checksum mismatch and keeps the previous state", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9" });
    await mkdir(world.bin, { recursive: true });
    const old = fakeBinary("anet", "0.3.8");
    await writeFile(join(world.bin, "anet"), old, { mode: 0o755 });
    await writeFile(join(world.bundle, "anet"), fakeBinary("anet", "6.6.6"), { mode: 0o755 });
    const result = await world.host.service.install({ id: "anet" });
    expect(result.outcome).toBe("failed");
    expect(stepOf(result, "verify-source")).toMatchObject({
      outcome: "failed",
      code: "checksum-mismatch",
    });
    expect(await readFile(join(world.bin, "anet"), "utf8")).toBe(old);
    expect(await readdir(world.bin)).toEqual(["anet"]);
  });

  it.skipIf(isRoot)("reports an unwritable target and writes nothing", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9" });
    await mkdir(world.bin, { recursive: true });
    await chmod(world.bin, 0o555);
    const result = await world.host.service.install({ id: "anet" });
    expect(result.outcome).toBe("failed");
    expect(stepOf(result, "prepare-target")).toMatchObject({
      outcome: "failed",
      code: "not-writable",
      detail: world.bin,
    });
    expect(result.steps.some((step) => step.step === "copy")).toBe(false);
    expect(await readdir(world.bin)).toEqual([]);
  });

  it("does not reinstall a component the owner uninstalled", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9", inbox: "0.1.0" });
    world.running.add("/opt/anet/anet");
    await world.host.runAutomatic();
    const uninstalled = await world.host.service.uninstall({ id: "anet-inbox" });
    expect(uninstalled.outcome).toBe("done");
    expect(stepOf(uninstalled, "unregister-service")?.outcome).toBe("done");
    expect(stepOf(uninstalled, "remember-choice")).toMatchObject({ code: "held-back" });
    expect(await calls(world)).toContain(
      `anet-inbox uninstall --yes --anet ${join(world.bin, "anet")}`,
    );
    expect(await exists(join(world.bin, "anet-inbox"))).toBe(false);
    expect(await exists(join(world.bin, "anet-inbox.anet-one-prev"))).toBe(true);
    expect(JSON.parse(await readFile(join(world.state, "anet-components.json"), "utf8"))).toEqual({
      version: 1,
      automatic: true,
      uninstalledByOwner: ["anet-inbox"],
      coreKeepRunning: true,
    });
    expect(await statusOf(world, "anet-inbox")).toMatchObject({ installed: false, heldBack: true });
    // 下一次启动：不再自动安装。
    expect(await world.host.runAutomatic()).toBeNull();
    expect(await exists(join(world.bin, "anet-inbox"))).toBe(false);
    // 本人再次安装：恢复自动更新。
    const reinstalled = await world.host.service.install({ id: "anet-inbox" });
    expect(reinstalled.outcome).toBe("done");
    expect(stepOf(reinstalled, "remember-choice")).toMatchObject({ code: "cleared" });
    expect((await statusOf(world, "anet-inbox")).heldBack).toBe(false);
  });

  it("rolls back a fresh ANet Inbox when its own installation fails", async () => {
    const world = await makeWorld("linux", { inbox: "0.1.0" });
    await writeFile(join(world.home, "fail-install"), "");
    const result = await world.host.service.install({ id: "anet-inbox" });
    expect(result.outcome).toBe("failed");
    expect(stepOf(result, "register-service")).toMatchObject({
      outcome: "failed",
      code: "command-failed",
      detail: "anet-inbox: the anet node is not running",
    });
    expect(await exists(join(world.bin, "anet-inbox"))).toBe(false);
    expect(await calls(world)).toEqual([
      "anet-inbox install --service --yes",
      "anet-inbox uninstall --yes",
    ]);
  });

  it("leaves ANet Inbox out of the automatic run without ANet Local or a running node", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9", inbox: "0.1.0" });
    const activity = await world.host.runAutomatic();
    expect(activity?.items.map((item) => item.id)).toEqual(["anet"]);
    expect(await exists(join(world.bin, "anet-inbox"))).toBe(false);
  });

  it("respects the automatic installation switch", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9" });
    expect(await world.host.service.setAutomatic({ enabled: false })).toEqual({ automatic: false });
    expect(await world.host.runAutomatic()).toBeNull();
    expect(await world.host.service.getActivity()).toEqual({ pending: false, activity: null });
    expect(await exists(join(world.bin, "anet"))).toBe(false);
    expect((await world.host.service.getStatus()).automatic).toBe(false);
    await expect(
      world.host.service.setAutomatic({ enabled: "yes" as unknown as boolean }),
    ).rejects.toThrow(/invalid-request/);
    await expect(
      world.host.service.install({ id: "other" as ANetInstallableComponentId }),
    ).rejects.toThrow(/invalid-request/);
  });

  it("refuses a second operation while one is running", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9", inbox: "0.1.0" });
    world.running.add("/opt/anet/anet");
    const results = await Promise.all([
      world.host.service.install({ id: "anet" }),
      world.host.service.install({ id: "anet-inbox" }),
    ]);
    expect(results.map((result) => result.outcome).sort()).toEqual(["busy", "done"]);
    expect(await exists(join(world.state, "anet-components.lock"))).toBe(false);
  });

  it("has no local core outside macOS and never installs it as a component", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9", local: "0.5.0" });
    const status = await world.host.service.getStatus();
    expect(status.components.map((item) => item.id)).toEqual(["anet", "anet-inbox"]);
    expect(status.core).toMatchObject({
      state: "unsupported",
      carriedVersion: null,
      location: null,
    });
    await expect(
      world.host.service.install({ id: "anet-local" as ANetInstallableComponentId }),
    ).rejects.toThrow(/invalid-request/);
    expect(await world.host.service.controlCore({ action: "start" })).toMatchObject({
      outcome: "unavailable",
    });
    expect(world.systemCalls).toEqual([]);
  });
});

/* Windows（specs/anet-components.md「Windows」）：只安装 anet.exe，装在 %LOCALAPPDATA%\Programs\anet；
   ANet Inbox、本机核心与代理连接不提供。这里在 Linux 上模拟 Windows 的目录与规则；正在运行的
   .exe 不能覆盖这一点只有真实的 Windows 能验证，这里检查替换走的是改名而不是复制。 */
describe.skipIf(isWindows)("ANet components on Windows (simulated)", () => {
  it("installs anet.exe per user and offers neither ANet Inbox nor agent connections", async () => {
    const world = await makeWorld("win32", { anet: "0.4.0" });
    const status = await world.host.service.getStatus();
    expect(status.availability).toBe("available");
    expect(status.core.state).toBe("unsupported");
    const inbox = status.components.find((item) => item.id === "anet-inbox");
    expect(inbox).toMatchObject({ supported: false, carriedVersion: null });
    const activity = await world.host.runAutomatic();
    expect(activity?.items.map((item) => [item.id, item.state, item.toVersion])).toEqual([
      ["anet", "done", "0.4.0"],
    ]);
    expect(await readdir(world.bin)).toEqual(["anet.exe"]);
    expect(await statusOf(world, "anet")).toMatchObject({
      installed: true,
      installedVersion: "0.4.0",
      location: join(world.bin, "anet.exe"),
    });
    // The version was read from the installed anet.exe (Windows commands receive no HOME).
    expect(await exists(join(world.home, ".local"))).toBe(false);
    expect((await world.host.service.getAgentConnections()).availability).toBe("unsupported");
    await expect(world.host.service.install({ id: "anet-inbox" })).resolves.toMatchObject({
      outcome: "unavailable",
    });
  });

  it("renames the running anet.exe aside instead of overwriting it", async () => {
    const world = await makeWorld("win32", { anet: "0.4.0" });
    await mkdir(world.bin, { recursive: true });
    const old = fakeBinary("anet", "0.3.9");
    await writeFile(join(world.bin, "anet.exe"), old, { mode: 0o755 });
    const before = (await stat(join(world.bin, "anet.exe"))).ino;
    world.running.add(join(world.bin, "anet.exe").toUpperCase().toLowerCase());
    expect((await statusOf(world, "anet")).running).toBe(true);
    const result = await world.host.service.install({ id: "anet" });
    expect(result.outcome).toBe("done");
    // 同一个文件（inode 不变）改名为保留文件：正在运行的节点继续使用它。
    expect((await stat(join(world.bin, "anet.exe.anet-one-prev"))).ino).toBe(before);
    expect(await readFile(join(world.bin, "anet.exe.anet-one-prev"), "utf8")).toBe(old);
    expect(await fileDigest(join(world.bin, "anet.exe"))).toBe(
      await fileDigest(join(world.bundle, "anet.exe")),
    );
    const uninstall = await world.host.service.uninstall({ id: "anet" });
    expect(uninstall.outcome).toBe("done");
    expect(await readdir(world.bin)).toEqual(["anet.exe.anet-one-prev"]);
  });

  it("gives Windows commands their system directories and nothing else", () => {
    const layout = resolveANetComponentsLayout({
      platform: "win32",
      homeDir: "C:\\Users\\owner",
      localAppDataDir: "C:\\Users\\owner\\AppData\\Local",
      env: {},
    });
    expect(componentTarget(layout, "anet")).toMatch(/Programs.anet.anet\.exe$/);
    const env = componentCommandEnv(layout, {
      SystemRoot: "D:\\Win",
      USERPROFILE: "C:\\Users\\owner",
      TEMP: "C:\\Temp",
      PSModulePath: "C:\\Program Files\\PowerShell\\7\\Modules",
      OPENAI_API_KEY: "secret",
    });
    expect(env.PATH?.split(";")).toEqual([
      layout.binDir,
      "D:\\Win\\System32",
      "D:\\Win",
      "D:\\Win\\System32\\Wbem",
      "D:\\Win\\System32\\WindowsPowerShell\\v1.0",
    ]);
    expect(env).toMatchObject({ SystemRoot: "D:\\Win", USERPROFILE: "C:\\Users\\owner" });
    expect(env).not.toHaveProperty("PSModulePath");
    expect(env).not.toHaveProperty("OPENAI_API_KEY");
    expect(env).not.toHaveProperty("HOME");
  });

  it("reads the Windows process list without regard to case", () => {
    const listed = parseWindowsExecutables(
      "C:\\Windows\\explorer.exe\r\n\r\nC:\\Users\\Owner\\AppData\\Local\\Programs\\anet\\ANET.EXE\r\nnot a path\r\n",
    );
    expect([...listed]).toEqual([
      "c:\\windows\\explorer.exe",
      "c:\\users\\owner\\appdata\\local\\programs\\anet\\anet.exe",
    ]);
    expect(anetDaemonRunning(listed)).toBe(true);
    expect(
      runningOf(listed, "C:\\Users\\Owner\\AppData\\Local\\Programs\\anet\\anet.exe", "win32"),
    ).toBe(true);
    expect(anetDaemonRunning(new Set(["/usr/local/bin/anet-inbox"]))).toBe(false);
  });
});

/* anet 0.4.0 第一次启动时转换数据（user_version 5，之后 0.3 拒绝该目录）。替换前检查转换所需的空间。 */
describe.skipIf(isWindows)("anet 0.4.0 data format", () => {
  async function storeOf(home: string, identity: string | null, bytes: number): Promise<void> {
    const dir = identity ? join(home, "ids", identity, "interactions") : join(home, "interactions");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "interactions.db"), Buffer.alloc(bytes));
  }

  it("applies only when an older release is replaced by 0.4.0 or later", () => {
    expect(crossesDataFormat("0.3.9", "0.4.0")).toBe(true);
    expect(crossesDataFormat("0.3.9", "0.4.1")).toBe(true);
    expect(crossesDataFormat("0.4.0", "0.4.1")).toBe(false);
    expect(crossesDataFormat("0.3.8", "0.3.9")).toBe(false);
    expect(crossesDataFormat(null, "0.4.0")).toBe(false);
  });

  it("refuses the replacement when the largest store cannot be converted", async () => {
    const root = await mkdtemp(join(tmpdir(), "anet-home-"));
    roots.push(root);
    await storeOf(root, null, 1000);
    await storeOf(root, "work", 3000);
    expect(await largestStore(root)).toBe(3000);
    const short = new StepLog();
    expect(await checkDataFormatSpace(root, "0.3.9", "0.4.0", short, async () => 5999)).toBe(false);
    expect(short.list).toEqual([
      expect.objectContaining({
        step: "check-space",
        outcome: "failed",
        code: "insufficient-space",
      }),
    ]);
    const enough = new StepLog();
    expect(await checkDataFormatSpace(root, "0.3.9", "0.4.0", enough, async () => 6000)).toBe(true);
    expect(enough.list).toEqual([
      expect.objectContaining({ step: "check-space", outcome: "done", code: "converts-data" }),
    ]);
    const same = new StepLog();
    expect(await checkDataFormatSpace(root, "0.4.0", "0.4.1", same, async () => 0)).toBe(true);
    expect(same.list).toEqual([]);
  });

  it("notes the conversion when anet 0.3 is upgraded", async () => {
    const world = await makeWorld("linux", { anet: "0.4.0" });
    await mkdir(world.bin, { recursive: true });
    await writeFile(join(world.bin, "anet"), fakeBinary("anet", "0.3.9"), { mode: 0o755 });
    await storeOf(join(world.home, ".anet"), null, 4096);
    const result = await world.host.service.install({ id: "anet" });
    expect(result.outcome).toBe("done");
    expect(stepOf(result, "check-space")).toMatchObject({ outcome: "done", code: "converts-data" });
    expect(stepOf(result, "replace")).toMatchObject({ outcome: "done" });
  });
});
