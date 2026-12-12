import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ALL_RECORDS_OFF, setRecordState } from "@anet-one/shared";
import {
  createANetComponentsHost,
  quitLocalCoreOnAppQuit,
  type ANetComponentsHost,
} from "../src/anet-components/anetComponentsService.js";
import {
  agentProgramOf,
  parseLaunchctlPrint,
  renderCoreAgentPlist,
} from "../src/anet-components/coreAgent.js";
import { DEFAULT_LOCAL_CORE_PORT } from "../src/anet-components/coreSupport.js";
import { treeDigest } from "../src/anet-components/manifest.js";
import {
  createDefaultANetComponentsSystem,
  type ANetComponentsCommandResult,
  type ANetComponentsSystem,
} from "../src/anet-components/system.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";
import { createFakeCore, type FakeCore } from "./fixtures/fakeANetLocalCore.js";

/* 本机核心的生命周期与从独立应用的迁移（specs/anet-components.md「Local core」「Migration」）。
   一台模拟的 Mac：临时 home 与「应用程序」文件夹、ANet One 应用程序包内随包的核心、模拟的 launchd
   （拦截 /bin/launchctl 的 print、bootstrap、bootout、kickstart）、模拟的 open 与 osascript，以及在
   临时 home 的 ~/.anet-local/run/api.sock 上应答的假核心。从不运行真实的 launchctl、open 或 osascript，
   也不碰本机真实的 ~/Library 或 /Applications。 */

const isWindows = process.platform === "win32";
const roots: string[] = [];
const cores: FakeCore[] = [];

afterEach(async () => {
  for (const core of cores.splice(0)) await core.close();
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

const SILENT: ServiceLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

const UID = 501;
const TARGET = `gui/${UID}/chat.anet.one.core`;
const STANDALONE_ID = "cn.org.agentnetwork.anetlocal";

function infoPlist(fields: { id: string; version: string; executable: string }): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<plist version="1.0">',
    "<dict>",
    `    <key>CFBundleExecutable</key><string>${fields.executable}</string>`,
    `    <key>CFBundleIdentifier</key><string>${fields.id}</string>`,
    `    <key>CFBundleShortVersionString</key><string>${fields.version}</string>`,
    "</dict>",
    "</plist>",
    "",
  ].join("\n");
}

async function writeCoreApp(path: string, version: string): Promise<void> {
  await mkdir(join(path, "Contents", "MacOS"), { recursive: true });
  await writeFile(
    join(path, "Contents", "Info.plist"),
    infoPlist({ id: STANDALONE_ID, version, executable: "ANetLocal" }),
  );
  await writeFile(join(path, "Contents", "MacOS", "ANetLocal"), `#!/bin/sh\n# ${version}\n`, {
    mode: 0o755,
  });
}

function ok(stdout = ""): ANetComponentsCommandResult {
  return { code: 0, stdout, stderr: "", timedOut: false, error: null };
}

function fail(code: number, stderr: string): ANetComponentsCommandResult {
  return { code, stdout: "", stderr, timedOut: false, error: null };
}

interface MacOptions {
  /** 随包核心的版本；null 为不携带核心的构建。 */
  readonly carried?: string | null;
  /** /Applications/ANet Local.app 的版本；null 为没有独立应用。 */
  readonly standalone?: string | null;
  readonly standaloneRunning?: boolean;
  readonly standaloneLoginItem?: boolean;
  /** 独立应用不经本机接口退出（拒绝 POST /api/app/quit）。 */
  readonly standaloneRefusesQuit?: boolean;
  /** Apple 事件的退出是否生效。 */
  readonly appleEventQuits?: boolean;
  /** 随包核心的 --version 失败。 */
  readonly versionFails?: boolean;
  /** launchd 启动的核心立即异常退出。 */
  readonly coreCrashes?: boolean;
  /** 随包核心报告的权限（GET /api/permissions）。 */
  readonly permissions?: Record<string, unknown>;
  /** ANet One 应用程序包所在目录（缺省 <root>/Applications）。 */
  readonly hostDir?: string;
  /** 随包核心报告的签名（缺省 team）。 */
  readonly coreSignature?: "team" | "adhoc" | "unsigned";
  /** 随包核心报告的已配对设备（缺省与独立应用相同）。 */
  readonly coreDevices?: readonly string[];
  /** 卡片网关在独立应用退出后仍然应答。 */
  readonly gatewayStuck?: boolean;
  /** 数据目录中没有 secrets.json。 */
  readonly noSecrets?: boolean;
  /** launchd 启动的核心进程在运行却不应答：第一次（"once"，kickstart -k 之后正常）或一直（"always"）。 */
  readonly coreHangs?: "once" | "always";
}

interface Launchd {
  loaded: boolean;
  program: string | null;
  pid: number | null;
  lastExit: number | null;
}

interface Mac {
  readonly root: string;
  readonly home: string;
  readonly apps: string;
  readonly state: string;
  readonly socket: string;
  readonly plist: string;
  readonly standaloneApp: string;
  readonly backup: string;
  readonly dataDir: string;
  hostApp: string;
  bundle: string;
  carriedExe: string;
  /** 每一条外部命令（launchctl、open、osascript 与核心的 --version）。 */
  readonly calls: string[];
  readonly launchd: Launchd;
  /** 进程表（可执行文件的绝对路径）。 */
  readonly running: Set<string>;
  /** 正在应答的核心（以可执行文件为键）；同一时刻最多有过几个。 */
  readonly serving: Map<string, FakeCore>;
  /** 进程号到可执行文件（ps -p 读取）。 */
  readonly pids: Map<number, string>;
  /** 加在 Date.now() 上的毫秒数（模拟时间流逝）。 */
  clockOffset: number;
  maxServing: number;
  /** 不应答的核心已出现过几次（coreHangs）。 */
  hangs: number;
  options: MacOptions;
  host: ANetComponentsHost;
}

