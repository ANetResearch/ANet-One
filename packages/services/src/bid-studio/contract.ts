import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type {
  BidJob,
  BidJobRequest,
  BidProjectInput,
  BidProjectView,
  BidSampleInput,
  BidSettingsChange,
  BidStudioOverview,
} from "./types.js";

export type * from "./types.js";

/**
 * 标书评审服务合同（specs/bid-studio.md）。
 *
 * 数据只存在这台电脑的数据目录；标书与招标文件的文字只发往使用者在设置里填写的模型服务。
 * 同一时间只有一个作业；作业在 Host 内运行，关闭页面不影响，界面经 getOverview 轮询进度。
 */
export interface IBidStudioService {
  getOverview(): Promise<BidStudioOverview>;
  saveSettings(change: BidSettingsChange): Promise<BidStudioOverview>;
  /** 用一句短问答检查席位是否可用；成功返回耗时。 */
  testSeat(
    seatId: string,
  ): Promise<{ readonly ok: boolean; readonly ms: number; readonly detail: string }>;

  addSample(sample: BidSampleInput): Promise<BidStudioOverview>;
  removeSample(id: string): Promise<BidStudioOverview>;

  addProject(project: BidProjectInput): Promise<BidProjectView>;
  getProject(id: string): Promise<BidProjectView | null>;
  removeProject(id: string): Promise<BidStudioOverview>;

  startJob(request: BidJobRequest): Promise<BidJob>;
  cancelJob(): Promise<void>;

  /** 导出优化后的全文（Word，按招标文件的编制要求排版）。 */
  exportBid(
    projectId: string,
  ): Promise<{ readonly fileName: string; readonly base64: string } | null>;
  /** 导出修改清单与评审意见（Markdown）。 */
  exportReport(
    projectId: string,
  ): Promise<{ readonly fileName: string; readonly text: string } | null>;
}

export const IBidStudioService = createServiceDescriptor<IBidStudioService>(
  ServiceChannels.BidStudio,
);
