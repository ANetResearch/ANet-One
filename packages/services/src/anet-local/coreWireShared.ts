import { z } from "zod";

/**
 * 本机核心线上形状的公共部分：列表与文字的校验、节点状态与设置（coreWire.ts 与 coreWireSections.ts
 * 共用）。只供这两个文件使用；对外经 coreWire.ts 导出。
 */

/** 列表：null 或缺省为空列表；逐项校验，跳过格式不对的条目。 */
export function listOf<T extends z.ZodType>(item: T) {
  return z
    .array(z.unknown())
    .nullish()
    .transform((entries) =>
      (entries ?? []).flatMap((entry) => {
        const parsed = item.safeParse(entry);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }),
    );
}

export const optionalText = z.string().optional();
export const nullableText = z.string().nullish();
export const count = z.number().int().nonnegative();

export const textOrNull = (value: string | null | undefined): string | null =>
  value ? value : null;

/** Node.swift Status.json()。 */
export const wireNodeStatusSchema = z.object({
  running: z.boolean(),
  aid: optionalText,
  name: optionalText,
  hub: optionalText,
  hubState: optionalText,
  version: optionalText,
  message: optionalText,
});

/** API.swift settings()：只读取 ANet One 用到的项。 */
export const wireSettingsSchema = z.object({
  "llm.autostart": z.boolean().optional(),
  "llm.source": optionalText,
  "inbox.wakeCards": z.boolean().optional(),
  launchAtLogin: z.boolean().optional(),
  version: optionalText,
  dataDir: optionalText,
  log: optionalText,
  apiSocketPath: optionalText,
  secretsBackend: optionalText,
});
export type WireSettings = z.output<typeof wireSettingsSchema>;
