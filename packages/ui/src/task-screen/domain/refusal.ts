/**
 * The sentence for a refusal of another computer, instead of the Inbox's code (ia-spec 0.2: a
 * control never shows a raw code). `unknown_project` and `not_responding` (nothing was sent) have
 * sentences of their own; other codes fill the reason of "{computer} did not accept the task:
 * {reason}".
 */
export type RefusalMessage =
  | { readonly kind: "whole"; readonly id: "runOn.refusedProject" | "runOn.notSent" }
  | { readonly kind: "reason"; readonly reasonId: string };

const REASONS: Readonly<Record<string, string>> = {
  delegation_off: "taskScreen.reason.delegationOff",
  one_hop: "taskScreen.reason.oneHop",
  too_many: "taskScreen.reason.tooMany",
  not_supported: "taskScreen.reason.notSupported",
  remote_read_only: "taskScreen.reason.remoteReadOnly",
  unknown_computer: "taskScreen.reason.unknownComputer",
  too_large: "taskScreen.reason.tooLarge",
  unknown_role: "taskScreen.reason.unknownRole",
  not_owner: "taskScreen.reason.notOwner",
  ambiguous_computer: "taskScreen.reason.ambiguousComputer",
  bad_text: "taskScreen.reason.badText",
};

export function refusalMessageOf(reason: string | null | undefined): RefusalMessage {
  if (reason === "unknown_project") return { kind: "whole", id: "runOn.refusedProject" };
  // This Inbox did not reach the computer (its timeout or unreachable): nothing was sent.
  if (reason === "not_responding") return { kind: "whole", id: "runOn.notSent" };
  return { kind: "reason", reasonId: REASONS[reason ?? ""] ?? "taskScreen.reason.other" };
}

/** The localized refusal sentence: `base` is runOn.refused or taskMenu.move.refused. */
export function refusalSentence(
  intl: { formatMessage: (desc: { id: string }, values?: Record<string, string>) => string },
  base: "runOn.refused" | "taskMenu.move.refused",
  computer: string,
  reason: string | null | undefined,
): string {
  const message = refusalMessageOf(reason);
  if (message.kind === "whole") return intl.formatMessage({ id: message.id }, { computer });
  return intl.formatMessage(
    { id: base },
    { computer, reason: intl.formatMessage({ id: message.reasonId }) },
  );
}
