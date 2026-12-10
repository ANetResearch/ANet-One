import { createServer, type Server } from "node:http";
import { chmod, lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createANetComponentsHost,
  type ANetComponentsHost,
} from "../src/anet-components/anetComponentsService.js";
import type { ANetComponentId } from "../src/anet-components/contract.js";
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
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* 随包 ANet 组件的安装器（specs/anet-components.md）。所有安装都在临时 home 目录中进行，
   组件是记录参数的假脚本与带 Info.plist 的假应用程序包；从不运行真实的 open、osascript 或 ps，
   也不碰本机真实的 ~/.local/bin、/Applications、~/.anet 或 ~/.anet-inbox。 */

const isWindows = process.platform === "win32";
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const roots: string[] = [];
const servers: Server[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) await new Promise((done) => server.close(done));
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
  platform: "linux" | "darwin",
  carried: { anet?: string; inbox?: string; local?: string },
  options: { quitStops?: boolean } = {},
): Promise<World> {
  const root = await mkdtemp(join(tmpdir(), "anet-components-"));
  roots.push(root);
  const home = join(root, "home");
  const bin = join(home, ".local", "bin");
  const apps = join(root, "Applications");
  const bundle = join(root, "bundle");
  const state = join(root, "state");
  await mkdir(home, { recursive: true });
  await mkdir(apps, { recursive: true });
  await mkdir(bundle, { recursive: true });
  const arch = process.arch;
  const components: object[] = [];
  if (carried.anet) {
    await writeFile(join(bundle, "anet"), fakeBinary("anet", carried.anet), { mode: 0o755 });
    components.push({
      id: "anet",
      kind: "binary",
      version: carried.anet,
      platform,
      arch,
      path: "anet",
      sha256: await fileDigest(join(bundle, "anet")),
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
        if (file === "/usr/bin/osascript" && options.quitStops !== false) {
          running.delete(join(apps, "ANet Local.app", "Contents", "MacOS", "ANetLocal"));
        }
        return { code: 0, stdout: "", stderr: "", timedOut: false, error: null };
      }
      return real.run(file, args, runOptions);
    },
    listExecutables: async () => new Set(running),
    requestLocalApi: real.requestLocalApi,
    sleep: (ms) => new Promise((done) => setTimeout(done, Math.min(ms, 5))),
    now: () => Date.now(),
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

async function statusOf(world: World, id: ANetComponentId) {
  const status = await world.host.service.getStatus();
  const component = status.components.find((item) => item.id === id);
  if (!component) throw new Error(`no status for ${id}`);
  return component;
}

/** 一个应答 ANet Local 本机接口的 Unix 套接字服务器；记录请求。 */
async function fakeLocalApi(
  world: World,
  handle: (method: string, path: string, body: unknown) => unknown,
): Promise<string[]> {
  const requests: string[] = [];
  const dir = join(world.home, ".anet-local", "run");
  await mkdir(dir, { recursive: true });
  const server = createServer((req, res) => {
    let text = "";
    req.on("data", (chunk: Buffer) => (text += chunk.toString("utf8")));
    req.on("end", () => {
      const body = text ? (JSON.parse(text) as unknown) : null;
      requests.push(`${req.method} ${req.url} ${text}`);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(handle(req.method ?? "", req.url ?? "", body)));
    });
  });
  await new Promise<void>((done) => server.listen(join(dir, "api.sock"), done));
  servers.push(server);
  return requests;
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
    expect(status.components.map((item) => item.carriedVersion)).toEqual([null, null, null]);
    expect(await host.runAutomatic()).toBeNull();
    expect((await host.service.install({ id: "anet" })).outcome).toBe("unavailable");
    // 空 manifest（构建未设置 ANET_ONE_COMPONENTS_DIR）同样是「不携带」。
    expect((await world.host.service.getStatus()).availability).toBe("not-included");
    expect(await readdir(world.home)).toEqual([]);
    expect(
      (
        await createANetComponentsHost({
          platform: "win32",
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
    await expect(world.host.service.install({ id: "other" as ANetComponentId })).rejects.toThrow(
      /invalid-request/,
    );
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

  it("installs ANet Local on macOS, starts it and asks it to start at login", async () => {
    const world = await makeWorld("darwin", { local: "0.5.0" });
    const target = join(world.apps, "ANet Local.app");
    const requests = await fakeLocalApi(world, (_method, path, body) =>
      path === "/api/settings"
        ? { launchAtLogin: (body as { launchAtLogin: boolean }).launchAtLogin }
        : {},
    );
    const result = await world.host.service.install({ id: "anet-local" });
    expect(result.outcome).toBe("done");
    expect(result.steps.map((step) => [step.step, step.outcome])).toEqual([
      ["check", "done"],
      ["verify-source", "done"],
      ["prepare-target", "done"],
      ["copy", "done"],
      ["verify-copy", "done"],
      ["quit-app", "skipped"],
      ["backup", "skipped"],
      ["replace", "done"],
      ["open-app", "done"],
      ["login-item", "done"],
    ]);
    expect(await treeDigest(target)).toBe(await treeDigest(join(world.bundle, "ANet Local.app")));
    expect(world.systemCalls).toEqual([`/usr/bin/open ${target}`]);
    expect(requests).toEqual(['POST /api/settings {"launchAtLogin":true}']);
    expect(await readdir(world.apps)).toEqual(["ANet Local.app"]);
    expect(await statusOf(world, "anet-local")).toMatchObject({
      installedVersion: "0.5.0",
      comparison: "same",
      matchesCarried: true,
      location: target,
    });
  });

  it("replaces an older running ANet Local through its own quit path and keeps a backup", async () => {
    const world = await makeWorld("darwin", { local: "0.5.0" });
    const target = join(world.apps, "ANet Local.app");
    await writeApp(target, "0.4.0");
    const executable = join(target, "Contents", "MacOS", "ANetLocal");
    world.running.add(executable);
    const requests = await fakeLocalApi(world, (_method, path) => {
      if (path === "/api/app/quit") world.running.delete(executable);
      return { ok: true };
    });
    expect(await statusOf(world, "anet-local")).toMatchObject({
      comparison: "older",
      running: true,
    });
    const activity = await world.host.runAutomatic();
    expect(activity?.items[0]).toMatchObject({
      id: "anet-local",
      fromVersion: "0.4.0",
      state: "done",
    });
    expect(requests).toEqual(["POST /api/app/quit {}"]);
    const backup = join(
      world.home,
      "Library",
      "Application Support",
      "ANet One",
      "component-backups",
      "ANet Local.app",
    );
    expect(await readFile(join(backup, "Contents", "Info.plist"), "utf8")).toContain("0.4.0");
    expect(await readFile(join(target, "Contents", "Info.plist"), "utf8")).toContain("0.5.0");
    // 替换前在运行：启动新版本；升级不改登录项。
    expect(world.systemCalls).toEqual([`/usr/bin/open ${target}`]);
  });

  it("keeps the running ANet Local when it does not quit", async () => {
    const world = await makeWorld("darwin", { local: "0.5.0" }, { quitStops: false });
    const target = join(world.apps, "ANet Local.app");
    await writeApp(target, "0.4.0");
    world.running.add(join(target, "Contents", "MacOS", "ANetLocal"));
    const result = await world.host.service.install({ id: "anet-local" });
    expect(result.outcome).toBe("failed");
    expect(stepOf(result, "quit-app")).toMatchObject({ outcome: "failed", code: "still-running" });
    expect(world.systemCalls).toEqual([
      '/usr/bin/osascript -e tell application id "cn.org.agentnetwork.anetlocal" to quit',
    ]);
    expect(await readFile(join(target, "Contents", "Info.plist"), "utf8")).toContain("0.4.0");
    expect(await readdir(world.apps)).toEqual(["ANet Local.app"]);
  });

  it("uninstalls ANet Local into the backup folder and leaves its data", async () => {
    const world = await makeWorld("darwin", { local: "0.5.0" });
    const target = join(world.apps, "ANet Local.app");
    await writeApp(target, "0.5.0");
    const data = join(world.home, "Library", "Application Support", "ANetLocal");
    await mkdir(data, { recursive: true });
    await writeFile(join(data, "anetlocal.sqlite"), "data");
    const result = await world.host.service.uninstall({ id: "anet-local" });
    expect(result.outcome).toBe("done");
    expect(stepOf(result, "login-item")).toMatchObject({
      outcome: "skipped",
      code: "no-interface",
    });
    expect(stepOf(result, "remove")).toMatchObject({ outcome: "done", code: "data-kept" });
    expect(await exists(target)).toBe(false);
    expect(await readFile(join(data, "anetlocal.sqlite"), "utf8")).toBe("data");
    expect(await world.host.runAutomatic()).toBeNull();
    expect(await exists(target)).toBe(false);
  });

  it("does not offer ANet Local outside macOS", async () => {
    const world = await makeWorld("linux", { anet: "0.3.9", local: "0.5.0" });
    const local = await statusOf(world, "anet-local");
    expect(local).toMatchObject({ supported: false, carriedVersion: null, location: null });
    expect((await world.host.service.install({ id: "anet-local" })).outcome).toBe("unavailable");
  });
});
