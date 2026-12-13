import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import { createAgentConnections } from "./agentConnections.js";
import { getAppConfigDir } from "../paths.js";
import { subscribeRecordState } from "@anet-one/shared";
import {
  acquireANetComponentsLock,
  readANetComponentsChoices,
  writeANetComponentsChoices,
  type ANetComponentsChoices,
} from "./choices.js";
import {
  ANET_INSTALLABLE_COMPONENT_IDS,
  type ANetComponentAction,
  type ANetComponentActionResult,
  type ANetComponentId,
  type ANetComponentRequest,
  type ANetComponentStatus,
  type ANetComponentStep,
  type ANetComponentsActivity,
  type ANetComponentsActivityItem,
  type ANetComponentsAvailability,
  type ANetCoreAction,
  type ANetCoreActionResult,
  type ANetInstallableComponentId,
  type IANetComponentsService,
} from "./contract.js";
import { createCoreLifecycle } from "./coreLifecycle.js";
import {
  DEFAULT_LOCAL_CORE_PORT,
  permissionSettingsUrl,
  quitLocalCoreUnlessKept,
  resolveCarriedCore,
  type CarriedCore,
  type LocalCorePort,
} from "./coreSupport.js";
import {
  DEFAULT_ANET_COMPONENTS_TIMING,
  anetDaemonRunning,
  anetLocalPresent,
  compareInstalled,
  installComponent,
  installedMatches,
  probeComponent,
  runningOf,
  uninstallComponent,
  type ANetComponentsTiming,
  type InstallOutcome,
  type InstallerContext,
} from "./installer.js";
import {
  ANET_ONE_COMPONENTS_BUNDLE_DIR_ENV,
  componentCommandEnv,
  componentSupportedOn,
  componentTarget,
  componentsSupportedOn,
  resolveANetComponentsLayout,
} from "./layout.js";
import {
  ANET_COMPONENT_KINDS,
  readANetComponentsManifest,
  type ANetComponentManifestEntry,
} from "./manifest.js";
import { createDefaultANetComponentsSystem, type ANetComponentsSystem } from "./system.js";

export interface ANetComponentsServiceOptions {
  /** 随包组件目录；缺省读 Host 环境变量 ANET_ONE_COMPONENTS_BUNDLE_DIR（Main 注入）。 */
  readonly bundleDir?: string | null;
  readonly platform?: NodeJS.Platform;
  readonly arch?: string;
  readonly homeDir?: string;
  readonly applicationsDir?: string;
  /** Windows 的 `%LOCALAPPDATA%`（测试注入临时目录）。 */
  readonly localAppDataDir?: string;
  /** 本人选择与安装锁所在目录；缺省为应用配置目录。 */
  readonly stateDir?: string;
  /** 外部命令可继承的环境（只取语言与 Inbox/节点目录变量）；缺省为 process.env。 */
  readonly inheritedEnv?: NodeJS.ProcessEnv;
  readonly system?: ANetComponentsSystem;
  /** 核心本机接口的端口；缺省为 anet-local 的 coreControl。 */
  readonly core?: LocalCorePort;
  readonly timing?: Partial<ANetComponentsTiming>;
  readonly logger?: ServiceLogger;
}

export interface ANetComponentsHost {
  readonly service: IANetComponentsService;
  /**
   * 启动时的自动运行：先设置本机核心（迁移独立应用、LaunchAgent、启动核心；与自动安装开关无关），
   * 再安装未安装的组件、升级更旧的组件（自动安装开启时）；不动相同或更新的版本，不动本人卸载过的
   * 组件。没有需要做的事、未携带组件或已有操作在进行时返回 null。
   */
  runAutomatic(): Promise<ANetComponentsActivity | null>;
  /** 在 delayMs 后于后台运行 runAutomatic，不阻塞窗口。 */
  scheduleAutomatic(delayMs: number): void;
  /**
   * 「Log files」开关变化后改写已有的本机核心 LaunchAgent（docs/anet/control.rst「Records on this
   * computer」）：关闭时标准输出与标准错误为 /dev/null。没有 LaunchAgent 或不在 macOS 时什么都不做。
   */
  applyLogOutput(): Promise<void>;
}

