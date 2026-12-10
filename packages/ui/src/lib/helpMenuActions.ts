import { ANET_ONE_PRODUCT, type IPlatformService } from "@anet-one/shared";
import type { IntlInstance } from "@/i18n/IntlProvider.js";
import { runExportLogsAction } from "@/lib/exportLogsAction.js";
import { ANET_ONE_PRODUCT_DOCS_URL } from "@/lib/productDocs.js";

/** 问题上报：打开产品仓库的 issue 页（产品配置 issuesUrl）。 */
export function openIssueReport(platform: Pick<IPlatformService, "openExternal">): void {
  platform.openExternal(ANET_ONE_PRODUCT.issuesUrl);
}

export interface HelpMenuActionHandlers {
  openIssueReport: () => void;
  openProductDocs: () => void;
  exportLogs: () => void;
}

export function createHelpMenuActionHandlers({
  platform,
  intl,
}: {
  platform: Pick<IPlatformService, "exportLogs" | "openExternal">;
  intl: IntlInstance;
}): HelpMenuActionHandlers {
  return {
    openIssueReport: () => {
      openIssueReport(platform);
    },
    openProductDocs: () => {
      platform.openExternal(ANET_ONE_PRODUCT_DOCS_URL);
    },
    exportLogs: () => {
      void runExportLogsAction(platform, intl);
    },
  };
}
