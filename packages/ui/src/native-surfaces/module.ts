/**
 * native-surfaces 模块清单（architecture-governance managed 模块）。
 * Renderer：系统通知、深链接、应用菜单、托盘与 Dock 的文案与路由。
 * 层序 contract → domain（纯函数）→ app（状态）→ ui（组件、index）。
 * 修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 */
export const nativeSurfacesModule = {
  id: "native-surfaces",
  requires: ["ui", "shared", "task-list"],
  provides: ["native-surfaces"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
