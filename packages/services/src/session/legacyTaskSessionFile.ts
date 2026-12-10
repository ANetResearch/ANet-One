import type { ANetOneSessionFile, ANetOneTaskMeta } from "@anet-one/shared";
import { anetOneSessionFileSchema, anetOneTaskMetaSchema, anetOneTaskModeSchema } from "@anet-one/shared";

export type LegacyTaskSessionFile = Omit<ANetOneSessionFile, "meta"> & {
  meta: Omit<ANetOneTaskMeta, "mode"> & { mode?: ANetOneTaskMeta["mode"] };
};

const legacyTaskSessionFileSchema = anetOneSessionFileSchema.extend({
  // Claude 原生迁移会按清洗路径删除 meta.mode。
  // legacy snapshot 读取/写入仍要校验其它必需字段，但不能再强制把被过滤字段补回文件。
  meta: anetOneTaskMetaSchema.extend({
    mode: anetOneTaskModeSchema.optional(),
  }),
});

export function parseLegacyTaskSessionFile(input: unknown): LegacyTaskSessionFile {
  return legacyTaskSessionFileSchema.parse(input);
}

export function safeParseLegacyTaskSessionFile(input: unknown) {
  return legacyTaskSessionFileSchema.safeParse(input);
}
