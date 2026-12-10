import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import { getAppConfigDir } from "../paths.js";
import {
  acquireANetComponentsLock,
  readANetComponentsChoices,
  writeANetComponentsChoices,
  type ANetComponentsChoices,
} from "./choices.js";
import {
  ANET_COMPONENT_IDS,
  type ANetComponentAction,
  type ANetComponentActionResult,
  type ANetComponentId,
  type ANetComponentRequest,
  type ANetComponentStatus,
  type ANetComponentStep,
  type ANetComponentsActivity,
  type ANetComponentsActivityItem,
  type ANetComponentsAvailability,
  type IANetComponentsService,
} from "./contract.js";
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
  /** 本人选择与安装锁所在目录；缺省为应用配置目录。 */
  readonly stateDir?: string;
  /** 外部命令可继承的环境（只取语言与 Inbox/节点目录变量）；缺省为 process.env。 */
  readonly inheritedEnv?: NodeJS.ProcessEnv;
  readonly system?: ANetComponentsSystem;
  readonly timing?: Partial<ANetComponentsTiming>;
  readonly logger?: ServiceLogger;
}

export interface ANetComponentsHost {
  readonly service: IANetComponentsService;
  /**
   * 自动安装（首次启动、带来更新版本的升级之后）：安装未安装的组件、升级更旧的组件；
   * 不动相同或更新的版本，不动本人卸载过的组件。关闭自动安装、未携带组件或已有安装在进行时直接返回 null。
   */
  runAutomatic(): Promise<ANetComponentsActivity | null>;
  /** 在 delayMs 后于后台运行 runAutomatic，不阻塞窗口。 */
  scheduleAutomatic(delayMs: number): void;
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

function checkId(request: unknown): ANetComponentId {
  const id = (request as Partial<ANetComponentRequest> | null)?.id;
  if (typeof id !== "string" || !(ANET_COMPONENT_IDS as readonly string[]).includes(id)) {
    throw invalidRequest("id");
  }
  return id as ANetComponentId;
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
  };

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
    id: ANetComponentId,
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
        comparison === "same" && entry ? await installedMatches(context, entry) : null,
      running: probe.installed ? runningOf(executables, probe.executable) : false,
      heldBack,
    };
  }

  /** 改动组件的唯一入口：本进程串行，跨窗口靠锁文件；被占用时返回 null。 */
  async function exclusive<T>(
    trigger: ANetComponentsActivity["trigger"],
    items: ANetComponentsActivityItem[],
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
    id: ANetComponentId,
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
    action: ANetComponentAction,
    result: InstallOutcome,
  ): void {
    const failed = failedStepOf(result.steps);
    const summary = `ANet component ${id} ${action} (${trigger}): ${result.outcome}`;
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
    let entry: ANetComponentManifestEntry | null = null;
    if (action !== "uninstall") {
      entry = (await loadBundle()).entries.get(id) ?? null;
      if (!entry) return { id, action, outcome: "unavailable", steps: [] };
    }
    const item: ANetComponentsActivityItem = {
      id,
      action,
      fromVersion: null,
      toVersion: entry?.version ?? null,
      state: "pending",
    };
    const result = await exclusive("owner", [item], async (update) => {
      update(0, "running");
      const outcome = entry
        ? await installComponent(context, entry, action === "repair" ? "repair" : "install")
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
    plan: readonly ANetComponentManifestEntry[],
    executables: ReadonlySet<string> | null,
  ): Promise<boolean> {
    // ANet Local 在（或即将安装并启动）时，Inbox 把声明交给它；否则需要 anet 节点正在运行。
    if (platform === "darwin") {
      if (plan.some((entry) => entry.id === "anet-local")) return true;
      if (await anetLocalPresent(layout)) return true;
    }
    return anetDaemonRunning(executables);
  }

  async function runAutomatic(): Promise<ANetComponentsActivity | null> {
    pending = true;
    try {
      // 本人正在安装或卸载时不排队：下一次启动再比较。
      if (busy) return null;
      const bundle = await loadBundle();
      if (bundle.availability !== "available") return null;
      const choices = await readANetComponentsChoices(resolveStateDir());
      if (!choices.automatic) return null;
      const plan: ANetComponentManifestEntry[] = [];
      const fromVersions: Array<string | null> = [];
      for (const id of ANET_COMPONENT_IDS) {
        const entry = bundle.entries.get(id);
        if (!entry || choices.uninstalledByOwner.includes(id)) continue;
        const probe = await probeComponent(context, id);
        if (probe.installed && compareInstalled(probe.version, entry.version) !== "older") continue;
        plan.push(entry);
        fromVersions.push(probe.installed ? probe.version : null);
      }
      const inboxIndex = plan.findIndex((entry) => entry.id === "anet-inbox");
      if (inboxIndex >= 0 && !(await inboxCanRegister(plan, await system.listExecutables()))) {
        logger.info(
          undefined,
          "ANet Inbox not installed automatically: neither ANet Local nor a running anet node is present",
        );
        plan.splice(inboxIndex, 1);
        fromVersions.splice(inboxIndex, 1);
      }
      if (plan.length === 0) return null;
      const items = plan.map(
        (entry, index): ANetComponentsActivityItem => ({
          id: entry.id,
          action: "install",
          fromVersion: fromVersions[index] ?? null,
          toVersion: entry.version,
          state: "pending",
        }),
      );
      pending = false;
      logger.info(
        undefined,
        `ANet components: automatic installation of ${plan.map((e) => e.id).join(", ")}`,
      );
      const ran = await exclusive("automatic", items, async (update) => {
        for (const [index, entry] of plan.entries()) {
          update(index, "running");
          const outcome = await installComponent(context, entry, "install");
          update(index, itemStateOf(outcome.outcome));
          logOutcome("automatic", entry.id, "install", outcome);
        }
        return true;
      });
      return ran ? activity : null;
    } finally {
      pending = false;
    }
  }

  const service: IANetComponentsService = {
    getStatus: async () => {
      const bundle = await loadBundle();
      const choices = await readANetComponentsChoices(resolveStateDir());
      const executables = componentsSupportedOn(platform) ? await system.listExecutables() : null;
      const components = await Promise.all(
        ANET_COMPONENT_IDS.map((id) => statusOf(id, bundle, choices, executables)),
      );
      return {
        availability: bundle.availability,
        detail: bundle.detail,
        automatic: choices.automatic,
        components,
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
  };

  return {
    service,
    runAutomatic,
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
  return host.service;
}
