import { ANET_ONE_AGENT_PROVIDER, type ANetOneProvider } from "@anet-one/shared";

type SkillSourceType = "anet-one" | "unknown";

export function resolveSkillSourceType(skillPath: string): SkillSourceType {
  const normalized = skillPath.replaceAll("\\", "/").toLowerCase();
  if (normalized.includes("/.anet-one/skills/")) {
    return "anet-one";
  }
  if (normalized.includes("/.anet-one/cli/plugins/cache/")) {
    return "anet-one";
  }
  return "unknown";
}

// 运行时生成的技能 id 以内置 Agent 运行时的 provider id 作前缀。
const SKILL_ID_PROVIDER_PREFIX = `${ANET_ONE_AGENT_PROVIDER}:`;

function isAnetOneSkill(skill: { id?: string; path: string; scope?: string }): boolean {
  return (
    // plugin skill 的真实路径在 CLI plugin cache 下，不在 `.anet-one/skills`。
    // 服务层已用 scope 标记来源，前端过滤时要放行，否则 `/` 和 `$` 面板会漏掉插件技能。
    skill.scope === "plugin" ||
    (typeof skill.id === "string" && skill.id.startsWith(SKILL_ID_PROVIDER_PREFIX)) ||
    resolveSkillSourceType(skill.path) === "anet-one"
  );
}

export function filterSkillsForProvider<T extends { path: string; id?: string; scope?: string }>(
  skills: T[],
  _legacyProvider: ANetOneProvider,
): T[] {
  return skills.filter(isAnetOneSkill);
}
