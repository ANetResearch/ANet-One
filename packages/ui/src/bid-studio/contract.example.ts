/** bid-studio-ui 标准用法：服务存在时登记到服务目录，见 service-hub/ui/ServiceHubPage.tsx。 */
import type { BidStudioEntry, IBidStudioService } from "./contract.js";

export const exampleIsOffered = (
  service: IBidStudioService | null,
  entry: BidStudioEntry,
): BidStudioEntry | null => (service ? entry : null);
