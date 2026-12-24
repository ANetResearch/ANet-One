/**
 * advanced-features 标准用法：界面以开关决定是否显示某个面向编程或专家的控件；开关关闭时控件不出现，
 * 而不是停用。
 */
import { createElement, type ReactElement } from "react";
import { useAdvancedFeature } from "@/advanced-features/index.js";

export function ExampleModelChip(props: { model: string }): ReactElement | null {
  const agentDetails = useAdvancedFeature("agentDetails");
  if (!agentDetails) return null;
  return createElement("span", { "data-testid": "example-model-chip" }, props.model);
}