function launchctlPrint(launchd: Launchd): string {
  return [
    `${TARGET} = {`,
    "\tactive count = 1",
    `\tpath = /Users/owner/Library/LaunchAgents/chat.anet.one.core.plist`,
    "\ttype = LaunchAgent",
    `\tstate = ${launchd.pid ? "running" : "not running"}`,
    "",
    `\tprogram = ${launchd.program ?? ""}`,
    ...(launchd.pid ? [`\tpid = ${launchd.pid}`] : []),
    ...(launchd.lastExit !== null ? [`\tlast exit code = ${launchd.lastExit}`] : []),
    "}",
    "",
  ].join("\n");
}

async function versionOfApp(app: string): Promise<string> {
  const xml = await readFile(join(app, "Contents", "Info.plist"), "utf8");
  return /<key>CFBundleShortVersionString<\/key><string>([^<]+)</.exec(xml)?.[1] ?? "0.0.0";
}

/** 启动一个核心进程（launchd 或 open 启动）；0.3.0 起有单实例保护：已有核心应答时以 0 退出。 */
async function launchCore(mac: Mac, executable: string, how: "launchd" | "open"): Promise<boolean> {
  const app = dirname(dirname(dirname(executable)));
  const version = await versionOfApp(app).catch(() => null);
  if (version === null) {
    if (how === "launchd") mac.launchd.lastExit = 78;
    return false;
  }
  const guarded = !version.startsWith("0.1.") && !version.startsWith("0.2.");
  if (how === "launchd" && mac.options.coreCrashes && executable === mac.carriedExe) {
    mac.launchd.lastExit = 1;
    return false;
  }
  if (
    how === "launchd" &&
    executable === mac.carriedExe &&
    (mac.options.coreHangs === "always" || (mac.options.coreHangs === "once" && mac.hangs === 0))
  ) {
    mac.hangs += 1;
    mac.launchd.pid = 4000 + mac.hangs;
    return true;
  }
  if (guarded && mac.serving.size > 0) {
    if (how === "launchd") mac.launchd.lastExit = 0;
    return false;
  }
  const standalone = executable.startsWith(mac.apps + "/ANet Local.app");
  const pid = (how === "launchd" ? 4100 : 7100) + mac.calls.length;
  const background = how === "launchd";
  const core = createFakeCore({
    version,
    mode: background ? "background" : guarded ? "menubar" : undefined,
    loginItemRoute: guarded && how === "open" ? true : undefined,
    loginItem: standalone ? (mac.options.standaloneLoginItem ?? true) : false,
    permissions: background
      ? (mac.options.permissions ?? {
          localNetwork: { state: "allowed", detail: "", needed: true },
          speechRecognition: { state: "notDetermined", needed: false },
          keychain: { backend: "keychain", state: "ok", fileItems: 0 },
        })
      : undefined,
    identity: guarded
      ? {
          path: app,
          executable,
          pid,
          signature: background ? (mac.options.coreSignature ?? "team") : "team",
        }
      : undefined,
    deviceIds: background ? mac.options.coreDevices : undefined,
    onQuit: () => {
      mac.serving.delete(executable);
      mac.running.delete(executable);
      mac.pids.delete(pid);
      if (mac.launchd.program === executable && how === "launchd") {
        mac.launchd.pid = null;
        mac.launchd.lastExit = 0;
      }
    },
  });
  if (standalone && mac.options.standaloneRefusesQuit) {
    for (let i = 0; i < 20; i += 1) core.failNext("POST", "/api/app/quit", 500, { error: "busy" });
  }
  cores.push(core);
  await core.listen(mac.socket);
  mac.serving.set(executable, core);
  mac.maxServing = Math.max(mac.maxServing, mac.serving.size);
  mac.running.add(executable);
  mac.pids.set(pid, executable);
  if (how === "launchd") mac.launchd.pid = pid;
  return true;
}

async function stopCore(mac: Mac, executable: string): Promise<void> {
  const core = mac.serving.get(executable);
  mac.serving.delete(executable);
  mac.running.delete(executable);
  for (const [pid, path] of mac.pids) if (path === executable) mac.pids.delete(pid);
  await core?.close();
}

async function launchctl(mac: Mac, args: readonly string[]): Promise<ANetComponentsCommandResult> {
  const { launchd } = mac;
  const [verb, target, plistPath] = args;
  switch (verb) {
    case "print":
      if (target !== TARGET) return fail(64, "bad target");
      return launchd.loaded ? ok(launchctlPrint(launchd)) : fail(113, "Could not find service");
    case "bootstrap": {
      if (target !== `gui/${UID}` || plistPath !== mac.plist) return fail(64, "bad target");
      if (launchd.loaded) return fail(5, "Bootstrap failed: 5: Input/output error");
      const content = await readFile(mac.plist, "utf8");
      launchd.loaded = true;
      launchd.program = agentProgramOf(content);
      launchd.lastExit = null;
      if (/<key>RunAtLoad<\/key>\s*<true\/>/.test(content) && launchd.program) {
        await launchCore(mac, launchd.program, "launchd");
      }
      return ok();
    }
    case "bootout":
      if (target !== TARGET) return fail(64, "bad target");
      if (!launchd.loaded) return fail(3, "Boot-out failed: 3: No such process");
      if (launchd.pid !== null && launchd.program) await stopCore(mac, launchd.program);
      launchd.loaded = false;
      launchd.pid = null;
      return ok();
    case "kickstart": {
      const restart = target === "-k";
      const service = restart ? plistPath : target;
      if (service !== TARGET) return fail(64, "bad target");
      if (!launchd.loaded) return fail(113, "Could not find service");
      if (restart && launchd.pid !== null) {
        // -k：launchd 结束这个任务自己的进程。
        if (launchd.program) await stopCore(mac, launchd.program);
        launchd.pid = null;
      }
      if (launchd.pid === null && launchd.program)
        await launchCore(mac, launchd.program, "launchd");
      return ok();
    }
    default:
      return fail(64, "usage");
  }
}

