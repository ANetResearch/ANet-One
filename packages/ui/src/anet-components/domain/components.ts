import type {
  ANetComponentAction,
  ANetComponentActionResult,
  ANetComponentId,
  ANetComponentStatus,
  ANetComponentStep,
  ANetComponentsAvailability,
} from "@/anet-components/contract.js";

/** 产品名不翻译。 */
export const ANET_COMPONENT_NAMES: Readonly<Record<ANetComponentId, string>> = {
  anet: "anet",
  "anet-inbox": "ANet Inbox",
  "anet-local": "ANet Local",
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
  readonly id: ANetComponentId;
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

/** 正在进行的自动安装期间刷新状态的间隔。 */
export const ANET_COMPONENTS_ACTIVE_REFRESH_MS = 2_000;
