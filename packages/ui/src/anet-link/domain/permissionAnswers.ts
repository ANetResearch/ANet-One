import type { ANetInboxPermissionAnswer } from "@anet-one/services";

/**
 * 权限桥的回答说明（specs/anet-inbox-link.md「Permission bridge」）：本机的权限弹窗因设备的回答
 * 关闭时，界面用一行文字说明由哪台设备、作出了什么决定。
 */
export function permissionAnswerMessageOf(answer: ANetInboxPermissionAnswer): {
  readonly id: string;
  readonly values: Record<string, string>;
} {
  const device = answer.device?.trim();
  const decision = answer.decision === "allowed" ? "allowed" : "denied";
  return device
    ? { id: `anetLink.permissionBridge.${decision}`, values: { tool: answer.toolName, device } }
    : { id: `anetLink.permissionBridge.${decision}OnDevice`, values: { tool: answer.toolName } };
}
