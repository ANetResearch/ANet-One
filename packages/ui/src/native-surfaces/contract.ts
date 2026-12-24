/**
 * native-surfaces 模块合同：系统通知、深链接、应用菜单、托盘与 Dock 的文案与路由。
 * 计数只用 task-list 的「需要你」计数，从不使用未读数。
 */

/** The system surfaces this module writes copy and routes for. */
export type NativeSurface = "notification" | "deep-link" | "menu" | "tray" | "dock";