interface LoadedBundle {
  readonly availability: ANetComponentsAvailability;
  readonly detail: string | null;
  readonly entries: ReadonlyMap<ANetComponentId, ANetComponentManifestEntry>;
}

function invalidRequest(field: string): Error {
  return Object.assign(new Error(`anet-components.invalid-request: ${field}`), {
    code: "anet-components.invalid-request",
  });
}

function checkId(request: unknown): ANetInstallableComponentId {
  const id = (request as Partial<ANetComponentRequest> | null)?.id;
  if (
    typeof id !== "string" ||
    !(ANET_INSTALLABLE_COMPONENT_IDS as readonly string[]).includes(id)
  ) {
    throw invalidRequest("id");
  }
  return id as ANetInstallableComponentId;
}

const CORE_ACTIONS: readonly ANetCoreAction[] = ["start", "stop", "restart"];

function checkCoreAction(request: unknown): ANetCoreAction {
  const action = (request as { action?: unknown } | null)?.action;
  const known = CORE_ACTIONS.find((item) => item === action);
  if (!known) throw invalidRequest("action");
  return known;
}

function itemStateOf(outcome: InstallOutcome["outcome"]): ANetComponentsActivityItem["state"] {
  return outcome === "done" ? "done" : outcome === "unchanged" ? "unchanged" : "failed";
}

function failedStepOf(steps: readonly ANetComponentStep[]): ANetComponentStep | undefined {
  return steps.find((step) => step.outcome === "failed");
}

/**
 * Host 侧 ANet 组件服务（specs/anet-components.md）。只在桌面本机 Host 注册。
 *
 * 状态的唯一来源是磁盘与进程表：每次 getStatus 重新读取 manifest、已安装版本与运行状态。
 * 安装活动只在内存中（供首次启动提示）；本人选择写在 anet-components.json。
 * 改动组件的操作在本进程内串行，并以锁文件与其他窗口的 Host 互斥。
 */
