import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ServiceEntry } from "@/service-hub/contract.js";

/** 服务目录：每项服务一张卡片，打开后占用整个主视图。 */
export function ServiceHubPage({ entries }: { entries: readonly ServiceEntry[] }) {
  const { intl } = useANetOneIntl();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = entries.find((entry) => entry.id === openId);
  if (open)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpenId(null)}
            aria-label={intl.formatMessage({ id: "serviceHub.back" })}
            data-testid="service-hub-back"
          >
            <ChevronLeft />
          </Button>
          <h1 className="text-ui-xl font-semibold">{intl.formatMessage({ id: open.titleId })}</h1>
        </div>
        {open.render()}
      </div>
    );
  return (
    <div className="flex flex-col gap-4" data-testid="service-hub">
      <div className="flex flex-col gap-1">
        <h1 className="text-ui-xl font-semibold">
          {intl.formatMessage({ id: "serviceHub.title" })}
        </h1>
        <p className="text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "serviceHub.description" })}
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              className="flex h-full w-full flex-col items-start gap-2 rounded-[10px] border border-border bg-card p-4 text-left transition-colors hover:border-border-hover hover:bg-surface-hover focus-visible:border-ring focus-visible:outline-none"
              onClick={() => setOpenId(entry.id)}
              data-testid={`service-hub-${entry.id}`}
            >
              <entry.icon className="size-5 text-foreground" aria-hidden="true" />
              <span className="text-ui-base font-semibold text-foreground">
                {intl.formatMessage({ id: entry.titleId })}
              </span>
              <span className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: entry.descriptionId })}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
