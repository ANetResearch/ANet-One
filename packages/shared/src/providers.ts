import { z } from "zod";
import { ANET_ONE_AGENT_RUNTIME_ID } from "./anet-one-agent-runtime-id.js";

/**
 * ANet One agent 提供方的单一真源。
 *
 * 类型 ANetOneProvider、运行时 schema anetOneProviderSchema 都从这里派生,
 * 避免各处内联 z.enum([...]) 副本随新增/删除 provider 漂移。
 * 本模块只依赖 zod(叶子),可被 validation / anet-one-protocol 等无环引用。
 */
export const ANET_ONE_PROVIDERS = [ANET_ONE_AGENT_RUNTIME_ID] as const;

export const anetOneProviderSchema = z.enum(ANET_ONE_PROVIDERS);

export type ANetOneProvider = (typeof ANET_ONE_PROVIDERS)[number];
