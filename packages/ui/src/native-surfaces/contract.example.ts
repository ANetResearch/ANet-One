/**
 * native-surfaces 标准用法：Dock、任务栏与托盘显示同一个「需要你」计数；没有请求时不显示数字。
 */
import type { NativeSurface } from "@/native-surfaces/index.js";

export function exampleBadgeText(surface: NativeSurface, needsYou: number): string {
  if (surface === "notification" || surface === "deep-link" || needsYou <= 0) return "";
  return needsYou > 99 ? "99+" : String(needsYou);
}
