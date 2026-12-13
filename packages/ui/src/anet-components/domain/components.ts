import type {
  ANetComponentAction,
  ANetComponentActionResult,
  ANetComponentStatus,
  ANetComponentStep,
  ANetComponentsAvailability,
  ANetCoreAction,
  ANetCoreActionResult,
  ANetCoreStatus,
  ANetInstallableComponentId,
} from "@/anet-components/contract.js";

/** 可安装组件的产品名不翻译。本机核心不是可安装的应用，它的名称是本地化文案（anetComponents.core.name）。 */
export const ANET_COMPONENT_NAMES: Readonly<Record<ANetInstallableComponentId, string>> = {
  anet: "anet",
  "anet-inbox": "ANet Inbox",
};

/** 一行的状态：决定文字（anetComponents.state.*）与形状（实心、空心、提示）。 */
export type ANetComponentRowState =
  | "unsupported"
  | "not-carried"
  | "not-installed"
  | "up-to-date"
  | "update-available"
  | "newer-installed"
  | "version-unknown"
  | "files-differ"
  | "installed";

/** 形状：current 实心点；attention 次要色实心点；absent 空心圈。文字始终说明含义。 */
export type ANetComponentRowShape = "current" | "attention" | "absent";

export interface ANetComponentRowView {
  readonly id: ANetInstallableComponentId;
  readonly name: string;
  readonly state: ANetComponentRowState;
  readonly shape: ANetComponentRowShape;
  /** 主按钮：安装或更新；null 为不提供。 */
  readonly primary: { readonly action: "install"; readonly label: "install" | "update" } | null;
  readonly repair: boolean;
  readonly uninstall: boolean;
}

export function componentRowOf(status: ANetComponentStatus): ANetComponentRowView {
  const base = { id: status.id, name: ANET_COMPONENT_NAMES[status.id] };
  const none = { primary: null, repair: false, uninstall: false };
  if (!status.supported) return { ...base, ...none, state: "unsupported", shape: "absent" };
  const carried = status.carriedVersion !== null;
  if (!status.installed) {
    return carried
      ? {
          ...base,
          ...none,
          state: "not-installed",
          shape: "absent",
          primary: { action: "install", label: "install" },
        }
      : { ...base, ...none, state: "not-carried", shape: "absent" };
  }
  if (!carried) return { ...base, ...none, state: "installed", shape: "current", uninstall: true };
  switch (status.comparison) {
    case "older":
      return {
        ...base,
        state: "update-available",
        shape: "attention",
        primary: { action: "install", label: "update" },
        repair: false,
        uninstall: true,
      };
    case "newer":
      return { ...base, ...none, state: "newer-installed", shape: "current", uninstall: true };
    case "unknown":
      return {
        ...base,
        ...none,
        state: "version-unknown",
        shape: "attention",
        repair: true,
        uninstall: true,
      };
    default:
      return status.matchesCarried === false
        ? {
            ...base,
            ...none,
            state: "files-differ",
            shape: "attention",
            repair: true,
            uninstall: true,
          }
        : {
            ...base,
            ...none,
            state: "up-to-date",
            shape: "current",
            repair: true,
            uninstall: true,
          };
  }
}

/** 本构建不携带组件或本系统不支持时，分区只显示说明。 */
export function availabilityMessageOf(
  availability: ANetComponentsAvailability,
): "notIncluded" | "unsupported" | "invalid" | null {
  switch (availability) {
    case "available":
      return null;
    case "not-included":
      return "notIncluded";
    case "unsupported":
      return "unsupported";
    case "invalid":
      return "invalid";
  }
}

/** 界面有专门文案的原因码；其他原因码原样显示。 */
const KNOWN_CODES = new Set([
  "other-instance",
  "restarted",
  "not-writable",
  "checksum-mismatch",
  "source-missing",
  "same-version",
  "newer-version",
  "unknown-version",
  "older-version",
  "files-match",
  "files-differ",
  "not-installed",
  "nothing-to-keep",
  "not-running",
  "was-not-running",
  "still-running",
  "no-interface",
  "not-offered",
  "timeout",
  "command-failed",
  "held-back",
  "cleared",
  "data-kept",
  "interface",
  "apple-event",
  "enabled",
  "disabled",
  // anet 0.4.0 的数据格式
  "insufficient-space",
  "converts-data",
  // 本机核心
  "core-too-old",
  "temporary-location",
  "newer-standalone",
  "newer-elsewhere",
  "not-present",
  "no-answer",
  "exited",
  "kickstart-failed",
  "bootstrap-failed",
  "bootout-failed",
  "not-signed",
  "other-core",
  "not-background",
  "mismatch",
  "matched",
  "copied",
  "moved",
  "file-store",
  "pending",
  "locked",
  "no-baseline",
  "created",
  "updated",
  "current",
  "loaded",
  "bootstrapped",
  "running",
  "launchd",
  "not-registered",
  "not-cleared",
  "not-loaded",
  "no-backup",
  "standalone-present",
]);

export interface ANetStepView {
  readonly step: ANetComponentStep["step"];
  readonly outcome: ANetComponentStep["outcome"];
  /** anetComponents.code.* 的键；没有专门文案时为 null，界面显示 rawCode。 */
  readonly codeKey: string | null;
  readonly rawCode: string | null;
  readonly detail: string | null;
}

export function stepViewOf(step: ANetComponentStep): ANetStepView {
  const known = step.code !== null && KNOWN_CODES.has(step.code);
  return {
    step: step.step,
    outcome: step.outcome,
    codeKey: known ? `anetComponents.code.${step.code}` : null,
    rawCode: known ? null : step.code,
    detail: step.detail,
  };
}