async function makeMac(options: MacOptions = {}): Promise<Mac> {
  const root = await mkdtemp(join(tmpdir(), "anet-core-"));
  roots.push(root);
  const home = join(root, "h");
  const apps = join(root, "Applications");
  const state = join(root, "state");
  await mkdir(home, { recursive: true });
  await mkdir(apps, { recursive: true });
  await mkdir(join(home, ".anet-local", "run"), { recursive: true });
  const dataDir = join(home, "Library", "Application Support", "ANetLocal");
  await mkdir(dataDir, { recursive: true });
  await writeFile(join(dataDir, "anetlocal.sqlite"), "cards, keys and memory");
  if (!options.noSecrets) {
    await writeFile(join(dataDir, "secrets.json"), '{"card.CARD01":"k1"}', { mode: 0o600 });
  }
  const mac: Mac = {
    root,
    home,
    apps,
    state,
    socket: join(home, ".anet-local", "run", "api.sock"),
    plist: join(home, "Library", "LaunchAgents", "chat.anet.one.core.plist"),
    standaloneApp: join(apps, "ANet Local.app"),
    backup: join(
      home,
      "Library",
      "Application Support",
      "ANet One",
      "component-backups",
      "ANet Local.app",
    ),
    dataDir,
    hostApp: "",
    bundle: "",
    carriedExe: "",
    calls: [],
    launchd: { loaded: false, program: null, pid: null, lastExit: null },
    running: new Set(),
    serving: new Map(),
    pids: new Map(),
    clockOffset: 0,
    maxServing: 0,
    hangs: 0,
    options,
    host: undefined as unknown as ANetComponentsHost,
  };
  await placeHost(
    mac,
    options.hostDir ?? apps,
    options.carried === undefined ? "0.3.0" : options.carried,
  );
  if (options.standalone) {
    await writeCoreApp(mac.standaloneApp, options.standalone);
    if (options.standaloneRunning) {
      await launchCore(mac, join(mac.standaloneApp, "Contents", "MacOS", "ANetLocal"), "open");
    }
  }
  mac.host = hostFor(mac);
  return mac;
}

/** ANet One 应用程序包：<dir>/ANet One.app，随包组件在 Contents/Resources/anet-components。 */
async function placeHost(mac: Mac, dir: string, carried: string | null): Promise<void> {
  mac.hostApp = join(dir, "ANet One.app");
  mac.bundle = join(mac.hostApp, "Contents", "Resources", "anet-components");
  mac.carriedExe = join(mac.bundle, "ANet Local.app", "Contents", "MacOS", "ANetLocal");
  await mkdir(mac.bundle, { recursive: true });
  await writeFile(
    join(mac.hostApp, "Contents", "Info.plist"),
    infoPlist({ id: "chat.anet.one", version: "4.5.0", executable: "ANet One" }),
  );
  await setCarried(mac, carried);
}

async function setCarried(mac: Mac, carried: string | null): Promise<void> {
  const components: object[] = [];
  if (carried) {
    await writeCoreApp(join(mac.bundle, "ANet Local.app"), carried);
    components.push({
      id: "anet-local",
      kind: "app",
      version: carried,
      platform: "darwin",
      arch: process.arch,
      path: "ANet Local.app",
      sha256: await treeDigest(join(mac.bundle, "ANet Local.app")),
    });
  }
  await writeFile(
    join(mac.bundle, "manifest.json"),
    JSON.stringify({ schema: 1, platform: "darwin", arch: process.arch, components }),
  );
}

function hostFor(mac: Mac): ANetComponentsHost {
  const real = createDefaultANetComponentsSystem("linux");
  const system: ANetComponentsSystem = {
    ...real,
    run: async (file, args, runOptions) => {
      mac.calls.push([file, ...args].join(" "));
      if (file === "/bin/launchctl") return launchctl(mac, args);
      if (file === "/usr/bin/open") {
        if (args[0] === "-g" && args[1] === "-j" && args[2]) {
          const executable = join(args[2], "Contents", "MacOS", "ANetLocal");
          if (!mac.running.has(executable)) await launchCore(mac, executable, "open");
        }
        return ok();
      }
      if (file === "/usr/bin/osascript") {
        if (mac.options.appleEventQuits === false) return fail(1, "execution error: -1712");
        const executable = join(mac.standaloneApp, "Contents", "MacOS", "ANetLocal");
        await stopCore(mac, executable);
        return ok();
      }
      if (file.endsWith("/Contents/MacOS/ANetLocal") && args[0] === "--version") {
        if (mac.options.versionFails) return fail(1, "dyld: Library not loaded");
        const version = await versionOfApp(dirname(dirname(dirname(file))));
        return ok(`ANet Local ${version} (build 1)\n`);
      }
      if (file === "/usr/bin/plutil") return fail(1, "not expected");
      if (file === "/bin/ps" && args[0] === "-p") {
        return mac.pids.has(Number(args[1])) ? ok(`${args[1]}\n`) : fail(1, "");
      }
      return runOptions ? real.run(file, args, runOptions) : fail(127, "not found");
    },
    listExecutables: async () => new Set(mac.running),
    sleep: (ms) => new Promise((done) => setTimeout(done, Math.min(ms, 5))),
    now: () => Date.now() + mac.clockOffset,
    userId: () => UID,
  };
  return createANetComponentsHost({
    bundleDir: mac.bundle,
    platform: "darwin",
    arch: process.arch,
    homeDir: mac.home,
    applicationsDir: mac.apps,
    stateDir: mac.state,
    inheritedEnv: {},
    system,
    core: {
      ...DEFAULT_LOCAL_CORE_PORT,
      // 网关：有核心在运行时占用端口（本测试不访问真实的 127.0.0.1:47300）。
      gatewayAnswering: async () => mac.serving.size > 0 || mac.options.gatewayStuck === true,
    },
    logger: SILENT,
    timing: { quitWaitMs: 400, appStartWaitMs: 400, pollMs: 5 },
  });
}

