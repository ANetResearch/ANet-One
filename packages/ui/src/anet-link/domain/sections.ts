/**
 * ANet 页的分区选择（纯函数）。概览总是存在；其他分区由 sections 扩展点提供，
 * 所在窗口没有某个分区时（例如手机上的组件）显示概览，而保留所选的标识。
 */

/** 概览分区的标识。 */
export const ANET_OVERVIEW_SECTION = "overview";

/** 分区标识：小写字母开头，由小写字母、数字与连字符组成，最长 32 个字符。 */
const SECTION_ID = /^[a-z][a-z0-9-]{0,31}$/;

/** 深链或其他模块请求的分区标识是否有效。 */
export function isANetPageSectionId(value: unknown): value is string {
  return typeof value === "string" && SECTION_ID.test(value);
}

/** 要显示的分区：所选分区在本窗口存在时显示它，否则显示概览。 */
export function currentANetPageSection(chosen: string, available: readonly string[]): string {
  return available.includes(chosen) ? chosen : ANET_OVERVIEW_SECTION;
}
