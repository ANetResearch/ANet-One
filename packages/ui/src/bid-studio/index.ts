import { FileCheck2 } from "lucide-react";
import type { BidStudioEntry } from "@/bid-studio/contract.js";

export { BidStudioPage } from "@/bid-studio/ui/BidStudioPage.js";
export { useBidStudioService } from "@/bid-studio/app/useBidStudio.js";
export type { BidStudioEntry } from "@/bid-studio/contract.js";

export const BID_STUDIO_ENTRY: BidStudioEntry = {
  id: "bid-studio",
  icon: FileCheck2,
  titleId: "bidStudio.title",
  descriptionId: "bidStudio.description",
};
