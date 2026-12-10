import type {
  ANetLocalInference,
  ANetLocalModel,
  ANetLocalNode,
  ANetLocalSetupStep,
} from "@/anet-services/contract.js";

/**
 * 本机推理、模型与节点的界面逻辑（specs/anet-local-core-link.md）。纯函数，不持有状态。
 * 状态以形状与文字表达：运行为实心点，进行中为转圈，停止为次要色实心点，失败与未安装为空心圈。
 */

export type ANetStatusShape = "solid" | "secondary" | "hollow" | "spinner";

export interface ANetInferenceView {
  readonly shape: ANetStatusShape;
  readonly labelId: string;
  /** 安装或载入的阶段（消息 id）；其他状态为 null。 */
  readonly phaseId: string | null;
  /** 安装进度，0–100；不在安装时为 null。 */
  readonly percent: number | null;
  readonly canStart: boolean;
  readonly canStop: boolean;
  /** 没有可运行的模型：下载并安装所选模型。 */
  readonly canInstall: boolean;
  /** 失败的说明（核心原文）。 */
  readonly failure: string | null;
}

/**
 * 核心的安装进度：0.05 创建运行环境，0.15 安装运行时，0.3 起下载模型（LocalLLM.swift install）。
 * 阶段按进度判断，不解析核心的中文说明。
 */
function installPhaseId(progress: number): string {
  if (progress < 0.15) return "anetServices.inference.phase.environment";
  if (progress < 0.3) return "anetServices.inference.phase.runtime";
  return "anetServices.inference.phase.download";
}

export function inferenceViewOf(inference: ANetLocalInference): ANetInferenceView {
  const runnable = inference.runtimeInstalled && inference.selected?.installed === true;
  const base = {
    phaseId: null,
    percent: null,
    canStart: false,
    canStop: false,
    canInstall: false,
    failure: null,
  };
  switch (inference.state) {
    case "running":
      return {
        ...base,
        shape: "solid",
        labelId: "anetServices.inference.state.running",
        canStop: true,
      };
    case "starting":
      return {
        ...base,
        shape: "spinner",
        labelId: "anetServices.inference.state.starting",
        phaseId: "anetServices.inference.phase.loading",
        canStop: true,
      };
    case "installing":
      return {
        ...base,
        shape: "spinner",
        labelId: "anetServices.inference.state.installing",
        phaseId: installPhaseId(inference.progress),
        percent: Math.round(inference.progress * 100),
      };
    case "installed":
      return {
        ...base,
        shape: "secondary",
        labelId: "anetServices.inference.state.installed",
        canStart: runnable,
        canInstall: !runnable,
      };
    case "absent":
      return {
        ...base,
        shape: "hollow",
        labelId: "anetServices.inference.state.absent",
        canInstall: true,
      };
    case "failed":
      return {
        ...base,
        shape: "hollow",
        labelId: "anetServices.inference.state.failed",
        canStart: runnable,
        canInstall: !runnable,
        failure: inference.detail || null,
      };
  }
}

/** 登录时启动：模型随 ANet Local 载入，且 ANet Local 登录时打开（无界面运行的核心只看前者）。 */
export function startsAtLogin(inference: ANetLocalInference): boolean {
  return inference.autostart && inference.launchAtLogin !== false;
}

export interface ANetModelRow {
  readonly model: ANetLocalModel;
  readonly selected: boolean;
  /** 正在下载的就是这个模型。 */
  readonly downloading: boolean;
  readonly canDownload: boolean;
  readonly canSelect: boolean;
}

/** 模型目录：安装期间其他模型的下载与选择停用（核心一次只安装一个）。 */
export function modelRowsOf(inference: ANetLocalInference): readonly ANetModelRow[] {
  const installing = inference.state === "installing";
  return inference.catalog.map((model) => {
    const selected = inference.selected?.id === model.id;
    return {
      model,
      selected,
      downloading: installing && selected,
      canDownload: !installing && !model.installed,
      canSelect: !installing && model.installed && !selected,
    };
  });
}

/** 换模型会先停止正在运行或载入的模型：需要确认。 */
export function selectNeedsConfirmation(inference: ANetLocalInference): boolean {
  return inference.state === "running" || inference.state === "starting";
}

