import { useMemo } from "react";
import type { ANetInboxComputerRef } from "@/task-list/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { RequestKind } from "@/task-list/domain/localTasks.js";
import type { RowDetail } from "@/task-list/domain/sidebarView.js";

const KIND_MESSAGE: Record<RequestKind, string> = {
  approval: "tasks.kind.approval",
  question: "tasks.kind.question",
  plan: "tasks.kind.plan",
};

/** The words of task rows and request rows, in the window's language. */
export interface TaskRowText {
  kind(kind: RequestKind): string;
  detail(detail: RowDetail): string | null;
  /** "This computer", or the computer's name. */
  place(computer: Pick<ANetInboxComputerRef, "name"> | null): string;
  noProject(): string;
}

export function useTaskRowText(): TaskRowText {
  const { intl } = useANetOneIntl();
  return useMemo(
    (): TaskRowText => ({
      kind: (kind) => intl.formatMessage({ id: KIND_MESSAGE[kind] }),
      detail: (detail) => {
        if (!detail) return null;
        switch (detail.kind) {
          case "requests":
            return intl.formatMessage({ id: "tasks.detail.requests" }, { n: detail.n });
          case "subtasksWorking":
            return intl.formatMessage({ id: "tasks.detail.subtasksWorking" }, { n: detail.n });
          case "step":
            return intl.formatMessage({ id: "tasks.detail.step" }, { i: detail.i, n: detail.n });
          case "canContinue":
            return intl.formatMessage({ id: "tasks.detail.canContinue" });
        }
      },
      place: (computer) =>
        computer ? computer.name : intl.formatMessage({ id: "tasks.place.thisComputer" }),
      noProject: () => intl.formatMessage({ id: "tasks.noProject" }),
    }),
    [intl],
  );
}
