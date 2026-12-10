// 冻结 0008 的 SQL：迁移不能引用会随发布变化的实时常量（ANET_ONE_AGENT_RUNTIME_ID 等），
// 否则后续改动会改变已应用 checksum。
//
// 4.3.0 及更早把内置 Agent 运行时记作继承自上游的旧标识 'glm'，4.4.0 起改为 'anet-one-agent'。
// 只改 tasks 的运行时 provider 列与 meta_json.provider；其它 provider 取值（已移除的第三方 CLI
// 历史行）、模型供应商与 automations 的冻结旧列（只供 0002 读取）都不改。
// 坏 JSON 行只改列不改 meta_json，读取侧仍按旧值归一，不影响启动。
export const AGENT_RUNTIME_ID_MIGRATION_SQL = `
UPDATE tasks SET provider = 'anet-one-agent' WHERE provider = 'glm';
UPDATE tasks
SET meta_json = json_set(meta_json, '$.provider', 'anet-one-agent')
WHERE CASE WHEN json_valid(meta_json) THEN
  json_type(meta_json) = 'object' AND json_extract(meta_json, '$.provider') = 'glm'
  ELSE 0 END;
`;
