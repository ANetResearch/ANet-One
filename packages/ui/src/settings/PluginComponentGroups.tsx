import type { ANetOnePluginComponentKind } from "@anet-one/shared";
import { cn } from "@/components/lib/utils.js";
import { Badge } from "@/components/ui/badge.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/** 详情中单个组件项：名称（mono）+ 可选描述（次行）。 */
export interface PluginComponentDisplayItem {
  name: string;
  description?: string;
}

/** 一组同类组件：类型 + 权威数量 + 可展示的名称/描述列表。 */
export interface PluginComponentDisplayGroup {
  kind: ANetOnePluginComponentKind;
  /** 权威数量：优先取协议计数，缺失时取 items.length。 */
  count: number;
  items: PluginComponentDisplayItem[];
}

/** 组件分组徽标：品牌标准不按功能着色，各类组件共用中性底色，由文字区分。 */
const COMPONENT_BADGE_STYLES: Record<ANetOnePluginComponentKind, string> = {
  agent: "bg-surface-hover text-foreground-subtle",
  command: "bg-surface-hover text-foreground-subtle",
  skill: "bg-surface-hover text-foreground-subtle",
  hook: "bg-surface-hover text-foreground-subtle",
  mcp: "bg-surface-hover text-foreground-subtle",
};

const COMPONENT_LABEL_IDS: Record<ANetOnePluginComponentKind, string> = {
  agent: "settings.plugins.detail.component.agent",
  command: "settings.plugins.detail.component.command",
  skill: "settings.plugins.detail.component.skill",
  hook: "settings.plugins.detail.component.hook",
  mcp: "settings.plugins.detail.component.mcp",
};

/**
 * 共享的「组件分组 + 名称—描述两行体」渲染，供 marketplace 详情视图与已安装详情弹窗共用，
 * 保证两处呈现一致。每个组件项：首行 mono 名称，次行截断描述（无描述时只显示名称）。
 */
export function PluginComponentGroups({
  groups,
  className,
}: {
  groups: PluginComponentDisplayGroup[];
  className?: string;
}) {
  const { intl } = useANetOneIntl();
  return (
    <div className={cn("space-y-3", className)}>
      {groups.map((group) => (
        <div key={group.kind} className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                "rounded-md border-transparent px-1.5 font-medium",
                COMPONENT_BADGE_STYLES[group.kind],
              )}
            >
              {intl.formatMessage({ id: COMPONENT_LABEL_IDS[group.kind] })}
            </Badge>
            <span className="text-ui-xs text-foreground-subtle">
              {intl.formatMessage(
                { id: "settings.plugins.detail.items" },
                { count: String(group.count) },
              )}
            </span>
          </div>
          {group.items.length > 0 ? (
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.name} className="min-w-0 rounded-md bg-surface px-2 py-1.5">
                  <div className="truncate font-mono text-ui-xs text-foreground">{item.name}</div>
                  {item.description ? (
                    <div className="mt-0.5 line-clamp-2 text-ui-xs leading-snug text-foreground-subtle">
                      {item.description}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  );
}
