import { resolveANetOneProductServices } from "./anetOneProduct.js";

export interface DefaultPluginMarketplace {
  id: string;
  source: string;
  name: string;
  description: string;
  pluginCount: number;
  lastUpdated?: string;
}

export const ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID = "anet-one-plugins-official";

/**
 * Claude Code 官方市场（GitHub git 源）。它不是 ANet One 的强依赖：GitHub 不可达时刷新必然失败，
 * 该失败不应作为错误提示打扰用户，UI 侧按此 id 静默处理其刷新失败（任何原因）。
 */
export const CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE_ID = "claude-plugins-official";

/** Settings 三类资源发现共用；Bootstrap 单测与官方 definition 的 defaultEnabled 机械对照。 */
export const DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS: ReadonlySet<string> = new Set([
  "browser-use@anet-one-plugins-official",
  "documents@anet-one-plugins-official",
  "pdf@anet-one-plugins-official",
  "presentations@anet-one-plugins-official",
  "spreadsheets@anet-one-plugins-official",
  // node_repl 宿主：不进市场、不对用户露出，也不贡献任何 skill/command/subagent，但必须
  // 始终可用 —— node_repl 的注册门禁是「Browser Use 或 Computer Use 任一启用」，宿主自己
  // 不参与那个判断。Browser Use 默认开着，宿主若默认关就等于它上来就没有宿主。
  "node-repl-host@anet-one-plugins-official",
  "skill-creator@anet-one-plugins-official",
  "plugin-creator@anet-one-plugins-official",
  "anet-one-guide@anet-one-plugins-official",
  // 电脑控制和交互视图默认关闭，故 computer-use、visualize 不在此名单内。
  // 该集合必须与 official-plugin-definitions.ts 里标了 defaultEnabled 的插件逐一对应，
  // bootstrap 的「Settings 默认启用集合与 CLI 的官方插件声明一致」单测机械对照两者。
]);

/**
 * 官方市场的远端目录地址取自产品配置 pluginMarketplaceUrl（ANET_ONE_PLUGIN_MARKETPLACE_URL）。
 * 未配置时为空串：官方市场只含随包插件，不向任何远端拉取目录。浏览器端没有 process，同样为空。
 */
export function resolveOfficialPluginMarketplaceSource(
  env: Record<string, string | undefined> = typeof process === "undefined" ? {} : process.env,
): string {
  const url = resolveANetOneProductServices(env).pluginMarketplaceUrl.trim();
  return /^https?:\/\//iu.test(url) ? url : "";
}

export const DEFAULT_PLUGIN_MARKETPLACES: DefaultPluginMarketplace[] = [
  {
    // ANet One 官方唯一市场：随包 seed 分片与远端目录分片（仅在配置了目录地址时）在 Agent storage 内合并。
    // 远端 manifest 的 name 必须与该 canonical id 一致。
    id: ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    source: resolveOfficialPluginMarketplaceSource(),
    name: ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    description: "Official ANet One plugins marketplace: plugins bundled with ANet One.",
    pluginCount: 0,
  },
  {
    id: CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    source: "anthropics/claude-plugins-official",
    name: CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    description:
      "Directory of popular Claude Code extensions including development tools, productivity plugins, and MCP integrations",
    // 只内置官方 catalog 来源，不把远端 manifest 快照打包进仓库；首次刷新前数量未知。
    pluginCount: 0,
  },
];

// 商店「公开」分段只有一个 ANet One 官方市场 id，内置与 CDN 不再拆分身份。
export const PUBLIC_STORE_MARKETPLACE_IDS = [ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID] as const;

export function isPublicStoreMarketplaceId(id: string): boolean {
  return (PUBLIC_STORE_MARKETPLACE_IDS as readonly string[]).includes(id);
}