// ---- 节点 ----

const HUB_CONNECTING = new Set(["registering", "connecting", "retrying", "reconnecting"]);

export interface ANetNodeView {
  readonly shape: ANetStatusShape;
  readonly labelId: string;
  /** hub 连接的说明（消息 id）。 */
  readonly hubId: string;
}

export function nodeViewOf(node: ANetLocalNode): ANetNodeView {
  const hubId = node.registered
    ? "anetServices.node.hub.registered"
    : HUB_CONNECTING.has(node.hubState)
      ? "anetServices.node.hub.connecting"
      : node.hubState === "" || node.hubState === "none"
        ? "anetServices.node.hub.none"
        : "anetServices.node.hub.unregistered";
  if (!node.running) return { shape: "hollow", labelId: "anetServices.node.state.stopped", hubId };
  if (node.registered) return { shape: "solid", labelId: "anetServices.node.state.online", hubId };
  if (HUB_CONNECTING.has(node.hubState)) {
    return { shape: "spinner", labelId: "anetServices.node.state.connecting", hubId };
  }
  return { shape: "secondary", labelId: "anetServices.node.state.running", hubId };
}

const KNOWN_STEPS = new Set(["installed", "identity", "hub", "running", "capabilities"]);

/** 节点初始化步骤的名称（消息 id）；未知步骤为 null（显示核心给出的标识）。 */
export function setupStepTextId(step: ANetLocalSetupStep): string | null {
  return KNOWN_STEPS.has(step.id) ? `anetServices.node.step.${step.id}` : null;
}

/**
 * 一步结果的显示：ok 与 done 为完成，needs_action 为需要处理（中性提示，不是故障），failed 为失败，
 * skipped 为前一步未就绪。
 */
export type ANetSetupMark = "complete" | "action" | "failed" | "skipped";

export function setupMarkOf(step: ANetLocalSetupStep): ANetSetupMark {
  switch (step.outcome) {
    case "ok":
    case "done":
      return "complete";
    case "needs_action":
      return "action";
    case "failed":
      return "failed";
    case "skipped":
      return "skipped";
  }
}

/** 有译文的原因（Setup.swift）；其余显示核心的原文说明。 */
const KNOWN_SETUP_REASONS = new Set([
  "anet_not_installed",
  "hub_required",
  "name_required",
  "bad_hub",
  "bad_name",
  "hub_pending",
  "hub_admission_pending",
  "node_not_running",
]);

/** 需要处理或失败的一步的说明（消息 id）；未知原因为 null。 */
export function setupReasonTextId(step: ANetLocalSetupStep): string | null {
  if (step.outcome !== "needs_action" && step.outcome !== "failed") return null;
  return step.reason && KNOWN_SETUP_REASONS.has(step.reason)
    ? `anetServices.node.reason.${step.reason}`
    : null;
}

/** 要在界面中填写 hub 地址与节点名称的原因：尚未加入 hub，且缺少或给错了这两项。 */
const HUB_INPUT_REASONS = new Set(["hub_required", "name_required", "bad_hub", "bad_name"]);

/** 需要填写 hub 地址与节点名称时给出核心建议的 hub 地址（可能为空）；否则为 null。 */
export function hubInputOf(
  steps: readonly ANetLocalSetupStep[],
): { readonly suggestedHub: string } | null {
  const hub = steps.find((step) => step.id === "hub");
  if (!hub || hub.outcome !== "needs_action" || !hub.reason) return null;
  if (!HUB_INPUT_REASONS.has(hub.reason)) return null;
  return { suggestedHub: hub.suggestedHub ?? "" };
}

export const NODE_NAME_MAX = 64;

/** hub 地址：https，或回环地址上的 http；不带用户信息与查询（与核心一致）。 */
export function isValidHubAddress(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  if (!url.hostname || url.username || url.password || url.search) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
}

/** 节点名称：去掉首尾空白后 1–64 个字符，不含控制字符。 */
export function isValidNodeName(value: string): boolean {
  const name = value.trim();
  const length = [...name].length;
  if (length < 1 || length > NODE_NAME_MAX) return false;
  for (const char of name) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return false;
  }
  return true;
}