/** 外部命令，不含核心的 --version，以 <bundle> 等代替临时路径。 */
function commands(mac: Mac): string[] {
  return mac.calls
    .filter((line) => !line.startsWith("/bin/launchctl print") && !line.startsWith("/bin/ps "))
    .map((line) =>
      line
        .replaceAll(mac.carriedExe, "<core>")
        .replaceAll(mac.standaloneApp, "<standalone>")
        .replaceAll(mac.plist, "<plist>"),
    );
}

async function exists(path: string): Promise<boolean> {
  return readdir(dirname(path)).then(
    (names) => names.includes(path.slice(dirname(path).length + 1)),
    () => false,
  );
}

function stepsOf(steps: readonly { step: string; outcome: string; code: string | null }[]) {
  return steps.map((step) => [step.step, step.outcome, step.code]);
}

describe("the LaunchAgent", () => {
  it("is rendered exactly, with the program escaped", () => {
    expect(
      renderCoreAgentPlist({
        program:
          "/Applications/ANet One.app/Contents/Resources/anet-components/ANet Local.app/Contents/MacOS/ANetLocal",
        runAtLoad: true,
        associatedBundleId: "chat.anet.one",
        stderrPath: "/Users/owner/Library/Logs/ANet One/local-core.log",
      }),
    ).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
        '<plist version="1.0">',
        "<dict>",
        "\t<key>Label</key>",
        "\t<string>chat.anet.one.core</string>",
        "\t<key>ProgramArguments</key>",
        "\t<array>",
        "\t\t<string>/Applications/ANet One.app/Contents/Resources/anet-components/ANet Local.app/Contents/MacOS/ANetLocal</string>",
        "\t\t<string>--background</string>",
        "\t</array>",
        "\t<key>RunAtLoad</key>",
        "\t<true/>",
        "\t<key>KeepAlive</key>",
        "\t<dict>",
        "\t\t<key>SuccessfulExit</key>",
        "\t\t<false/>",
        "\t</dict>",
        "\t<key>ThrottleInterval</key>",
        "\t<integer>10</integer>",
        "\t<key>ProcessType</key>",
        "\t<string>Interactive</string>",
        "\t<key>LimitLoadToSessionType</key>",
        "\t<string>Aqua</string>",
        "\t<key>StandardErrorPath</key>",
        "\t<string>/Users/owner/Library/Logs/ANet One/local-core.log</string>",
        "\t<key>AssociatedBundleIdentifiers</key>",
        "\t<array>",
        "\t\t<string>chat.anet.one</string>",
        "\t</array>",
        "</dict>",
        "</plist>",
        "",
      ].join("\n"),
    );
    const odd = renderCoreAgentPlist({
      program: "/Users/a&b/<x>/ANetLocal",
      runAtLoad: false,
      associatedBundleId: null,
      stderrPath: "/tmp/core.log",
    });
    expect(odd).toContain("<string>/Users/a&amp;b/&lt;x&gt;/ANetLocal</string>");
    expect(odd).toContain("\t<key>RunAtLoad</key>\n\t<false/>");
    expect(odd).not.toContain("AssociatedBundleIdentifiers");
    expect(agentProgramOf(odd)).toBe("/Users/a&b/<x>/ANetLocal");
    // Log files off: both standard output and standard error are discarded.
    const discarded = renderCoreAgentPlist({
      program: "/x/ANetLocal",
      runAtLoad: true,
      associatedBundleId: null,
      stderrPath: null,
    });
    expect(discarded).toContain(
      "\t<key>StandardOutPath</key>\n\t<string>/dev/null</string>\n\t<key>StandardErrorPath</key>\n\t<string>/dev/null</string>",
    );
    expect(discarded).not.toContain("local-core.log");
  });

  it("reads pid, program and last exit code from launchctl print", () => {
    expect(
      parseLaunchctlPrint(
        launchctlPrint({ loaded: true, program: "/x/ANetLocal", pid: 812, lastExit: 0 }),
      ),
    ).toEqual({ loaded: true, pid: 812, lastExitCode: 0, program: "/x/ANetLocal" });
    expect(parseLaunchctlPrint("garbage")).toEqual({
      loaded: true,
      pid: null,
      lastExitCode: null,
      program: null,
    });
  });
});

