import { rm } from "node:fs/promises";
import { isRecordEnabled } from "@anet-one/shared";
import { dirname } from "node:path";
import { type LocalCoreProbe, type LocalCoreSnapshot } from "../anet-local/node.js";
import type { ANetCoreAction, ANetCoreBackup, ANetCoreRun, ANetCoreStatus } from "./contract.js";
import {
  agentProgramOf,
  bootoutCoreAgent,
  bootstrapCoreAgent,
  kickstartCoreAgent,
  readCoreAgentPlist,
  removeCoreAgentPlist,
  readCoreAgentState,
  renderCoreAgentPlist,
  writeCoreAgentPlist,
  type CoreAgentState,
  readInstanceLock,
} from "./coreAgent.js";
import { StepLog, errorCode, errorDetail, exists, isRunning, lastLine } from "./installSteps.js";
import { LOCAL_CORE_MIN_VERSION } from "./layout.js";
import {
  backupLocation,
  copySecretsToBackup,
  moveToBackup,
  openAppHidden,
  probeApp,
  quitAppByAppleEvent,
  readBundleInfo,
  migrationRecordLocation,
  readMigrationRecord,
  removeMigrationBackup,
  restoreFromBackup,
  restoreSecretsFromBackup,
  secretsBackupLocation,
  writeMigrationRecord,
} from "./standaloneApp.js";
import { versionFromOutput } from "./version.js";
import {
  type CarriedCore,
  type CoreContext,
  type CoreFailure,
  corePermissionsOf,
  type CoreRun,
  isTemporaryLocation,
  MIGRATION_BACKUP_KEEP_MS,
  older,
  STANDALONE_QUIT_WAIT_MS,
  reportKeychain,
  samePath,
} from "./coreSupport.js";

/**
 * 本机核心的生命周期（specs/anet-components.md「Local core」与「Migration from the standalone
 * application」）。
 *
 * 核心是 ANet One 的内置部分：随包的 `ANet Local.app` 留在 ANet One 的应用程序包内，从那里由 launchd
 * 按本人的 LaunchAgent（chat.anet.one.core）在后台运行，不复制到 /Applications。本模块写入并载入
 * LaunchAgent、启动与停止核心、在 ANet One 带来更新的核心时换用新版本，并把 4.4.0 及更早装在
 * /Applications 的独立 ANet Local 移到备份目录。所有外部命令经 system.run（测试注入）；核心的退出
 * 经它自己的本机接口，从不发送信号。数据（卡片、设置、密钥、模型）不动：同一个 bundle identifier、
 * 同一个数据目录。
 */

/** 迁移的结果：是否已移走独立应用、是否失败（失败时什么都没有移走），以及放回的办法。 */
interface MigrationRun {
  readonly moved: boolean;
  readonly failed: boolean;
  readonly restore: () => Promise<void>;
  /** 第 1 步读到的设备、服务与节点；独立应用没有应答时为 null。 */
  readonly before: LocalCoreSnapshot | null;
  readonly fromVersion: string | null;
  readonly secrets: boolean;
  readonly loginItem: boolean | null;
}

const NOT_MOVED = {
  moved: false,
  failed: true,
  restore: async () => {},
  before: null,
  fromVersion: null,
  secrets: false,
  loginItem: null,
} as const satisfies MigrationRun;

/**
 * 本机核心的生命周期：每个 Host 一份，只在内存中记最近一次失败的原因（状态的其余部分每次从
 * launchd、进程表与核心的本机接口读取）。
 */