export interface ANetResultView {
  /** anetComponents.result.* 的键。 */
  readonly messageKey: string;
  /** 失败的步骤，或说明「无需改变」原因的检查步骤。 */
  readonly keyStep: ANetStepView | null;
  readonly tone: "success" | "neutral" | "failure";
}

const RESULT_KEYS: Readonly<Record<ANetComponentAction, string>> = {
  install: "installed",
  repair: "repaired",
  uninstall: "uninstalled",
};

export function resultViewOf(result: ANetComponentActionResult): ANetResultView {
  switch (result.outcome) {
    case "done":
      return {
        messageKey: `anetComponents.result.${RESULT_KEYS[result.action]}`,
        keyStep: null,
        tone: "success",
      };
    case "unchanged": {
      const check = result.steps.find((step) => step.step === "check") ?? null;
      return {
        messageKey: "anetComponents.result.unchanged",
        keyStep: check ? stepViewOf(check) : null,
        tone: "neutral",
      };
    }
    case "failed": {
      const failed = result.steps.find((step) => step.outcome === "failed") ?? null;
      return {
        messageKey: "anetComponents.result.failed",
        keyStep: failed ? stepViewOf(failed) : null,
        tone: "failure",
      };
    }
    case "busy":
      return { messageKey: "anetComponents.result.busy", keyStep: null, tone: "neutral" };
    case "unavailable":
      return { messageKey: "anetComponents.result.unavailable", keyStep: null, tone: "neutral" };
  }
}

/** 正在进行的自动安装期间、本机核心启动期间刷新状态的间隔。 */
export const ANET_COMPONENTS_ACTIVE_REFRESH_MS = 2_000;

// ---- 本机核心 ----

/** 本机核心的形状：current 实心点；attention 次要色实心点；absent 空心圈；busy 转圈。 */
export type ANetCoreShape = ANetComponentRowShape | "busy";

export interface ANetCoreView {
  readonly shape: ANetCoreShape;
  /** anetComponents.core.state.* */
  readonly stateKey: string;
  /** 显示的版本：运行中的版本，否则为随包的版本。 */
  readonly version: string | null;
  readonly actions: readonly ANetCoreAction[];
  /** 「关闭 ANet One 后本机服务继续运行」可以切换。 */
  readonly keepRunningEditable: boolean;
  /** 失败原因：有专门文案的为 anetComponents.code.* 的键，否则原样显示。 */
  readonly failure: {
    readonly key: string | null;
    readonly raw: string | null;
    readonly detail: string | null;
  } | null;
  /** 迁移之前的版本可以恢复。 */
  readonly canRestore: boolean;
}

export function coreViewOf(core: ANetCoreStatus): ANetCoreView {
  const failure = core.failure
    ? {
        key: KNOWN_CODES.has(core.failure.code) ? `anetComponents.code.${core.failure.code}` : null,
        raw: KNOWN_CODES.has(core.failure.code) ? null : core.failure.code,
        detail: core.failure.detail,
      }
    : null;
  const canRestore = core.backup !== null && !core.restored && core.standalone === null;
  const base = {
    version: core.version ?? core.carriedVersion,
    keepRunningEditable: core.state !== "unsupported" && core.state !== "not-included",
    failure,
    canRestore,
  };
  switch (core.state) {
    case "unsupported":
    case "not-included":
      return {
        ...base,
        shape: "absent",
        stateKey: `anetComponents.core.state.${core.state}`,
        actions: [],
        canRestore: false,
      };
    case "running":
      return {
        ...base,
        shape: "current",
        stateKey: "anetComponents.core.state.running",
        actions: ["stop", "restart"],
      };
    case "needs-permission":
      return {
        ...base,
        shape: "attention",
        stateKey: "anetComponents.core.state.needs-permission",
        actions: ["stop", "restart"],
      };
    case "starting":
      return {
        ...base,
        shape: "busy",
        stateKey: "anetComponents.core.state.starting",
        actions: [],
      };
    case "failed":
      return {
        ...base,
        shape: "attention",
        stateKey: "anetComponents.core.state.failed",
        actions: ["start"],
      };
    case "stopped":
      return {
        ...base,
        shape: "absent",
        stateKey: core.restored
          ? "anetComponents.core.state.restored"
          : "anetComponents.core.state.stopped",
        actions: ["start"],
      };
  }
}

/** 本机核心操作的结果文案。 */
export function coreResultViewOf(result: ANetCoreActionResult): ANetResultView {
  const failed = result.steps.find((step) => step.outcome === "failed") ?? null;
  switch (result.outcome) {
    case "done":
      return {
        messageKey: `anetComponents.core.result.${result.action}`,
        keyStep: null,
        tone: "success",
      };
    case "unchanged":
      return { messageKey: "anetComponents.core.result.unchanged", keyStep: null, tone: "neutral" };
    case "failed":
      return {
        messageKey: "anetComponents.core.result.failed",
        keyStep: failed ? stepViewOf(failed) : null,
        tone: "failure",
      };
    case "busy":
      return { messageKey: "anetComponents.result.busy", keyStep: null, tone: "neutral" };
    case "unavailable":
      return {
        messageKey: "anetComponents.core.result.unavailable",
        keyStep: null,
        tone: "neutral",
      };
  }
}

/**
 * 卸载确认的说明：Windows 的 anet（位置是盘符路径）说明 %USERPROFILE%\.anet 与 anet stop --all，
 * 且不提依赖它的 ANet Inbox 与本机核心（两者不在 Windows 上运行）。
 */
export function uninstallMessageKeyOf(status: ANetComponentStatus): string {
  if (status.id === "anet" && /^[A-Za-z]:\\/.test(status.location ?? "")) {
    return "anetComponents.uninstall.anet.windows";
  }
  return `anetComponents.uninstall.${status.id}`;
}
