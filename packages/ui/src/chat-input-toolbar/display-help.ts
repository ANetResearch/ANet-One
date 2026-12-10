import { ANET_ONE_AGENT_PROVIDER, type ANetOneProvider } from "@anet-one/shared";

export const ANET_ONE_MODE_OPTION_LABEL_IDS: Record<ANetOneProvider, Record<string, string>> = {
  [ANET_ONE_AGENT_PROVIDER]: {
    default: "mode.label.agent.default",
    build: "mode.label.agent.build",
    edit: "mode.label.agent.edit",
    plan: "mode.label.agent.plan",
    yolo: "mode.label.agent.yolo",
    guarded: "mode.label.agent.guarded",
  },
};

export const ANET_ONE_MODE_OPTION_DESCRIPTION_IDS: Record<ANetOneProvider, Record<string, string>> = {
  [ANET_ONE_AGENT_PROVIDER]: {
    default: "mode.description.agent.default",
    build: "mode.description.agent.build",
    edit: "mode.description.agent.edit",
    plan: "mode.description.agent.plan",
    yolo: "mode.description.agent.yolo",
    guarded: "mode.description.agent.guarded",
  },
};

/** 审批框与输入框共用权限颜色，浅色/深色主题由语义 token 决定。 */
export function modeTriggerColor(mode: string) {
  if (mode === "guarded") return "text-icon-blue hover:text-icon-blue aria-expanded:text-icon-blue";
  if (mode === "yolo") return "text-warning hover:text-warning";
  return undefined;
}
