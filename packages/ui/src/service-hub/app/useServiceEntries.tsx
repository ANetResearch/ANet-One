import { useMemo } from "react";
import { BID_STUDIO_ENTRY, BidStudioPage, useBidStudioService } from "@/bid-studio/index.js";
import type { ServiceEntry } from "@/service-hub/contract.js";

/** 这台电脑上可用的服务。没有可用服务时侧栏不显示入口。 */
export function useServiceEntries(): readonly ServiceEntry[] {
  const bidStudio = useBidStudioService();
  return useMemo(
    () =>
      bidStudio
        ? [{ ...BID_STUDIO_ENTRY, render: () => <BidStudioPage service={bidStudio} /> }]
        : [],
    [bidStudio],
  );
}
