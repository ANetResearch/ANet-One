import { useState, type ReactNode } from "react";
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
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

/** The Undo of a toast after Archive lasts 8 s (ia-spec 2.5.2, item 6). */
export const ARCHIVE_UNDO_MS = 8_000;

/**
 * Archive from the header's task menu (ia-spec 2.5.2, item 6): the task is archived at once and a
 * toast offers Undo for 8 s; a confirmation is asked only when the task's Git repository has
 * uncommitted changes.
 */
export function useHeaderTaskArchive({
  archive,
  unarchive,
  hasUncommittedChanges,
}: {
  archive: () => Promise<void>;
  unarchive: () => Promise<void>;
  hasUncommittedChanges: boolean;
}): { readonly request: () => void; readonly dialog: ReactNode } {
  const { intl } = useANetOneIntl();
  const [confirming, setConfirming] = useState(false);

  const run = () => {
    void archive()
      .then(() => {
        toast(intl.formatMessage({ id: "taskMenu.archived" }), {
          durationMs: ARCHIVE_UNDO_MS,
          actionLabel: intl.formatMessage({ id: "taskMenu.undo" }),
          onAction: () => {
            void unarchive().catch((error: unknown) => {
              logger.error("[task-menu] 撤销归档失败", { error });
              toast(intl.formatMessage({ id: "taskList.archiveFailed" }));
            });
          },
        });
      })
      .catch((error: unknown) => {
        logger.error("[task-menu] 归档失败", { error });
        toast(intl.formatMessage({ id: "taskList.archiveFailed" }));
      });
  };

  const request = () => {
    if (hasUncommittedChanges) setConfirming(true);
    else run();
  };

  const dialog = (
    <AlertDialog open={confirming} onOpenChange={setConfirming}>
      <AlertDialogContent data-testid="task-archive-confirm">
        <AlertDialogHeader>
          <AlertDialogTitle>{intl.formatMessage({ id: "taskMenu.archive" })}</AlertDialogTitle>
          <AlertDialogDescription>
            {intl.formatMessage({ id: "taskMenu.archiveConfirm" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{intl.formatMessage({ id: "common.cancel" })}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              setConfirming(false);
              run();
            }}
          >
            {intl.formatMessage({ id: "taskMenu.archive" })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { request, dialog };
}
