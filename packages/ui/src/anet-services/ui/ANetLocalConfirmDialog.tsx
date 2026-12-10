import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { confirmationTextOf, type ANetLocalConfirmation } from "@/anet-services/domain/services.js";
import { useMessageText } from "@/anet-services/ui/feedback.js";

/** 扩大范围、撤销授权、停止正在运行的模型之前的确认：用一句话说明后果。 */
export function ANetLocalConfirmDialog({
  confirmation,
  onCancel,
  onConfirm,
}: {
  confirmation: ANetLocalConfirmation | null;
  onCancel: () => void;
  onConfirm: (confirmation: ANetLocalConfirmation) => void;
}) {
  const { intl } = useANetOneIntl();
  const text = useMessageText();
  const copy = confirmation ? confirmationTextOf(confirmation) : null;
  return (
    <AlertDialog open={confirmation !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent data-testid="anet-local-confirm">
        {copy && confirmation ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{text(copy.title)}</AlertDialogTitle>
              <AlertDialogDescription>{text(copy.consequence)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {intl.formatMessage({ id: "anetServices.confirm.cancel" })}
              </AlertDialogCancel>
              <AlertDialogAction
                data-testid="anet-local-confirm-action"
                onClick={() => onConfirm(confirmation)}
              >
                {text(copy.action)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}
