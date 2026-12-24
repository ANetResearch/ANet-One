/**
 * What the local Inbox offers ANet One, read from its status (contract version and features).
 * Contract 1.3 (Inbox 0.4.0) adds ANet One's registration, copies of sessions, work started on
 * devices, delegation and desktop presence; an Inbox with contract 1.2 (0.3.x) offers none of it,
 * and ANet One then behaves as 4.9.1.
 */

export interface ANetInboxOneCapability {
  /** Contract 1.3 or later: the local interface for ANet One exists. */
  readonly one: boolean;
  readonly live: boolean;
  readonly presence: boolean;
  readonly start: boolean;
  readonly delegate: boolean;
}

export const NO_ONE_CAPABILITY: ANetInboxOneCapability = {
  one: false,
  live: false,
  presence: false,
  start: false,
  delegate: false,
};

function atLeast(contract: string, major: number, minor: number): boolean {
  const [a, b] = contract.split(".").map((part) => Number.parseInt(part, 10));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return a! > major || (a === major && b! >= minor);
}

export function oneCapabilityOf(identity: {
  readonly contract?: string | null;
  readonly features?: readonly string[] | null;
}): ANetInboxOneCapability {
  const contract = identity.contract ?? "";
  if (!contract || !atLeast(contract, 1, 3)) return NO_ONE_CAPABILITY;
  const features = new Set(identity.features ?? []);
  return {
    one: true,
    live: features.has("live"),
    presence: features.has("presence"),
    start: features.has("start"),
    delegate: features.has("delegate"),
  };
}