describe.skipIf(isWindows)("local core lifecycle (simulated launchd, temporary home)", () => {
  it("sets up the agent and starts the core on first launch, then does nothing", async () => {
    const mac = await makeMac();
    const activity = await mac.host.runAutomatic();
    expect(activity?.items).toEqual([
      { id: "anet-local", action: "setup", fromVersion: null, toVersion: "0.3.0", state: "done" },
    ]);
    expect(commands(mac)).toEqual([
      "<core> --version",
      `/bin/launchctl bootstrap gui/${UID} <plist>`,
    ]);
    const plist = await readFile(mac.plist, "utf8");
    // 「Log files」缺省关闭（docs/anet/control.rst）：核心的输出写往 /dev/null，不建日志目录。
    expect(plist).toBe(
      renderCoreAgentPlist({
        program: mac.carriedExe,
        runAtLoad: true,
        associatedBundleId: "chat.anet.one",
        stderrPath: null,
      }),
    );
    expect(await exists(join(mac.home, "Library", "Logs", "ANet One"))).toBe(false);
    expect(mac.launchd).toMatchObject({ loaded: true, program: mac.carriedExe });
    expect(mac.serving.size).toBe(1);
    const status = await mac.host.service.getStatus();
    expect(status.core).toEqual({
      state: "running",
      version: "0.3.0",
      carriedVersion: "0.3.0",
      location: join(mac.bundle, "ANet Local.app"),
      mode: "background",
      keepRunning: true,
      failure: null,
      permissions: [],
      standalone: null,
      lastRun: expect.objectContaining({ action: "setup", outcome: "done" }),
      backup: null,
      restored: false,
    });
    // 不是可安装的组件：组件列表只有 anet 与 ANet Inbox。
    expect(status.components.map((item) => item.id)).toEqual(["anet", "anet-inbox"]);
    expect(await readdir(mac.apps)).toEqual(["ANet One.app"]);
    // 第二次启动：一切就绪，不运行任何命令，也不留下活动。
    mac.calls.length = 0;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(commands(mac)).toEqual([]);
    expect((await mac.host.service.getActivity()).activity).toBeNull();
  });

  it("rewrites the agent's output paths when Log files changes, without reloading", async () => {
    const mac = await makeMac();
    await mac.host.runAutomatic();
    mac.calls.length = 0;
    const logDir = join(mac.home, "Library", "Logs", "ANet One");
    try {
      setRecordState({ logFiles: true });
      await mac.host.applyLogOutput();
      const on = await readFile(mac.plist, "utf8");
      expect(on).toContain(
        `\t<key>StandardErrorPath</key>\n\t<string>${join(logDir, "local-core.log")}</string>`,
      );
      expect(on).not.toContain("StandardOutPath");
      // launchd 不建日志目录：ANet One 写入 LaunchAgent 时建好。
      expect(await exists(logDir)).toBe(true);

      setRecordState(ALL_RECORDS_OFF);
      await mac.host.applyLogOutput();
      const off = await readFile(mac.plist, "utf8");
      expect(off).toContain("\t<key>StandardErrorPath</key>\n\t<string>/dev/null</string>");
      expect(off).toContain("<key>RunAtLoad</key>\n\t<true/>");
      // 只改写文件：不重新载入、不重启核心。
      expect(commands(mac)).toEqual([]);
    } finally {
      setRecordState(ALL_RECORDS_OFF);
    }
  });

  it("loads the agent without run-at-load when the owner turned keep-running off", async () => {
    const mac = await makeMac();
    await mac.host.runAutomatic();
    mac.calls.length = 0;
    expect(await mac.host.service.setCoreKeepRunning({ enabled: false })).toEqual({
      keepRunning: false,
    });
    // 只改写 LaunchAgent（下次登录生效），不重新载入、不停止核心。
    expect(commands(mac)).toEqual([]);
    expect(await readFile(mac.plist, "utf8")).toContain("<key>RunAtLoad</key>\n\t<false/>");
    expect(
      JSON.parse(await readFile(join(mac.state, "anet-components.json"), "utf8")),
    ).toMatchObject({ coreKeepRunning: false });
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "running",
      keepRunning: false,
    });
    // ANet One 退出：请后台核心经本机接口退出。
    const options = { stateDir: mac.state, homeDir: mac.home, platform: "darwin" as const };
    expect(await quitLocalCoreOnAppQuit(options)).toBe("quit");
    await new Promise((done) => setTimeout(done, 30));
    expect(mac.serving.size).toBe(0);
    expect(await exists(mac.socket)).toBe(false);
    expect(mac.launchd).toMatchObject({ loaded: true, pid: null, lastExit: 0 });
    expect(await quitLocalCoreOnAppQuit(options)).toBe("not-running");
    // 下一次打开 ANet One：安静地启动核心，不提示。
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(commands(mac)).toEqual(["<core> --version", `/bin/launchctl kickstart ${TARGET}`]);
    expect((await mac.host.service.getStatus()).core.state).toBe("running");
    // 开启时退出 ANet One 不动核心。
    await mac.host.service.setCoreKeepRunning({ enabled: true });
    expect(await quitLocalCoreOnAppQuit(options)).toBe("kept");
    expect(mac.serving.size).toBe(1);
  });

  it("follows a moved application: the old core quits through its interface, the agent is reloaded", async () => {
    const mac = await makeMac();
    await mac.host.runAutomatic();
    const oldExe = mac.carriedExe;
    const moved = join(mac.root, "Elsewhere");
    await mkdir(moved);
    await rename(mac.hostApp, join(moved, "ANet One.app"));
    mac.hostApp = join(moved, "ANet One.app");
    mac.bundle = join(mac.hostApp, "Contents", "Resources", "anet-components");
    mac.carriedExe = join(mac.bundle, "ANet Local.app", "Contents", "MacOS", "ANetLocal");
    mac.calls.length = 0;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(commands(mac)).toEqual([
      "<core> --version",
      `/bin/launchctl bootout ${TARGET}`,
      `/bin/launchctl bootstrap gui/${UID} <plist>`,
    ]);
    expect(cores[0]!.quitRequested).toBe(true);
    expect(agentProgramOf(await readFile(mac.plist, "utf8"))).toBe(mac.carriedExe);
    expect(mac.launchd.program).toBe(mac.carriedExe);
    expect([...mac.serving.keys()]).toEqual([mac.carriedExe]);
    expect(mac.running.has(oldExe)).toBe(false);
    expect(mac.maxServing).toBe(1);
  });

  it("replaces an older running core when ANet One carries a newer one, never running two", async () => {
    const mac = await makeMac();
    await mac.host.runAutomatic();
    await setCarried(mac, "0.3.1");
    mac.calls.length = 0;
    mac.host = hostFor(mac);
    const activity = await mac.host.runAutomatic();
    expect(activity?.items).toEqual([
      { id: "anet-local", action: "setup", fromVersion: null, toVersion: "0.3.1", state: "done" },
    ]);
    // 先经本机接口请 0.3.0 退出、等它的套接字消失，再由 launchd 启动 0.3.1。
    expect(commands(mac)).toEqual(["<core> --version", `/bin/launchctl kickstart ${TARGET}`]);
    expect(cores[0]!.quitRequested).toBe(true);
    expect(mac.maxServing).toBe(1);
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "running",
      version: "0.3.1",
    });
  });

  it("lets the owner stop, start and restart the core, one operation at a time", async () => {
    const mac = await makeMac();
    await mac.host.runAutomatic();
    mac.calls.length = 0;
    const stopped = await mac.host.service.controlCore({ action: "stop" });
    expect(stopped).toMatchObject({ action: "stop", outcome: "done", core: { state: "stopped" } });
    expect(stepsOf(stopped.steps)).toEqual([["stop-core", "done", "interface"]]);
    expect(commands(mac)).toEqual([]);
    const started = await mac.host.service.controlCore({ action: "start" });
    expect(started).toMatchObject({ outcome: "done", core: { state: "running" } });
    expect(commands(mac)).toEqual(["<core> --version", `/bin/launchctl kickstart ${TARGET}`]);
    const restarted = await mac.host.service.controlCore({ action: "restart" });
    expect(restarted.outcome).toBe("done");
    expect(stepsOf(restarted.steps).map((step) => step[0])).toEqual([
      "stop-core",
      "verify-core",
      "write-agent",
      "load-agent",
      "start-core",
    ]);
    const both = await Promise.all([
      mac.host.service.controlCore({ action: "restart" }),
      mac.host.service.controlCore({ action: "stop" }),
    ]);
    expect(both.map((result) => result.outcome).sort()).toEqual(["busy", "done"]);
    expect(mac.maxServing).toBe(1);
    await expect(mac.host.service.controlCore({ action: "kill" as "stop" })).rejects.toThrow(
      /invalid-request/,
    );
  });

  it("reports a core that exits at once as failed, with the exit status", async () => {
    const mac = await makeMac({ coreCrashes: true });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]).toMatchObject({ id: "anet-local", state: "failed" });
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "failed",
      failure: { code: "no-answer", detail: "exit 1" },
    });
    // 新的 Host（下次启动）：原因来自 launchd 的退出状态。
    mac.host = hostFor(mac);
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "failed",
      failure: { code: "exited", detail: "exit 1" },
    });
    mac.launchd.pid = 999;
    expect((await mac.host.service.getStatus()).core.state).toBe("starting");
  });

  it("restarts a core whose process runs but does not answer", async () => {
    const mac = await makeMac({ coreHangs: "once" });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]).toMatchObject({ id: "anet-local", state: "done" });
    expect(commands(mac)).toContain(`/bin/launchctl kickstart -k ${TARGET}`);
    expect(mac.hangs).toBe(1);
    expect((await mac.host.service.getStatus()).core).toMatchObject({ state: "running" });
  });

  it("reports a silent core with its process and the holder of the lock", async () => {
    const mac = await makeMac({ coreHangs: "always" });
    await writeFile(
      join(mac.home, ".anet-local", "run", "anet-local.lock"),
      JSON.stringify({ pid: 555, version: "0.3.0", mode: "background", executable: "/old/ANetLocal" }) + "\n",
    );
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]).toMatchObject({ id: "anet-local", state: "failed" });
    const core = (await mac.host.service.getStatus()).core;
    // 不再一直显示「正在启动」：最近的设置失败时给出原因。
    expect(core.state).toBe("failed");
    expect(core.failure?.code).toBe("other-instance");
    expect(core.failure?.detail).toMatch(/^pid 4002; restarted; lock: pid 555, 0\.3\.0, \/old\/ANetLocal$/);
  });

  it("reports a missing permission and opens its System Settings pane", async () => {
    const mac = await makeMac({
      permissions: {
        localNetwork: { state: "denied", detail: "", needed: true },
        speechRecognition: { state: "denied", needed: false },
      },
    });
    await mac.host.runAutomatic();
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "needs-permission",
      permissions: [{ id: "local-network", state: "denied", detail: null, settings: true }],
    });
    mac.calls.length = 0;
    expect(
      await mac.host.service.openCorePermissionSettings({ permission: "local-network" }),
    ).toEqual({ opened: true });
    expect(mac.calls).toEqual([
      "/usr/bin/open x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork",
    ]);
    await expect(
      mac.host.service.openCorePermissionSettings({ permission: "https://example.org" }),
    ).rejects.toThrow(/invalid-request/);
  });

  it("reports a build without the core and does nothing", async () => {
    const mac = await makeMac({ carried: null });
    expect(await mac.host.runAutomatic()).toBeNull();
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "not-included",
      carriedVersion: null,
    });
    expect(await mac.host.service.controlCore({ action: "start" })).toMatchObject({
      outcome: "unavailable",
    });
    expect(mac.calls).toEqual([]);
    expect(await exists(mac.plist)).toBe(false);
  });

  it("does not repoint the agent at an older core of a second ANet One copy", async () => {
    const mac = await makeMac({ carried: "0.3.2" });
    await mac.host.runAutomatic();
    const newer = mac.carriedExe;
    const second = join(mac.root, "Downloads");
    await mkdir(second);
    await placeHost(mac, second, "0.3.0");
    mac.calls.length = 0;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(agentProgramOf(await readFile(mac.plist, "utf8"))).toBe(newer);
    expect(mac.launchd.program).toBe(newer);
    expect(commands(mac)).toEqual(["<core> --version"]);
  });
});

