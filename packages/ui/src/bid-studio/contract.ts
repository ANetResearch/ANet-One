import type { LucideIcon } from "lucide-react";

export type {
  BidCalibrationView,
  BidDocument,
  BidJob,
  BidPrediction,
  BidProjectView,
  BidProvider,
  BidSeat,
  BidStudioOverview,
  IBidStudioService,
} from "@anet-one/services";

/** 目录里的一项服务所需的信息；ServiceHub 据此登记。 */
export interface BidStudioEntry {
  readonly id: "bid-studio";
  readonly icon: LucideIcon;
  readonly titleId: string;
  readonly descriptionId: string;
}
