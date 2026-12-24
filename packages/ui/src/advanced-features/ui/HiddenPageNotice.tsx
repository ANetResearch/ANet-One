import { Info } from "lucide-react";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * The line shown at the top of Settings > Advanced features when a Settings intent or a search hit
 * asked for a page that its switch hides (ia-spec 2.9.2): "Turn on {switch} to show {page}."
 */
export function HiddenPageNotice({
  switchTitle,
  pageTitle,
}: {
  readonly switchTitle: string;
  readonly pageTitle: string;
}) {
  const { intl } = useANetOneIntl();
  return (
    <p
      role="status"
      data-testid="advanced-features-reveal"
      className="flex items-start gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-ui-base text-foreground"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
      <span>
        {intl.formatMessage({ id: "advanced.reveal" }, { switch: switchTitle, page: pageTitle })}
      </span>
    </p>
  );
}