export function createANetComponentsHost(
  options: ANetComponentsServiceOptions = {},
): ANetComponentsHost {
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  const layout = resolveANetComponentsLayout({
    platform,
    homeDir: options.homeDir,
    applicationsDir: options.applicationsDir,
    localAppDataDir: options.localAppDataDir,
    env: options.inheritedEnv ?? process.env,
  });
  const system = options.system ?? createDefaultANetComponentsSystem(platform);
  const logger = options.logger ?? createServiceLogger("anet-components");
  const resolveStateDir = () => options.stateDir ?? getAppConfigDir();
  const bundleDir =
    options.bundleDir !== undefined
      ? options.bundleDir
      : process.env[ANET_ONE_COMPONENTS_BUNDLE_DIR_ENV]?.trim() || null;
  const context: InstallerContext = {
    layout,
    system,
    bundleDir: bundleDir ?? "",
    env: componentCommandEnv(layout, options.inheritedEnv ?? process.env),
    timing: { ...DEFAULT_ANET_COMPONENTS_TIMING, ...options.timing },
    coreCarried: false,
  };
  const lifecycle = createCoreLifecycle({
    ...context,
    core: options.core ?? DEFAULT_LOCAL_CORE_PORT,
  });

  let busy = false;
  let pending = false;
  let activity: ANetComponentsActivity | null = null;

  async function loadBundle(): Promise<LoadedBundle> {
    const none = new Map<ANetComponentId, ANetComponentManifestEntry>();
    if (!componentsSupportedOn(platform)) {
      return { availability: "unsupported", detail: null, entries: none };
    }
    if (!bundleDir) return { availability: "not-included", detail: null, entries: none };
    const read = await readANetComponentsManifest(bundleDir);
    if (read.state === "absent")
      return { availability: "not-included", detail: null, entries: none };
    if (read.state === "invalid") {
      return { availability: "invalid", detail: read.reason, entries: none };
    }
    const entries = new Map<ANetComponentId, ANetComponentManifestEntry>();
    for (const entry of read.components) {
      if (
        entry.platform === platform &&
        entry.arch === arch &&
        componentSupportedOn(entry.id, platform)
      ) {
        entries.set(entry.id, entry);
      }
    }
    return {
      availability: entries.size > 0 ? "available" : "not-included",
      detail: null,
      entries,
    };
  }

  async function statusOf(
    id: ANetInstallableComponentId,
    bundle: LoadedBundle,
    choices: ANetComponentsChoices,
    executables: ReadonlySet<string> | null,
  ): Promise<ANetComponentStatus> {
    const entry = bundle.entries.get(id) ?? null;
    const heldBack = choices.uninstalledByOwner.includes(id);
    if (!componentSupportedOn(id, platform)) {
      return {
        id,
        kind: ANET_COMPONENT_KINDS[id],
        supported: false,
        carriedVersion: null,
        location: null,
        installed: false,
        installedVersion: null,
        comparison: null,
        matchesCarried: null,
        running: null,
        heldBack,
      };
    }
    const probe = await probeComponent(context, id);
    const comparison =
      probe.installed && entry ? compareInstalled(probe.version, entry.version) : null;
    const binaryEntry = entry ? { ...entry, id } : null;
    return {
      id,
      kind: ANET_COMPONENT_KINDS[id],
      supported: true,
      carriedVersion: entry?.version ?? null,
      location: componentTarget(layout, id),
      installed: probe.installed,
      installedVersion: probe.version,
      comparison,
      matchesCarried:
        comparison === "same" && binaryEntry ? await installedMatches(context, binaryEntry) : null,
      running: probe.installed ? runningOf(executables, probe.executable, platform) : false,
      heldBack,
    };
  }

  /** 改动组件的唯一入口：本进程串行，跨窗口靠锁文件；被占用时返回 null。 */
  async function exclusive<T>(
    trigger: ANetComponentsActivity["trigger"],
    items: ANetComponentsActivityItem[],
    options: { readonly quiet: boolean },
    run: (
      update: (index: number, state: ANetComponentsActivityItem["state"]) => void,
    ) => Promise<T>,
  ): Promise<T | null> {
    if (busy) return null;
    busy = true;
    try {
      const release = await acquireANetComponentsLock(resolveStateDir(), system.now()).catch(
        (error: unknown) => {
          logger.warn(undefined, `ANet components lock unavailable: ${String(error)}`);
          return null;
        },
      );
      if (!release) return null;
      const current = items.map((item) => ({ ...item }));
      const startedAt = system.now();
      const publish = (state: ANetComponentsActivity["state"], finishedAt: number | null) => {
        // 安静运行只在结束且有失败时留下活动（首次启动提示据此报告失败）。
        if (options.quiet && !(state === "finished" && current.some((i) => i.state === "failed"))) {
          return;
        }
        activity = {
          trigger,
          state,
          startedAt,
          finishedAt,
          items: current.map((item) => ({ ...item })),
        };
      };
      publish("running", null);
      try {
        return await run((index, state) => {
          const item = current[index];
          if (item) current[index] = { ...item, state };
          publish("running", null);
        });
      } finally {
        publish("finished", system.now());
        await release();
      }
    } finally {
      busy = false;
    }
  }

  async function rememberChoice(
    id: ANetInstallableComponentId,
    heldBack: boolean,
  ): Promise<ANetComponentStep | null> {
    const stateDir = resolveStateDir();
    const choices = await readANetComponentsChoices(stateDir);
    const present = choices.uninstalledByOwner.includes(id);
    if (present === heldBack) return null;
    const uninstalledByOwner = heldBack
      ? [...choices.uninstalledByOwner, id]
      : choices.uninstalledByOwner.filter((item) => item !== id);
    try {
      await writeANetComponentsChoices(stateDir, { ...choices, uninstalledByOwner });
      return {
        step: "remember-choice",
        outcome: "done",
        code: heldBack ? "held-back" : "cleared",
        detail: null,
      };
    } catch (error) {
      logger.warn(undefined, `ANet components choice not saved: ${String(error)}`);
      return {
        step: "remember-choice",
        outcome: "failed",
        code: "not-saved",
        detail: String(error),
      };
    }
  }

  function logOutcome(
    trigger: ANetComponentsActivity["trigger"],
    id: ANetComponentId,
    action: ANetComponentAction | "setup" | "restore" | ANetCoreAction,
    result: Pick<InstallOutcome, "outcome" | "steps">,
  ): void {
    const failed = failedStepOf(result.steps);
    // 每一步与原因码（不含补充信息）：迁移与核心设置在日志中逐步可查。
    const steps = result.steps
      .map((step) => `${step.step} ${step.outcome}${step.code ? ` (${step.code})` : ""}`)
      .join(", ");
    const summary = `ANet component ${id} ${action} (${trigger}): ${result.outcome} [${steps}]`;
    if (result.outcome === "failed" && failed) {
      logger.warn(
        undefined,
        `${summary} at ${failed.step} (${failed.code ?? "-"}) ${failed.detail ?? ""}`,
      );
    } else {
      logger.info(undefined, summary);
    }
  }

  async function ownerAction(
    action: ANetComponentAction,
    request: ANetComponentRequest,
  ): Promise<ANetComponentActionResult> {
    const id = checkId(request);
    if (!componentSupportedOn(id, platform))
      return { id, action, outcome: "unavailable", steps: [] };
    let entry: (ANetComponentManifestEntry & { readonly id: ANetInstallableComponentId }) | null =
      null;
    if (action !== "uninstall") {
      const found = (await loadBundle()).entries.get(id) ?? null;
      if (!found) return { id, action, outcome: "unavailable", steps: [] };
      entry = { ...found, id };
    }
    const item: ANetComponentsActivityItem = {
      id,
      action,
      fromVersion: null,
      toVersion: entry?.version ?? null,
      state: "pending",
    };
    const result = await exclusive("owner", [item], { quiet: false }, async (update) => {
      update(0, "running");
      const bundle = await loadBundle();
      const installContext = { ...context, coreCarried: bundle.entries.has("anet-local") };
      const outcome = entry
        ? await installComponent(installContext, entry, action === "repair" ? "repair" : "install")
        : await uninstallComponent(context, id);
      update(0, itemStateOf(outcome.outcome));
      logOutcome("owner", id, action, outcome);
      const steps = [...outcome.steps];
      // 本人安装或修复：恢复自动更新；本人卸载（或确认不需要）：之后不再自动安装。
      const remembered =
        action === "uninstall"
          ? outcome.outcome === "failed"
            ? null
            : await rememberChoice(id, true)
          : await rememberChoice(id, false);
      if (remembered) steps.push(remembered);
      return { id, action, outcome: outcome.outcome, steps } satisfies ANetComponentActionResult;
    });
    return result ?? { id, action, outcome: "busy", steps: [] };
  }

  async function inboxCanRegister(
    coreCarried: boolean,
    executables: ReadonlySet<string> | null,
  ): Promise<boolean> {
    // 本机核心在（随包携带，或运行过）时，Inbox 把声明交给它；否则需要 anet 节点正在运行。
    if (platform === "darwin") {
      if (coreCarried) return true;
      if (await anetLocalPresent(layout)) return true;
    }
    return anetDaemonRunning(executables);
  }

  async function carriedCoreOf(bundle: LoadedBundle): Promise<CarriedCore | null> {
    if (platform !== "darwin") return null;
    return resolveCarriedCore(context, bundle.entries.get("anet-local") ?? null);
  }

  async function runAutomatic(): Promise<ANetComponentsActivity | null> {
    pending = true;
    try {
      // 本人正在安装或卸载时不排队：下一次启动再比较。
      if (busy) return null;
      const bundle = await loadBundle();
      if (bundle.availability !== "available") return null;
      const choices = await readANetComponentsChoices(resolveStateDir());
      const carried = await carriedCoreOf(bundle);
      const plan: Array<ANetComponentManifestEntry & { readonly id: ANetInstallableComponentId }> =
        [];
      const fromVersions: Array<string | null> = [];
      if (choices.automatic) {
        for (const id of ANET_INSTALLABLE_COMPONENT_IDS) {
          const entry = bundle.entries.get(id);
          if (!entry || choices.uninstalledByOwner.includes(id)) continue;
          const probe = await probeComponent(context, id);
          if (probe.installed && compareInstalled(probe.version, entry.version) !== "older")
            continue;
          plan.push({ ...entry, id });
          fromVersions.push(probe.installed ? probe.version : null);
        }
      }
      const inboxIndex = plan.findIndex((entry) => entry.id === "anet-inbox");
      if (
        inboxIndex >= 0 &&
        !(await inboxCanRegister(carried !== null, await system.listExecutables()))
      ) {
        logger.info(
          undefined,
          "ANet Inbox not installed automatically: neither the local core nor a running anet node is present",
        );
        plan.splice(inboxIndex, 1);
        fromVersions.splice(inboxIndex, 1);
      }
      // 本人恢复了之前的独立版本：不再设置本机核心，直到本人选择再次使用。
      const coreCarried = carried && !choices.coreRestored ? carried : null;
      if (coreCarried) {
        const pruned = await lifecycle.pruneBackup().catch(() => false);
        if (pruned) logger.info(undefined, "Local core: migration backup removed after 30 days");
      }
      const corePlan = coreCarried
        ? await lifecycle.plan(coreCarried, choices.coreKeepRunning)
        : null;
      if (plan.length === 0 && !corePlan?.needed) return null;
      // 顺序：anet，本机核心（Inbox 把能力声明交给它），ANet Inbox。本机核心每次启动都检查；只有发生
      // 了值得说明的变化（首次设置、迁移、换用更新的核心）或失败时，活动才被保留并提示。
      interface Task {
        readonly item: ANetComponentsActivityItem;
        readonly run: () => Promise<{ outcome: InstallOutcome["outcome"]; announce: boolean }>;
      }
      const installContext = { ...context, coreCarried: carried !== null };
      const installTask = (index: number): Task => {
        const entry = plan[index]!;
        return {
          item: {
            id: entry.id,
            action: "install",
            fromVersion: fromVersions[index] ?? null,
            toVersion: entry.version,
            state: "pending",
          },
          run: async () => {
            const outcome = await installComponent(installContext, entry, "install");
            logOutcome("automatic", entry.id, "install", outcome);
            return { outcome: outcome.outcome, announce: true };
          },
        };
      };
      const tasks: Task[] = plan.map((_, index) => installTask(index));
      if (coreCarried && corePlan?.needed) {
        const coreTask: Task = {
          item: {
            id: "anet-local",
            action: "setup",
            fromVersion: null,
            toVersion: coreCarried.version,
            state: "pending",
          },
          run: async () => {
            const result = await lifecycle.setup(coreCarried, choices.coreKeepRunning);
            if (result.outcome !== "unchanged") {
              logOutcome("automatic", "anet-local", "setup", result);
            }
            return {
              outcome: result.outcome,
              announce: result.announce || result.outcome === "failed",
            };
          },
        };
        tasks.splice(plan[0]?.id === "anet" ? 1 : 0, 0, coreTask);
      }
      pending = false;
      let announced = false;
      // 只有本机核心、且只需启动它（例如「继续运行」关闭时）：不发布进行中的活动，失败时才留下结果。
      const quiet = plan.length === 0 && corePlan?.announce !== true;
      const ran = await exclusive(
        "automatic",
        tasks.map((task) => task.item),
        { quiet },
        async (update) => {
          for (const [index, task] of tasks.entries()) {
            update(index, "running");
            const result = await task.run();
            update(index, itemStateOf(result.outcome));
            announced ||= result.announce;
          }
          return true;
        },
      );
      if (!ran) return null;
      return announced ? activity : null;
    } finally {
      pending = false;
    }
  }

  async function coreStatus() {
    const bundle = await loadBundle();
    const choices = await readANetComponentsChoices(resolveStateDir());
    if (platform !== "darwin") {
      return {
        state: "unsupported" as const,
        version: null,
        carriedVersion: null,
        location: null,
        mode: null,
        keepRunning: choices.coreKeepRunning,
        failure: null,
        permissions: [],
        standalone: null,
        lastRun: null,
        backup: null,
        restored: false,
      };
    }
    return lifecycle.status(
      await carriedCoreOf(bundle),
      choices.coreKeepRunning,
      choices.coreRestored,
    );
  }

  async function coreOperation(action: ANetCoreAction | "restore"): Promise<ANetCoreActionResult> {
    const bundle = await loadBundle();
    const carried = await carriedCoreOf(bundle);
    if (!carried) {
      return { action, outcome: "unavailable", steps: [], core: await coreStatus() };
    }
    const stateDir = resolveStateDir();
    const choices = await readANetComponentsChoices(stateDir);
    const item: ANetComponentsActivityItem = {
      id: "anet-local",
      action: "setup",
      fromVersion: null,
      toVersion: carried.version,
      state: "pending",
    };
    const run = await exclusive("owner", [item], { quiet: false }, async (update) => {
      update(0, "running");
      let result;
      if (action === "restore") {
        result = await lifecycle.restore(carried);
        if (result.outcome !== "failed") {
          await writeANetComponentsChoices(stateDir, { ...choices, coreRestored: true });
        }
      } else if (action === "start" && choices.coreRestored) {
        // 本人选择再次使用本机核心：清除选择，按启动时的设置重新迁移。
        await writeANetComponentsChoices(stateDir, { ...choices, coreRestored: false });
        result = await lifecycle.setup(carried, choices.coreKeepRunning);
      } else {
        result = await lifecycle.control(carried, choices.coreKeepRunning, action);
      }
      update(0, itemStateOf(result.outcome));
      logOutcome("owner", "anet-local", action, result);
      return result;
    });
    if (!run) return { action, outcome: "busy", steps: [], core: await coreStatus() };
    return { action, outcome: run.outcome, steps: run.steps, core: await coreStatus() };
  }

  const agentConnections = createAgentConnections({
    layout,
    system,
    env: context.env,
    inheritedEnv: options.inheritedEnv ?? process.env,
    logger,
  });

  const service: IANetComponentsService = {
    ...agentConnections,
    getStatus: async () => {
      const bundle = await loadBundle();
      const choices = await readANetComponentsChoices(resolveStateDir());
      const executables = componentsSupportedOn(platform) ? await system.listExecutables() : null;
      const [components, core] = await Promise.all([
        Promise.all(
          ANET_INSTALLABLE_COMPONENT_IDS.map((id) => statusOf(id, bundle, choices, executables)),
        ),
        coreStatus(),
      ]);
      return {
        availability: bundle.availability,
        detail: bundle.detail,
        automatic: choices.automatic,
        components,
        core,
        activity,
      };
    },
    getActivity: async () => ({ pending, activity }),
    install: (request) => ownerAction("install", request),
    repair: (request) => ownerAction("repair", request),
    uninstall: (request) => ownerAction("uninstall", request),
    setAutomatic: async (request) => {
      if (typeof request?.enabled !== "boolean") throw invalidRequest("enabled");
      const stateDir = resolveStateDir();
      const choices = await readANetComponentsChoices(stateDir);
      await writeANetComponentsChoices(stateDir, { ...choices, automatic: request.enabled });
      logger.info(
        undefined,
        `ANet components: automatic installation ${request.enabled ? "on" : "off"}`,
      );
      return { automatic: request.enabled };
    },
    controlCore: async (request) => coreOperation(checkCoreAction(request)),
    restoreStandalone: async () => coreOperation("restore"),
    setCoreKeepRunning: async (request) => {
      if (typeof request?.enabled !== "boolean") throw invalidRequest("enabled");
      const stateDir = resolveStateDir();
      const choices = await readANetComponentsChoices(stateDir);
      await writeANetComponentsChoices(stateDir, { ...choices, coreKeepRunning: request.enabled });
      const carried = await carriedCoreOf(await loadBundle());
      if (carried) {
        await lifecycle.applyKeepRunning(carried, request.enabled).catch((error: unknown) => {
          logger.warn(undefined, `Local core agent not rewritten: ${String(error)}`);
        });
      }
      logger.info(
        undefined,
        `Local core keeps running after ANet One quits: ${request.enabled ? "on" : "off"}`,
      );
      return { keepRunning: request.enabled };
    },
    openCorePermissionSettings: async (request) => {
      const permission = (request as { permission?: unknown } | null)?.permission;
      const url = typeof permission === "string" ? permissionSettingsUrl(permission) : null;
      if (!url) throw invalidRequest("permission");
      if (platform !== "darwin") return { opened: false };
      const result = await system.run("/usr/bin/open", [url], {
        timeoutMs: 10_000,
        env: context.env,
      });
      return { opened: result.code === 0 };
    },
  };

  return {
    service,
    runAutomatic,
    applyLogOutput: async () => {
      if (platform !== "darwin") return;
      const carried = await carriedCoreOf(await loadBundle());
      if (!carried) return;
      const choices = await readANetComponentsChoices(resolveStateDir());
      await lifecycle.applyKeepRunning(carried, choices.coreKeepRunning);
    },
    scheduleAutomatic: (delayMs) => {
      pending = true;
      const timer = setTimeout(() => {
        runAutomatic().catch((error: unknown) => {
          logger.warn(undefined, `ANet components automatic installation failed: ${String(error)}`);
        });
      }, delayMs);
      timer.unref?.();
    },
  };
}

