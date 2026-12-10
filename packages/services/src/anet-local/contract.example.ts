/**
 * anet-local 标准调用示例：让对话服务改用本机大模型，并读回核心的当前值。
 * 核心拒绝时（如本机大模型不是该服务的可选引擎）返回核心的原因，界面据此说明。
 */
import type { ANetLocalOutcome, IANetLocalService } from "./contract.js";

export async function exampleUseLocalModelForChat(
  service: IANetLocalService,
): Promise<ANetLocalOutcome | null> {
  const reply = await service.getServices();
  if (reply.state !== "connected") return null;
  const chat = reply.services.find((item) => item.key === "chat");
  if (!chat || !chat.engines.some((engine) => engine.id === "mlx")) return null;
  const changed = await service.changeService({ kind: "settings", key: "chat", engine: "mlx" });
  return changed.state === "connected" ? changed.result : null;
}
