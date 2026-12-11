import { anetOneWorkspaceUpdateModelIoRecordingParamsSchema } from "@anet-one/shared";
import { parseParams, type ANetOneProtocolAgentServerContext } from "./server-types.js";

/**
 * 模型 I/O 记录开关是 App 全局设置（默认关闭），但每个 resident session 持有独立 adapter。
 * 协议层同时缓存开关供未来 session 继承，并立即更新已有 session，避免新旧任务行为分裂。
 */
export async function updateModelIoRecording(
  context: ANetOneProtocolAgentServerContext,
  rawParams: unknown,
) {
  const params = parseParams(anetOneWorkspaceUpdateModelIoRecordingParamsSchema, rawParams);
  const enabled = params.recordingEnabled;
  context.appRuntimePreferences.modelIoRecordingEnabled = enabled;

  let updatedSessionCount = 0;
  for (const record of context.sessions.values()) {
    if (!record.app.setModelIoRecordingEnabled) continue;
    record.app.setModelIoRecordingEnabled(enabled);
    updatedSessionCount += 1;
  }

  return {
    workspace: params.workspace,
    recordingEnabled: enabled,
    updatedSessionCount,
  };
}
