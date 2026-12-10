import { useMemo } from "react";
import type { ANetLocalServiceUsage } from "@/anet-services/contract.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { callerKindTextId, shortId } from "@/anet-services/domain/services.js";

/** 最多列出的调用方；其余合计在总数里。 */
const MAX_CALLERS = 20;

/**
 * 最近 24 小时的用量：合计取核心给出的 totals；按调用方列出执行、出错、拒绝与超限次数。
 * 图表由图表模块负责，这里只给数字。usage 为 undefined：尚未读到；null：核心没有按服务的用量，
 * 只显示服务列表给出的调用总数。
 */
export function ANetLocalUsage({
  usage,
  calls24h,
}: {
  usage: ANetLocalServiceUsage | null | undefined;
  calls24h: number;
}) {
  const { intl, locale } = useANetOneIntl();
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const number = (value: number) => format.format(value);
  if (usage === undefined) {
    return (
      <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
        <Spinner className="size-3.5" />
        {intl.formatMessage({ id: "anetServices.loading" })}
      </div>
    );
  }
  if (usage === null) {
    return (
      <div className="flex flex-col gap-1 text-ui-sm" data-testid="anet-local-usage-older">
        <span className="text-foreground">
          {intl.formatMessage({ id: "anetServices.usage.calls24h" }, { count: number(calls24h) })}
        </span>
        <span className="text-foreground-subtle">
          {intl.formatMessage({ id: "anetServices.usage.older" })}
        </span>
      </div>
    );
  }
  if (usage.callers.length === 0) {
    return (
      <p className="text-ui-sm text-foreground-subtle" data-testid="anet-local-usage-empty">
        {intl.formatMessage({ id: "anetServices.usage.empty" })}
      </p>
    );
  }
  const totals = usage.totals;
  return (
    <div className="flex flex-col gap-2" data-testid="anet-local-usage">
      <p className="text-ui-sm text-foreground">
        {intl.formatMessage(
          { id: "anetServices.usage.totals" },
          {
            calls: number(totals.calls),
            failures: number(totals.failures),
            refused: number(totals.refused),
            limited: number(totals.limited),
          },
        )}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-ui-sm">
          <thead className="text-foreground-subtle">
            <tr>
              <th className="py-1 pr-3 font-medium">
                {intl.formatMessage({ id: "anetServices.usage.caller" })}
              </th>
              <th className="py-1 pr-3 text-right font-medium">
                {intl.formatMessage({ id: "anetServices.usage.calls" })}
              </th>
              <th className="py-1 pr-3 text-right font-medium">
                {intl.formatMessage({ id: "anetServices.usage.failures" })}
              </th>
              <th className="py-1 pr-3 text-right font-medium">
                {intl.formatMessage({ id: "anetServices.usage.refused" })}
              </th>
              <th className="py-1 pr-3 text-right font-medium">
                {intl.formatMessage({ id: "anetServices.usage.limited" })}
              </th>
              <th className="py-1 text-right font-medium">
                {intl.formatMessage({ id: "anetServices.usage.avgMs" })}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {usage.callers.slice(0, MAX_CALLERS).map((caller) => {
              const kindId = callerKindTextId(caller.kind);
              const kindText = kindId ? intl.formatMessage({ id: kindId }) : caller.kind;
              const grantText = caller.grant
                ? intl.formatMessage({ id: `anetServices.grants.status.${caller.grant}.short` })
                : null;
              return (
                <tr key={`${caller.kind}:${caller.caller}`}>
                  <td className="py-1 pr-3">
                    <span className="flex min-w-0 flex-col">
                      <span
                        className={`truncate ${caller.name ? "" : "font-mono"}`}
                        title={caller.caller}
                      >
                        {caller.name ||
                          (caller.kind === "local"
                            ? intl.formatMessage({ id: "anetServices.usage.kind.local" })
                            : shortId(caller.caller))}
                      </span>
                      <span className="text-ui-xs text-foreground-subtle">
                        {grantText ? `${kindText} · ${grantText}` : kindText}
                      </span>
                    </span>
                  </td>
                  <td className="py-1 pr-3 text-right tabular-nums">{number(caller.calls)}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{number(caller.failures)}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{number(caller.refused)}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{number(caller.limited)}</td>
                  <td className="py-1 text-right tabular-nums">
                    {caller.avgMs === null ? "—" : number(Math.round(caller.avgMs))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
