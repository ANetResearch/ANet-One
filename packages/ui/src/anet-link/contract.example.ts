/**
 * anet-link 标准用法：Shell 取本机 Inbox 服务，有服务时显示入口与页面。
 */
import { createElement, type ReactElement } from "react";
import type { ANetPageProps } from "@/anet-link/contract.js";
import { ANetPage, useANetInboxService } from "@/anet-link/index.js";

export function ExampleANetMainView(props: { workspaceVisible: boolean }): ReactElement | null {
  const service = useANetInboxService();
  if (!service) return null;
  const pageProps: ANetPageProps = { service, active: props.workspaceVisible };
  return createElement(ANetPage, pageProps);
}
