/**
 * Whether the privacy confirmation before publishing is satisfied. When Settings > Security and
 * control turns the confirmation off, publishing does not wait for it (docs/anet/control.rst).
 */
export function isShareDisclosureSatisfied(
  accepted: boolean,
  confirmationRequired: boolean,
): boolean {
  return accepted || !confirmationRequired;
}
