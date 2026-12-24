/**
 * anet-services 标准用法：Shell 取本机核心的设备扩展，交给 ANet 页的 sections。
 * 没有本机核心时扩展为 undefined，页面只显示 ANet Inbox 的设备。
 */
import { createElement, type ReactElement } from "react";
import { ANetPage, useANetInboxService } from "@/anet-link/index.js";
import { useANetLocalDevicesExtension } from "@/anet-services/index.js";

export function ExampleANetPageWithLocalDevices(props: {
  workspaceVisible: boolean;
}): ReactElement | null {
  const inbox = useANetInboxService();
  const localDevices = useANetLocalDevicesExtension();
  if (!inbox) return null;
  return createElement(ANetPage, {
    service: inbox,
    active: props.workspaceVisible,
    sections: { localDevices },
  });
}
