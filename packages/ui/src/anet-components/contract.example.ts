/**
 * anet-components-ui 标准挂载示例：ANet 页内的「组件」分区，与每个窗口一次的首次启动提示。
 */
import { createElement, type ReactElement } from "react";
import type { IANetComponentsService } from "@/anet-components/contract.js";
import { ANetComponentsNotice } from "@/anet-components/ui/ANetComponentsNotice.js";
import { ANetComponentsSection } from "@/anet-components/ui/ANetComponentsSection.js";

export function exampleComponentsMount(
  service: IANetComponentsService,
  pageVisible: boolean,
  openComponentsSection: () => void,
): ReactElement[] {
  return [
    createElement(ANetComponentsSection, { key: "section", service, active: pageVisible }),
    createElement(ANetComponentsNotice, {
      key: "notice",
      service,
      onOpenComponents: openComponentsSection,
    }),
  ];
}
