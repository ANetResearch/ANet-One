import type { AppUsageRequest, AppUsageSnapshot } from "@anet-one/shared";
import type { IANetOneAgentService } from "../anet-one-agent/anetOneAgent.js";
import type { IUsageStatsService } from "./usageStats.js";

interface UsageStatsServiceDependencies {
  /** App Usage 经 ANet One Protocol 读取 agent 数据库真实统计。 */
  anetOneAgentService: Pick<IANetOneAgentService, "getAppUsageStats">;
}

export function createUsageStatsService(
  dependencies: UsageStatsServiceDependencies,
): IUsageStatsService {
  return {
    async getAppUsageSnapshot(request: AppUsageRequest): Promise<AppUsageSnapshot> {
      // App Usage 现读取 agent 数据库真实统计（model_usage/turn_usage/tool_usage），
      // 经 ANet One Protocol usage/stats 取回。不再读本地 session JSON 估算。
      return dependencies.anetOneAgentService.getAppUsageStats({
        range: request.range,
        timeZone: request.timeZone,
      });
    },
  };
}
