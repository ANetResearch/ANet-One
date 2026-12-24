import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetAcceptWorkController } from "@/anet-link/app/useANetAcceptWork.js";

/**
 * "Accept work from agents on <computer>" in a computer's row (decision D4). Shown only for the
 * owner's own computers that the Inbox knows; read-only on the phone.
 */
export function ANetAcceptWorkSwitch({
  aid,
  name,
  controller,
  readOnly,
}: {
  aid: string;
  name: string;
  controller: ANetAcceptWorkController;
  readOnly: boolean;
}) {
  const { intl } = useANetOneIntl();
  const computer = controller.of(aid);
  if (!computer) return null;
  const label = intl.formatMessage({ id: "anetLink.computers.acceptWork" }, { name });
  const change = async (accept: boolean) => {
    const outcome = await controller.set(aid, accept);
    if (outcome === "done") return;
    toast(
      intl.formatMessage({
        id:
          outcome === "offline"
            ? "anetLink.computers.offline"
            : "anetLink.computers.acceptWorkFailed",
      }),
    );
  };
  return (
    <label
      className="flex min-w-0 items-center justify-between gap-3 text-ui-sm text-foreground"
      data-testid="anet-computer-accept-work"
    >
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{label}</span>
        <span className="text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.computers.acceptWorkHint" })}
        </span>
      </span>
      <Switch
        size="sm"
        aria-label={label}
        checked={computer.acceptsWork}
        disabled={readOnly || controller.saving(aid)}
        onCheckedChange={(accept) => void change(accept)}
      />
    </label>
  );
}
