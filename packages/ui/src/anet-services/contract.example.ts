/**
 * anet-services 标准用法：Shell 取「服务」与「模型」分区，交给 ANet 页的 sections。
 * 本机 Host 没有 ANet Local 服务时分区为空，页面只有概览。
 */
import { createElement, type ReactElement } from "react";
import { ANetPage, useANetInboxService } from "@/anet-link/index.js";
import { useANetLocalSections } from "@/anet-services/index.js";

export function ExampleANetPageWithSections(props: {
  workspaceVisible: boolean;
}): ReactElement | null {
  const inbox = useANetInboxService();
  const sections = useANetLocalSections();
  if (!inbox) return null;
  return createElement(ANetPage, { service: inbox, active: props.workspaceVisible, sections });
}
