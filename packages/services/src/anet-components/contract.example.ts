/**
 * anet-components 标准调用示例：读取状态，为一个已安装但版本更旧的组件安装随包版本。
 * 卸载需要本人在界面上确认，示例不代为卸载。
 */
import type { ANetComponentActionResult, IANetComponentsService } from "./contract.js";

export async function exampleUpgradeFirstOlderComponent(
  service: IANetComponentsService,
): Promise<ANetComponentActionResult | null> {
  const status = await service.getStatus();
  if (status.availability !== "available") return null;
  const older = status.components.find(
    (component) => component.installed && component.comparison === "older",
  );
  return older ? service.install({ id: older.id }) : null;
}