/** Host 装配入口：只在桌面本机 Host 调用。给出 automaticRunDelayMs 时在后台排定自动安装。 */
export function createANetComponentsService(
  options: ANetComponentsServiceOptions & { readonly automaticRunDelayMs?: number } = {},
): IANetComponentsService {
  const host = createANetComponentsHost(options);
  if (options.automaticRunDelayMs !== undefined)
    host.scheduleAutomatic(options.automaticRunDelayMs);
  // 本机核心的 LaunchAgent 随「Log files」开关改写（Host 进程生命周期内常驻，不需要退订）。
  subscribeRecordState((state, previous) => {
    if (state.logFiles === previous.logFiles) return;
    host.applyLogOutput().catch((error: unknown) => {
      (options.logger ?? createServiceLogger("anet-components")).warn(
        undefined,
        `Local core agent not rewritten: ${String(error)}`,
      );
    });
  });
  return host.service;
}

/**
 * Main 在 ANet One 退出时调用（specs/anet-components.md「Local core」）：「关闭 ANet One 后本机服务继续
 * 运行」关闭时请后台核心经本机接口退出；开启时什么都不做。读取本人选择失败时按开启处理（不停止服务）。
 */
export async function quitLocalCoreOnAppQuit(
  options: {
    readonly stateDir?: string;
    readonly homeDir?: string;
    readonly platform?: NodeJS.Platform;
  } = {},
): Promise<"kept" | "quit" | "not-running" | "unsupported"> {
  const platform = options.platform ?? process.platform;
  const choices = await readANetComponentsChoices(options.stateDir ?? getAppConfigDir());
  const layout = resolveANetComponentsLayout({ platform, homeDir: options.homeDir });
  return quitLocalCoreUnlessKept({
    keepRunning: choices.coreKeepRunning,
    socketPath: layout.anetLocalApiSocket,
    platform,
  });
}
