/**
 * 跨重启保留的输入（spec-base 5.1「Work survives resume」）共用的常量。
 * 单独成文件：steering（写入）、events（账本）与 background-notifications（入账）都引用，不互相导入。
 */

/** 账本中后台通知的 kind（enqueueBackgroundTaskNotification 写入）。 */
export const BACKGROUND_NOTIFICATION_INPUT_KIND = "backgroundNotification";

/** 恢复时把旧轮次排队项摘出投影的原因；账本保持 admitted。 */
export const HELD_ON_RESUME_REASON = "held_on_resume";

/** 一次送达的恢复通知上限；更多的只计数，正文仍可在各自的输出文件中读取。 */
export const MAX_RESTORED_NOTICES_PER_DELIVERY = 50;
