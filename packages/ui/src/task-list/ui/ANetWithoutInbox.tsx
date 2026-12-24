import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * The ANet view where this computer has no ANet Inbox service (2.1, 2.8.4): one sentence, so that the
 * ANet entry, which is always present, never leads to an empty view or back to the task screen. On
 * Windows ANet is not offered yet. The setup action of the ANet page takes this place once its
 * setup states render without a service.
 */
export function ANetWithoutInbox({ windows }: { windows: boolean }) {
  const { intl } = useANetOneIntl();
  return (
    <div
      className="mx-auto flex w-full max-w-[720px] flex-col gap-2 px-4 py-6"
      data-testid="anet-without-inbox"
    >
      <h1 className="text-ui-xl font-semibold text-foreground">
        {intl.formatMessage({ id: "tasks.anet" })}
      </h1>
      <p className="text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: windows ? "tasks.anet.page.windows" : "tasks.anet.page.setup" })}
      </p>
    </div>
  );
}