export function createCoreLifecycle(context: CoreContext) {
  const { layout, system } = context;
  const socket = layout.anetLocalApiSocket;
  let lastFailure: CoreFailure | null = null;
  let lastRun: ANetCoreRun | null = null;

  const probe = () => context.core.probe(socket);
  const agentState = () => readCoreAgentState(system, context.env);

  /** 等待核心的本机接口应答（启动之后）。 */
  async function waitAnswering(): Promise<LocalCoreProbe> {
    const deadline = system.now() + context.timing.appStartWaitMs;
    for (;;) {
      const current = await probe();
      if (current.answering || system.now() >= deadline) return current;
      await system.sleep(context.timing.pollMs);
    }
  }

  /** 等待核心退出：本机接口不再应答，且 launchd 不再报告进程。 */
  async function waitStopped(executable: string | null): Promise<boolean> {
    const deadline = system.now() + context.timing.quitWaitMs;
    for (;;) {
      const answering = (await probe()).answering;
      const pid = answering ? null : (await agentState()).pid;
      const running = !answering && executable ? await isRunning(context, executable) : false;
      if (!answering && pid === null && !running) return true;
      if (system.now() >= deadline) return false;
      await system.sleep(context.timing.pollMs);
    }
  }

  /** 运行随包核心的 `--version`：能运行且报告版本时才继续（不启动核心）。 */
  async function verifyCore(carried: CarriedCore, steps: StepLog): Promise<boolean> {
    if (older(carried.version, LOCAL_CORE_MIN_VERSION)) {
      steps.failed("verify-core", "core-too-old", carried.version);
      return false;
    }
    if (!carried.executable || !(await exists(carried.executable))) {
      steps.failed("verify-core", "source-missing", carried.appPath);
      return false;
    }
    if (carried.hostApp && isTemporaryLocation(carried.hostApp)) {
      steps.failed("verify-core", "temporary-location", carried.hostApp);
      return false;
    }
    const result = await system.run(carried.executable, ["--version"], {
      timeoutMs: context.timing.versionTimeoutMs,
      env: context.env,
    });
    const reported = result.code === 0 ? versionFromOutput(result.stdout) : null;
    if (!reported) {
      steps.failed(
        "verify-core",
        result.timedOut ? "timeout" : (result.error ?? "command-failed"),
        lastLine(result.stderr) ?? lastLine(result.stdout),
      );
      return false;
    }
    steps.done("verify-core", reported);
    return true;
  }

  /**
   * 期望的 LaunchAgent。标准错误输出在写入时读取「Log files」开关（docs/anet/control.rst
   * 「Records on this computer」）：关闭时标准输出与标准错误都是 /dev/null。
   */
  function desiredPlist(carried: CarriedCore, keepRunning: boolean): string {
    return renderCoreAgentPlist({
      program: carried.executable ?? "",
      runAtLoad: keepRunning,
      associatedBundleId: carried.hostBundleId,
      stderrPath: isRecordEnabled("logFiles") ? layout.coreLogFile : null,
    });
  }

  /**
   * 写入 LaunchAgent（内容不同才写）并确保 launchd 已载入。程序路径变了（ANet One 被移动或更新到别处）
   * 时先请核心经本机接口退出，再 bootout 与 bootstrap。另一份 ANet One 的 LaunchAgent 指向仍存在的、
   * 更新的核心时不改写（两份 ANet One 并存时不来回替换，也不降级）。
   */
  async function ensureAgent(
    carried: CarriedCore,
    keepRunning: boolean,
    steps: StepLog,
  ): Promise<{ ok: boolean; firstTime: boolean }> {
    const desired = desiredPlist(carried, keepRunning);
    const existing = await readCoreAgentPlist(layout);
    const program = carried.executable ?? "";
    let agent: CoreAgentState = await agentState();
    const loadedProgram = agent.loaded ? (agent.program ?? agentProgramOf(existing ?? "")) : null;
    if (existing !== desired) {
      const other = existing ? agentProgramOf(existing) : null;
      if (other && other !== program && (await exists(other))) {
        const otherApp = dirname(dirname(dirname(other)));
        const otherVersion = (await readBundleInfo(context, otherApp))?.version ?? null;
        if (otherVersion && older(carried.version, otherVersion)) {
          steps.skipped("write-agent", "newer-elsewhere", other);
          return { ok: true, firstTime: false };
        }
      }
      try {
        await writeCoreAgentPlist(layout, desired);
      } catch (error) {
        steps.failed("write-agent", errorCode(error), errorDetail(error));
        return { ok: false, firstTime: false };
      }
      steps.done("write-agent", layout.coreAgentPlist, existing === null ? "created" : "updated");
    } else {
      steps.skipped("write-agent", "current", layout.coreAgentPlist);
    }
    const firstTime = existing === null;
    if (agent.loaded && loadedProgram !== null && loadedProgram !== program) {
      // 载入的任务指向别处的核心：先请它退出，再换成新的 LaunchAgent。
      if ((await probe()).answering) await context.core.quit(socket);
      if (!(await waitStopped(loadedProgram))) {
        steps.failed("load-agent", "still-running", loadedProgram);
        return { ok: false, firstTime };
      }
      const out = await bootoutCoreAgent(system, context.env);
      if (out.code !== 0) {
        steps.failed("load-agent", "bootout-failed", lastLine(out.stderr) ?? `exit ${out.code}`);
        return { ok: false, firstTime };
      }
      agent = await agentState();
    }
    if (agent.loaded) {
      steps.skipped("load-agent", "loaded");
      return { ok: true, firstTime };
    }
    const loaded = await bootstrapCoreAgent(system, context.env, layout);
    if (loaded.code !== 0) {
      steps.failed(
        "load-agent",
        "bootstrap-failed",
        lastLine(loaded.stderr) ?? `exit ${loaded.code}`,
      );
      return { ok: false, firstTime };
    }
    steps.done("load-agent", layout.coreAgentPlist, "bootstrapped");
    return { ok: true, firstTime };
  }

  /** 核心没有应答时经 launchd 启动它，并等待本机接口应答。 */
  async function startCore(steps: StepLog): Promise<boolean> {
    if ((await probe()).answering) {
      steps.skipped("start-core", "running");
      return true;
    }
    const kick = await kickstartCoreAgent(system, context.env);
    if (kick.code !== 0) {
      steps.failed("start-core", "kickstart-failed", lastLine(kick.stderr) ?? `exit ${kick.code}`);
      return false;
    }
    let after = await waitAnswering();
    let restarted = false;
    if (!after.answering && (await agentState()).pid !== null) {
      // launchd 报告这个任务的进程在运行，本机接口却不应答（例如 ANet One 更新时留下的旧进程，或停在
      // 启动中的进程）：不带 -k 的 kickstart 对运行中的任务不起作用，于是重新启动这个任务一次。
      const again = await kickstartCoreAgent(system, context.env, { restart: true });
      if (again.code === 0) {
        restarted = true;
        after = await waitAnswering();
      }
    }
    if (!after.answering) {
      const agent = await agentState();
      const holder = await readInstanceLock(layout.anetLocalLockFile);
      const other = holder !== null && holder.pid !== agent.pid;
      const parts: string[] = [];
      if (agent.pid !== null) parts.push(`pid ${agent.pid}`);
      else if (agent.lastExitCode !== null && agent.lastExitCode !== 0) parts.push(`exit ${agent.lastExitCode}`);
      if (restarted) parts.push("restarted");
      if (other) {
        parts.push(
          `lock: pid ${holder.pid}${holder.version ? `, ${holder.version}` : ""}${holder.executable ? `, ${holder.executable}` : ""}`,
        );
      }
      steps.failed("start-core", other ? "other-instance" : "no-answer", parts.length ? parts.join("; ") : null);
      return false;
    }
    steps.done("start-core", after.version, restarted ? "restarted" : null);
    return true;
  }

  /**
   * 停止核心：经本机接口请它退出（launchd 不重启正常退出的核心），等待它退出。核心不应答也不退出时，
   * 由 launchd 卸下这个任务（bootout）。
   */
  async function stopCore(steps: StepLog, executable: string | null): Promise<boolean> {
    const answering = (await probe()).answering;
    const agent = await agentState();
    if (!answering && agent.pid === null) {
      steps.skipped("stop-core", "not-running");
      return true;
    }
    if (answering && (await context.core.quit(socket)) && (await waitStopped(executable))) {
      steps.done("stop-core", null, "interface");
      return true;
    }
    if (agent.loaded) {
      const out = await bootoutCoreAgent(system, context.env);
      if (out.code === 0 && (await waitStopped(executable))) {
        steps.done("stop-core", null, "launchd");
        return true;
      }
    }
    steps.failed("stop-core", "still-running", executable);
    return false;
  }

  /** 失败步骤的原因（记在内存中，状态显示「失败」与原因，直到下一次成功）。 */
  function remember(steps: StepLog): CoreFailure | null {
    const failed = steps.list.find((step) => step.outcome === "failed");
    lastFailure = failed ? { code: failed.code ?? "failed", detail: failed.detail } : null;
    return lastFailure;
  }

  function runOf(action: ANetCoreRun["action"], steps: StepLog, announce: boolean): CoreRun {
    const failure = remember(steps);
    const changed = steps.list.some(
      (step) => step.outcome === "done" && step.step !== "verify-core",
    );
    const outcome = failure ? "failed" : changed ? "done" : "unchanged";
    if (steps.list.length > 0) {
      lastRun = { action, outcome, steps: [...steps.list], finishedAt: system.now() };
    }
    return { outcome, steps: steps.list, failure, announce: announce && !failure };
  }

  /** 进程是否仍在（`ps -p <pid>`，只读进程表，从不发送信号）。 */
  async function processAlive(pid: number | null): Promise<boolean> {
    if (pid === null) return false;
    const result = await system.run("/bin/ps", ["-p", String(pid), "-o", "pid="], {
      timeoutMs: 5_000,
      env: context.env,
    });
    return result.code === 0 && result.stdout.trim() !== "";
  }

  /**
   * 等待独立应用退出（至多 10 秒）：它的进程（按 GET /api/core 的 app.pid，没有时按可执行文件）已不在，
   * 接口套接字与能力套接字已删除，卡片网关不再应答 /healthz。
   */
  async function waitStandaloneGone(executable: string | null, pid: number | null) {
    const deadline = system.now() + Math.min(context.timing.quitWaitMs, STANDALONE_QUIT_WAIT_MS);
    for (;;) {
      const gone =
        !(await processAlive(pid)) &&
        !(await isRunning(context, executable)) &&
        !(await exists(layout.anetLocalApiSocket)) &&
        !(await exists(layout.anetLocalCapabilitySocket)) &&
        !(await context.core.gatewayAnswering());
      if (gone) return true;
      if (system.now() >= deadline) return false;
      await system.sleep(context.timing.pollMs);
    }
  }

  /**
   * 从 /Applications 中的独立 ANet Local 迁移（specs「Migration from the standalone application」）。
   * 调用前已确认随包核心可以运行（verify-core）。步骤：
   * 1. read-standalone：以完整请求读取它的 GET /api/core、登录项与对照用的设备、服务、节点（没有运行时
   *    先在后台打开它；之前先停下已在运行的后台核心：较早的独立应用没有单实例保护）；
   * 2. backup-secrets：复制 secrets.json（权限 600）作为回退之用；
   * 3. login-item：登录项开启时经它自己的接口关闭；
   * 4. quit-app：经它自己的接口退出（Apple 事件为退路），等它的进程、两个套接字与网关端口都释放；
   * 5. backup：把应用程序包移入 component-backups。
   * 返回 null 表示没有可迁移的应用；否则返回结果与放回的办法（后续步骤失败时调用）。
   */
  async function migrateStandalone(
    carried: CarriedCore,
    steps: StepLog,
  ): Promise<MigrationRun | null> {
    const app = layout.standaloneApp;
    const standalone = await probeApp(context, app);
    if (!standalone.installed) {
      steps.skipped("find-standalone", "not-present", app);
      return null;
    }
    if (standalone.version && older(carried.version, standalone.version)) {
      // 独立应用比随包核心更新：不移走它，也不在它的数据上启动较旧的随包核心（不降级）。
      steps.failed("find-standalone", "newer-standalone", standalone.version);
      return NOT_MOVED;
    }
    steps.done("find-standalone", standalone.version);
    const wasRunning = await isRunning(context, standalone.executable);

    // 1. 读取。登录项与对照只能经它自己的本机接口读取。
    let current = await probe();
    if (!wasRunning && current.answering && current.mode === "background") {
      if (!(await stopCore(steps, carried.executable))) return NOT_MOVED;
      current = await probe();
    }
    let openedByUs = false;
    if (!wasRunning && !current.answering) {
      const opened = await openAppHidden(context, app);
      if (opened.ok) {
        current = await waitAnswering();
        openedByUs = current.answering;
        steps.done("open-app", app, "read-standalone");
      } else {
        steps.skipped("open-app", "command-failed", opened.detail);
      }
    }
    let before: LocalCoreSnapshot | null = null;
    let loginItemWas: boolean | null = null;
    const pid = current.answering ? current.identity.pid : null;
    if (current.answering) {
      before = await context.core.snapshot(socket);
      loginItemWas = await context.core.readLoginItem(socket).catch(() => null);
      steps.done(
        "read-standalone",
        `${current.version || "?"}: ${before.devices.length} devices, ${before.services.length} services`,
      );
    } else {
      steps.skipped("read-standalone", "no-interface");
    }

    const quitOpened = async () => {
      if (openedByUs && (await probe()).answering) await context.core.quit(socket);
    };

    // 2. secrets.json 的副本。
    let secrets = false;
    try {
      secrets = await copySecretsToBackup(context);
      if (secrets) steps.done("backup-secrets", secretsBackupLocation(context), "copied");
      else steps.skipped("backup-secrets", "not-present", layout.anetLocalSecrets);
    } catch (error) {
      steps.failed("backup-secrets", errorCode(error), errorDetail(error));
      await quitOpened();
      return NOT_MOVED;
    }

    // 3. 登录项。
    if (current.answering) {
      if (loginItemWas === true) {
        try {
          const after = await context.core.writeLoginItem(socket, false);
          if (after === false) steps.done("login-item", null, "disabled");
          else steps.skipped("login-item", "not-cleared");
        } catch (error) {
          steps.skipped("login-item", "not-cleared", errorDetail(error));
        }
      } else {
        steps.skipped("login-item", loginItemWas === false ? "not-registered" : "not-offered");
      }
    } else {
      steps.skipped("login-item", "no-interface");
    }

    const restoreLoginItem = async () => {
      if (loginItemWas === true && (await waitAnswering()).answering) {
        await context.core.writeLoginItem(socket, true).catch(() => null);
      }
    };
    const reopen = async () => {
      if (!wasRunning) return;
      await openAppHidden(context, app);
      await restoreLoginItem();
    };

    // 4. 退出。
    if (wasRunning || openedByUs) {
      let via: string | null = null;
      let stopped = false;
      if ((await probe()).answering && (await context.core.quit(socket))) {
        via = "interface";
        stopped = await waitStandaloneGone(standalone.executable, pid);
      }
      if (!stopped && standalone.bundleId) {
        if (await quitAppByAppleEvent(context, standalone.bundleId)) {
          via = "apple-event";
          stopped = await waitStandaloneGone(standalone.executable, pid);
        }
      }
      if (!stopped) {
        steps.failed("quit-app", "still-running", standalone.executable);
        if (loginItemWas === true && (await probe()).answering) {
          await context.core.writeLoginItem(socket, true).catch(() => null);
        }
        return NOT_MOVED;
      }
      steps.done("quit-app", null, via);
    } else {
      steps.skipped("quit-app", "not-running");
    }

    // 5. 移入备份。
    let backup: string;
    try {
      backup = await moveToBackup(context, app);
    } catch (error) {
      steps.failed("backup", errorCode(error), errorDetail(error));
      await reopen();
      return NOT_MOVED;
    }
    steps.done("backup", backup, "data-kept");
    return {
      moved: true,
      failed: false,
      before,
      fromVersion: standalone.version,
      secrets,
      loginItem: loginItemWas,
      restore: async () => {
        try {
          await bootoutCoreAgent(system, context.env);
          await restoreFromBackup(context, app);
          steps.done("restore", app);
        } catch (error) {
          steps.failed("restore", errorCode(error), errorDetail(error));
          return;
        }
        await reopen();
      },
    };
  }

  /**
   * 启动之后确认应答的是 ANet One 的后台核心：mode 为 background、app.path 为随包核心的位置、签名为
   * team（开发运行时也接受 adhoc）。较早的字段缺失时不判断该项。
   */
  async function verifyRunning(carried: CarriedCore, steps: StepLog): Promise<LocalCoreProbe> {
    const current = await probe();
    if (!current.answering) {
      steps.failed("verify-running", "no-answer");
      return current;
    }
    if (current.mode !== null && current.mode !== "background") {
      steps.failed("verify-running", "not-background", current.mode);
      return current;
    }
    if (current.identity.path && !(await samePath(current.identity.path, carried.appPath))) {
      steps.failed("verify-running", "other-core", current.identity.path);
      return current;
    }
    const signature = current.identity.signature;
    const development = carried.hostApp === null;
    if (signature !== null && signature !== "team" && !(development && signature === "adhoc")) {
      steps.failed("verify-running", "not-signed", signature);
      return current;
    }
    steps.done("verify-running", current.version || null, current.identity.signature);
    return current;
  }

  /** 迁移之后：与第 1 步读到的设备、服务与节点对照。 */
  async function compareWith(
    before: LocalCoreSnapshot | null,
    steps: StepLog,
  ): Promise<boolean | null> {
    if (!before) {
      steps.skipped("compare", "no-baseline");
      return null;
    }
    const after = await context.core.snapshot(socket);
    const differs: string[] = [];
    if (before.devices.join("\n") !== after.devices.join("\n")) differs.push("devices");
    if (before.services.join("\n") !== after.services.join("\n")) differs.push("services");
    if ((before.node?.aid ?? "") !== (after.node?.aid ?? "")) differs.push("node");
    if (differs.length > 0) {
      steps.failed("compare", "mismatch", differs.join(", "));
      return false;
    }
    steps.done(
      "compare",
      `${after.devices.length} devices, ${after.services.length} services`,
      "matched",
    );
    return true;
  }

  /**
   * 启动时是否需要设置：LaunchAgent 与期望的内容一致、核心在应答且不比随包的旧、/Applications 中没有
   * 独立应用时不需要。announce：首次设置、迁移或换用更新的核心（首次启动提示说明这些变化）。
   */
  async function plan(
    carried: CarriedCore,
    keepRunning: boolean,
  ): Promise<{ needed: boolean; announce: boolean; update: boolean; standalone: boolean }> {
    const [plist, current, standalone] = await Promise.all([
      readCoreAgentPlist(layout),
      probe(),
      exists(layout.standaloneApp),
    ]);
    const update =
      current.answering && current.mode === "background" && older(current.version, carried.version);
    const needed =
      plist !== desiredPlist(carried, keepRunning) || !current.answering || update || standalone;
    return {
      needed,
      announce: needed && (plist === null || update || standalone),
      update,
      standalone,
    };
  }

  /**
   * ANet One 启动时的设置（自动运行的一部分，与「自动安装」开关无关）：需要时校验随包核心，迁移独立
   * 应用，ANet One 带来更新的核心时请旧核心退出，写入并载入 LaunchAgent，核心没有运行时启动它。
   * 一切就绪时不做任何事（unchanged，没有步骤）。
   */
  async function setup(carried: CarriedCore, keepRunning: boolean): Promise<CoreRun> {
    const steps = new StepLog();
    const { needed, update, standalone } = await plan(carried, keepRunning);
    if (!needed) {
      lastFailure = null;
      return { outcome: "unchanged", steps: [], failure: null, announce: false };
    }
    if (!(await verifyCore(carried, steps))) return runOf("setup", steps, false);

    const migration = standalone ? await migrateStandalone(carried, steps) : null;
    if (migration?.failed) return runOf("setup", steps, false);

    if (update) {
      if (!(await stopCore(steps, carried.executable))) return runOf("setup", steps, false);
    }
    const agent = await ensureAgent(carried, keepRunning, steps);
    const started = agent.ok && (await startCore(steps));
    // 本次启动了核心或完成了迁移时，确认应答的正是随包的后台核心。
    const startedNow = steps.list.some(
      (step) => step.step === "start-core" && step.outcome === "done",
    );
    const running =
      started && (migration?.moved || startedNow) ? await verifyRunning(carried, steps) : null;
    const verified = !steps.list.some(
      (step) => step.step === "verify-running" && step.outcome === "failed",
    );
    if ((!started || !verified) && migration?.moved) {
      await migration.restore();
      return runOf("setup", steps, false);
    }
    if (migration?.moved && running?.answering) {
      reportKeychain(running, steps);
      const matched = await compareWith(migration.before, steps);
      await writeMigrationRecord(context, {
        movedAt: system.now(),
        fromVersion: migration.fromVersion,
        matched,
        secrets: migration.secrets,
        loginItem: migration.loginItem,
      }).catch(() => undefined);
    }
    return runOf("setup", steps, Boolean(migration?.moved) || update || agent.firstTime);
  }

  /**
   * 恢复迁移之前的独立版本（本人确认之后）：停止核心、卸下并删除 LaunchAgent（登录时不再启动核心）、
   * 放回 secrets.json 的副本与应用程序包、打开它并恢复它的登录项。
   */
  async function restore(carried: CarriedCore): Promise<CoreRun> {
    const steps = new StepLog();
    const record = await readMigrationRecord(context);
    if (!(await exists(backupLocation(context)))) {
      steps.failed("restore", "no-backup", backupLocation(context));
      return runOf("restore", steps, false);
    }
    if (await exists(layout.standaloneApp)) {
      steps.failed("restore", "standalone-present", layout.standaloneApp);
      return runOf("restore", steps, false);
    }
    if (!(await stopCore(steps, carried.executable))) return runOf("restore", steps, false);
    const agent = await agentState();
    if (agent.loaded) {
      const out = await bootoutCoreAgent(system, context.env);
      if (out.code !== 0) {
        steps.failed("unload-agent", "bootout-failed", lastLine(out.stderr) ?? `exit ${out.code}`);
        return runOf("restore", steps, false);
      }
      steps.done("unload-agent");
    } else {
      steps.skipped("unload-agent", "not-loaded");
    }
    await removeCoreAgentPlist(layout);
    steps.done("remove-agent", layout.coreAgentPlist);
    try {
      if (await restoreSecretsFromBackup(context)) {
        steps.done("restore-secrets", layout.anetLocalSecrets);
      } else {
        steps.skipped("restore-secrets", "not-present");
      }
      await restoreFromBackup(context, layout.standaloneApp);
      steps.done("restore", layout.standaloneApp, record?.fromVersion ?? null);
    } catch (error) {
      steps.failed("restore", errorCode(error), errorDetail(error));
      return runOf("restore", steps, false);
    }
    const opened = await openAppHidden(context, layout.standaloneApp);
    if (!opened.ok) {
      steps.skipped("open-app", "command-failed", opened.detail);
      return runOf("restore", steps, false);
    }
    const answering = (await waitAnswering()).answering;
    steps.done("open-app", layout.standaloneApp);
    if (record?.loginItem === true && answering) {
      const after = await context.core.writeLoginItem(socket, true).catch(() => null);
      if (after === true) steps.done("login-item", null, "enabled");
      else steps.skipped("login-item", "not-restored");
    }
    await removeMigrationRecordOnly();
    return runOf("restore", steps, false);
  }

  /** 恢复之后迁移记录不再有意义（secrets.json 的副本保留，下一次迁移时重新复制）。 */
  async function removeMigrationRecordOnly(): Promise<void> {
    await rm(migrationRecordLocation(context), { force: true });
  }

  /**
   * 对照一致的迁移满 30 天后删除备份（应用程序包、secrets.json 副本与记录）；对照不一致或未知时一直
   * 保留。返回是否删除了备份。
   */
  async function pruneBackup(): Promise<boolean> {
    const record = await readMigrationRecord(context);
    if (!record || record.matched !== true) return false;
    if (system.now() - record.movedAt < MIGRATION_BACKUP_KEEP_MS) return false;
    if (await exists(layout.standaloneApp)) return false;
    await removeMigrationBackup(context);
    return true;
  }

  async function backupOf(): Promise<ANetCoreBackup | null> {
    const [bundle, secrets, record] = await Promise.all([
      exists(backupLocation(context)),
      exists(secretsBackupLocation(context)),
      readMigrationRecord(context),
    ]);
    if (!bundle) return null;
    const info = await readBundleInfo(context, backupLocation(context));
    return {
      movedAt: record?.movedAt ?? null,
      version: info?.version ?? record?.fromVersion ?? null,
      secrets,
      keepUntil: record?.matched === true ? record.movedAt + MIGRATION_BACKUP_KEEP_MS : null,
    };
  }

  async function control(
    carried: CarriedCore,
    keepRunning: boolean,
    action: ANetCoreAction,
  ): Promise<CoreRun> {
    const steps = new StepLog();
    if (action !== "start" && !(await stopCore(steps, carried.executable))) {
      return runOf(action, steps, false);
    }
    if (action === "stop") return runOf(action, steps, false);
    if (!(await verifyCore(carried, steps))) return runOf(action, steps, false);
    const agent = await ensureAgent(carried, keepRunning, steps);
    if (agent.ok) await startCore(steps);
    return runOf(action, steps, false);
  }

  /**
   * 按当前选择改写已有的 LaunchAgent（RunAtLoad 与「Log files」决定的输出路径）：只在已有
   * LaunchAgent、且它属于这份 ANet One 时；不重新载入，launchd 下次载入时（下次登录）生效。
   */
  async function applyKeepRunning(carried: CarriedCore, keepRunning: boolean): Promise<void> {
    const existing = await readCoreAgentPlist(layout);
    if (existing === null) return;
    const other = agentProgramOf(existing);
    if (other !== null && other !== carried.executable) return;
    const desired = desiredPlist(carried, keepRunning);
    if (existing !== desired) await writeCoreAgentPlist(layout, desired);
  }

  async function status(
    carried: CarriedCore | null,
    keepRunning: boolean,
    restored = false,
  ): Promise<ANetCoreStatus> {
    const base = {
      carriedVersion: carried?.version ?? null,
      location: carried?.appPath ?? null,
      keepRunning,
      lastRun,
      backup: carried ? await backupOf() : null,
      restored,
    };
    const [current, standalone] = await Promise.all([probe(), exists(layout.standaloneApp)]);
    const standaloneApp = standalone ? layout.standaloneApp : null;
    if (current.answering) {
      const permissions = corePermissionsOf(current);
      return {
        ...base,
        state: permissions.length > 0 ? "needs-permission" : "running",
        version: current.version || null,
        mode: current.mode,
        // 有核心应答，但最近的设置失败了（例如独立应用没有退出，迁移未完成）：原因仍然给出。
        failure: lastFailure,
        permissions,
        standalone: standaloneApp,
      };
    }
    const offline = {
      ...base,
      version: null,
      mode: null,
      permissions: [],
      standalone: standaloneApp,
    };
    if (!carried) return { ...offline, state: "not-included", failure: null };
    const agent = await agentState();
    if (agent.pid !== null) {
      // launchd 报告进程在运行而本机接口不应答：正在启动；最近的设置已因此失败时给出原因。
      return lastFailure
        ? { ...offline, state: "failed", failure: lastFailure }
        : { ...offline, state: "starting", failure: null };
    }
    if (lastFailure) return { ...offline, state: "failed", failure: lastFailure };
    if (agent.loaded && agent.lastExitCode !== null && agent.lastExitCode !== 0) {
      return {
        ...offline,
        state: "failed",
        failure: { code: "exited", detail: `exit ${agent.lastExitCode}` },
      };
    }
    return { ...offline, state: "stopped", failure: null };
  }

  return { plan, setup, control, restore, pruneBackup, status, applyKeepRunning };
}

export type CoreLifecycle = ReturnType<typeof createCoreLifecycle>;
