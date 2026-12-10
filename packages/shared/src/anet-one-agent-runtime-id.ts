/**
 * 内置 Agent 运行时（ANet One Agent）的标识。
 *
 * 该标识用于：task 行的运行时 provider（`tasks.provider`、`meta_json.provider`）、bot 状态、
 * settings 与 realtime 载荷、技能 id 前缀、运行时资源目录名（`resources/anet-one-agent`）
 * 以及远端运行时组件 id。
 *
 * ANet One 4.3.0 及更早版本写入的是继承自上游项目的旧标识。带旧标识的存量数据与旧载荷必须一直可读：
 * 所有读取方同时接受两个取值，并经 {@link normalizeANetOneAgentRuntimeId} 映射为当前标识；
 * 新写入只用 {@link ANET_ONE_AGENT_RUNTIME_ID}。旧字面量只允许出现在本模块、数据库迁移及其测试中。
 *
 * 叶子模块，不导入任何模块，schema、Repo 与脚本都可无环引用。
 */
export const ANET_ONE_AGENT_RUNTIME_ID = "anet-one-agent";

/** ANet One 4.3.0 及更早版本写入的运行时标识。只作为输入接受，不再写入。 */
export const LEGACY_ANET_ONE_AGENT_RUNTIME_ID = "glm";

/** 存量数据或旧载荷中可能出现的全部运行时标识，当前标识在前。 */
export const ANET_ONE_AGENT_RUNTIME_ID_VALUES = [
  ANET_ONE_AGENT_RUNTIME_ID,
  LEGACY_ANET_ONE_AGENT_RUNTIME_ID,
] as const;

export type ANetOneAgentRuntimeIdValue = (typeof ANET_ONE_AGENT_RUNTIME_ID_VALUES)[number];

/** 当前或旧运行时标识均返回 true。 */
export function isANetOneAgentRuntimeId(value: unknown): value is ANetOneAgentRuntimeIdValue {
  return value === ANET_ONE_AGENT_RUNTIME_ID || value === LEGACY_ANET_ONE_AGENT_RUNTIME_ID;
}

/** 旧运行时标识映射为当前标识；其它取值原样返回。 */
export function normalizeANetOneAgentRuntimeId<T extends string | null | undefined>(
  value: T,
): T | typeof ANET_ONE_AGENT_RUNTIME_ID {
  return value === LEGACY_ANET_ONE_AGENT_RUNTIME_ID ? ANET_ONE_AGENT_RUNTIME_ID : value;
}