describe.skipIf(isWindows)("migration from the standalone application", () => {
  it("clears the login item, quits it, moves it aside and starts the embedded core", async () => {
    const mac = await makeMac({ standalone: "0.2.1", standaloneRunning: true });
    const standalone = cores[0]!;
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]).toMatchObject({ id: "anet-local", action: "setup", state: "done" });
    expect(standalone.loginItem).toBe(false);
    expect(standalone.quitRequested).toBe(true);
    expect(standalone.requests.map((req) => `${req.method} ${req.url}`)).toContain(
      "POST /api/app/login-item",
    );
    expect(await readdir(mac.apps)).toEqual(["ANet One.app"]);
    expect(await versionOfApp(mac.backup)).toBe("0.2.1");
    // 数据目录不动。
    expect(await readFile(join(mac.dataDir, "anetlocal.sqlite"), "utf8")).toBe(
      "cards, keys and memory",
    );
    expect(commands(mac)).toEqual([
      "<core> --version",
      `/bin/launchctl bootstrap gui/${UID} <plist>`,
    ]);
    expect([...mac.serving.keys()]).toEqual([mac.carriedExe]);
    expect(mac.maxServing).toBe(1);
    const status = await mac.host.service.getStatus();
    expect(status.core).toMatchObject({ state: "running", version: "0.3.0", standalone: null });
    expect(status.core.lastRun?.action).toBe("setup");
    // 迁移的每一步（协调人给出的顺序）：读取、复制 secrets.json、关闭登录项、退出、移入备份、
    // 写入并载入 LaunchAgent、确认身份、钥匙串、对照。
    expect(stepsOf(status.core.lastRun?.steps ?? [])).toEqual([
      ["verify-core", "done", null],
      ["find-standalone", "done", null],
      ["read-standalone", "done", null],
      ["backup-secrets", "done", "copied"],
      ["login-item", "done", "disabled"],
      ["quit-app", "done", "interface"],
      ["backup", "done", "data-kept"],
      ["write-agent", "done", "created"],
      ["load-agent", "done", "bootstrapped"],
      ["start-core", "skipped", "running"],
      ["verify-running", "done", "team"],
      ["keychain", "done", "moved"],
      ["compare", "done", "matched"],
    ]);
    expect(status.core.lastRun?.steps.find((step) => step.step === "backup")?.detail).toBe(
      mac.backup,
    );
    // 独立应用的退出：经它自己的接口；从不发送信号。
    const seen = standalone.requests.map((req) => `${req.method} ${req.url}`);
    // 只有两次修改：关闭登录项，然后退出；对照用的读取在修改之前。
    expect(seen.filter((line) => line.startsWith("POST"))).toEqual([
      "POST /api/app/login-item",
      "POST /api/app/quit",
    ]);
    const firstPost = seen.indexOf("POST /api/app/login-item");
    for (const read of ["GET /api/cards", "GET /api/services", "GET /api/node"]) {
      expect(seen.indexOf(read)).toBeGreaterThanOrEqual(0);
      expect(seen.indexOf(read)).toBeLessThan(firstPost);
    }
    // secrets.json 的副本（权限 600）与迁移记录；备份保留 30 天。
    const copy = join(dirname(mac.backup), "secrets.json");
    expect(await readFile(copy, "utf8")).toBe('{"card.CARD01":"k1"}');
    expect((await stat(copy)).mode & 0o777).toBe(0o600);
    expect(status.core.backup).toMatchObject({ version: "0.2.1", secrets: true });
    expect(status.core.backup!.keepUntil! - status.core.backup!.movedAt!).toBe(
      30 * 24 * 60 * 60 * 1000,
    );
    // 幂等：再次启动不再迁移，备份保留。
    mac.calls.length = 0;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(commands(mac)).toEqual([]);
    expect(await versionOfApp(mac.backup)).toBe("0.2.1");
  });

  it("opens a standalone application that is not running to clear its login item", async () => {
    const mac = await makeMac({ standalone: "0.3.0", standaloneRunning: false });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("done");
    expect(commands(mac)).toEqual([
      "<core> --version",
      "/usr/bin/open -g -j <standalone>",
      `/bin/launchctl bootstrap gui/${UID} <plist>`,
    ]);
    const standalone = cores[0]!;
    expect(standalone.requests.map((req) => `${req.method} ${req.url}`)).toEqual(
      expect.arrayContaining([
        "GET /api/app/login-item",
        "POST /api/app/login-item",
        "POST /api/app/quit",
      ]),
    );
    expect(standalone.loginItem).toBe(false);
    expect(await versionOfApp(mac.backup)).toBe("0.3.0");
    expect(mac.maxServing).toBe(1);
  });

  it("falls back to the Apple event quit when the interface refuses", async () => {
    const mac = await makeMac({
      standalone: "0.2.1",
      standaloneRunning: true,
      standaloneRefusesQuit: true,
    });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("done");
    expect(commands(mac)).toContain(
      `/usr/bin/osascript -e tell application id "${STANDALONE_ID}" to quit`,
    );
    expect(await exists(mac.standaloneApp)).toBe(false);
  });

  it("moves nothing when the embedded core cannot run", async () => {
    const mac = await makeMac({ standalone: "0.2.1", standaloneRunning: true, versionFails: true });
    const standalone = cores[0]!;
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    expect(commands(mac)).toEqual(["<core> --version"]);
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.2.1");
    expect(await exists(mac.plist)).toBe(false);
    expect(standalone.quitRequested).toBe(false);
    expect(standalone.loginItem).toBe(true);
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "running",
      standalone: mac.standaloneApp,
    });
  });

  it("refuses a carried core older than 0.3.0 without running it", async () => {
    const mac = await makeMac({ carried: "0.2.1", standalone: "0.2.1" });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    expect(mac.calls).toEqual([]);
    expect((await mac.host.service.getStatus()).core).toMatchObject({
      state: "failed",
      failure: { code: "core-too-old", detail: "0.2.1" },
    });
    expect(await exists(mac.standaloneApp)).toBe(true);
  });

  it("keeps a newer standalone application and does not start the older embedded core", async () => {
    const mac = await makeMac({ standalone: "0.4.0", standaloneRunning: true });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    expect(commands(mac)).toEqual(["<core> --version"]);
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.4.0");
    expect(await exists(mac.plist)).toBe(false);
    expect((await mac.host.service.getStatus()).core.failure).toEqual({
      code: "newer-standalone",
      detail: "0.4.0",
    });
  });

  it("leaves the standalone application in place when it does not quit", async () => {
    const mac = await makeMac({
      standalone: "0.2.1",
      standaloneRunning: true,
      standaloneRefusesQuit: true,
      appleEventQuits: false,
    });
    const standalone = cores[0]!;
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.2.1");
    expect(await exists(mac.backup)).toBe(false);
    expect(await exists(mac.plist)).toBe(false);
    // 登录项恢复原状。
    expect(standalone.loginItem).toBe(true);
    expect((await mac.host.service.getStatus()).core.failure).toMatchObject({
      code: "still-running",
    });
  });

  it("puts the standalone application back when the embedded core does not start", async () => {
    const mac = await makeMac({
      standalone: "0.2.1",
      standaloneRunning: true,
      coreCrashes: true,
    });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.2.1");
    expect(await exists(mac.backup)).toBe(false);
    expect(mac.launchd.loaded).toBe(false);
    // 迁移前在运行：放回后重新打开，并恢复登录项。
    expect(commands(mac)).toEqual([
      "<core> --version",
      `/bin/launchctl bootstrap gui/${UID} <plist>`,
      `/bin/launchctl kickstart ${TARGET}`,
      `/bin/launchctl bootout ${TARGET}`,
      "/usr/bin/open -g -j <standalone>",
    ]);
    const reopened = cores.at(-1)!;
    expect(reopened.loginItem).toBe(true);
    expect(mac.maxServing).toBe(1);
  });
  it("keeps the backup without a time limit when cards, services or node differ", async () => {
    const mac = await makeMac({
      standalone: "0.2.1",
      standaloneRunning: true,
      coreDevices: ["CARD01"],
    });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    const status = await mac.host.service.getStatus();
    // 核心已在运行（迁移本身完成）；对照的结果作为原因给出，备份一直保留。
    expect(status.core).toMatchObject({
      state: "running",
      failure: { code: "mismatch", detail: "devices" },
      backup: { version: "0.2.1", keepUntil: null },
    });
    mac.clockOffset = 31 * 24 * 60 * 60 * 1000;
    mac.host = hostFor(mac);
    await mac.host.runAutomatic();
    expect(await versionOfApp(mac.backup)).toBe("0.2.1");
  });

  it("removes a matched migration's backup after 30 days, not before", async () => {
    const mac = await makeMac({ standalone: "0.2.1", standaloneRunning: true });
    await mac.host.runAutomatic();
    mac.clockOffset = 29 * 24 * 60 * 60 * 1000;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(await exists(mac.backup)).toBe(true);
    mac.clockOffset = 31 * 24 * 60 * 60 * 1000;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(await exists(mac.backup)).toBe(false);
    expect(await readdir(dirname(mac.backup))).toEqual([]);
    expect((await mac.host.service.getStatus()).core.backup).toBeNull();
  });

  it("puts everything back when the started core is not the signed embedded core", async () => {
    const mac = await makeMac({
      standalone: "0.2.1",
      standaloneRunning: true,
      coreSignature: "adhoc",
    });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    const status = await mac.host.service.getStatus();
    expect(status.core.failure).toEqual({ code: "not-signed", detail: "adhoc" });
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.2.1");
    expect(mac.launchd.loaded).toBe(false);
  });

  it("waits for the gateway port, then falls back to the Apple event, then stops", async () => {
    const mac = await makeMac({ standalone: "0.2.1", standaloneRunning: true, gatewayStuck: true });
    const activity = await mac.host.runAutomatic();
    expect(activity?.items[0]?.state).toBe("failed");
    expect(commands(mac)).toContain(
      `/usr/bin/osascript -e tell application id "${STANDALONE_ID}" to quit`,
    );
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.2.1");
    expect(await exists(mac.plist)).toBe(false);
  });

  it("restores the previous version on request, and uses the local core again on Start", async () => {
    const mac = await makeMac({ standalone: "0.2.1", standaloneRunning: true });
    await mac.host.runAutomatic();
    // 核心把密钥迁入钥匙串后删除 secrets.json；恢复时放回副本。
    await writeFile(join(mac.dataDir, "secrets.json"), '{"later":"x"}', { mode: 0o600 });
    mac.calls.length = 0;
    const restored = await mac.host.service.restoreStandalone();
    expect(restored.outcome).toBe("done");
    expect(stepsOf(restored.steps)).toEqual([
      ["stop-core", "done", "interface"],
      ["unload-agent", "done", null],
      ["remove-agent", "done", null],
      ["restore-secrets", "done", null],
      ["restore", "done", "0.2.1"],
      ["open-app", "done", null],
      ["login-item", "done", "enabled"],
    ]);
    expect(commands(mac)).toEqual([
      `/bin/launchctl bootout ${TARGET}`,
      "/usr/bin/open -g -j <standalone>",
    ]);
    expect(await versionOfApp(mac.standaloneApp)).toBe("0.2.1");
    expect(await exists(mac.plist)).toBe(false);
    expect(await readFile(join(mac.dataDir, "secrets.json"), "utf8")).toBe('{"card.CARD01":"k1"}');
    const kept = (await readdir(mac.dataDir)).filter((name) =>
      name.startsWith("secrets.json.before-restore-"),
    );
    expect(kept).toHaveLength(1);
    expect(restored.core).toMatchObject({
      restored: true,
      backup: null,
      standalone: mac.standaloneApp,
    });
    expect(
      JSON.parse(await readFile(join(mac.state, "anet-components.json"), "utf8")),
    ).toMatchObject({
      coreRestored: true,
    });
    // 之后启动 ANet One 不再迁移，也不启动核心。
    mac.calls.length = 0;
    mac.host = hostFor(mac);
    expect(await mac.host.runAutomatic()).toBeNull();
    expect(commands(mac)).toEqual([]);
    // 本人选择再次使用本机核心：重新迁移。
    const again = await mac.host.service.controlCore({ action: "start" });
    expect(again.outcome).toBe("done");
    expect(again.core).toMatchObject({ state: "running", mode: "background", restored: false });
    expect(await exists(mac.standaloneApp)).toBe(false);
    expect(mac.maxServing).toBe(1);
  });

  it("refuses to restore without a backup", async () => {
    const mac = await makeMac();
    await mac.host.runAutomatic();
    const result = await mac.host.service.restoreStandalone();
    expect(result).toMatchObject({
      outcome: "failed",
      core: { state: "running", restored: false },
    });
    expect(stepsOf(result.steps)).toEqual([["restore", "failed", "no-backup"]]);
  });
});
