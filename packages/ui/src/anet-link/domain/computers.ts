import {
  readInboxJoinText,
  type ANetInboxComputer,
  type ANetInboxJoinTextProblem,
} from "@anet-one/services";

/** The Inbox's rules for an AID and a computer's name, for the forms of this page. */
export { cleanInboxName, isComputerNameValid, isInboxAid } from "@anet-one/services";

/**
 * Other computers (pure functions; specs/anet-inbox-link.md, "Other computers"): the installation
 * of ANet Inbox on another computer, the pairing text it shows, and the list of computers this
 * computer has joined.
 */

/** The ANet Inbox release whose installation the page describes: the first with other computers. */
export const ANET_INBOX_REMOTE_RELEASE = "0.3.1";

const RELEASE_URL = `https://github.com/ANetResearch/ANet-Inbox/releases/download/v${ANET_INBOX_REMOTE_RELEASE}`;

/**
 * Installation on a Linux computer without ANet One, as ANet Inbox's documentation gives it: the
 * script and the release's checksums are downloaded, the script is checked against them and read,
 * then run. The script verifies the program it downloads against the same checksums.
 */
export const ANET_INBOX_DOWNLOAD_COMMANDS: readonly string[] = [
  `curl -fLO ${RELEASE_URL}/install.sh`,
  `curl -fLO ${RELEASE_URL}/SHA256SUMS`,
  "sha256sum --check --ignore-missing SHA256SUMS",
  "less install.sh",
  "sh install.sh",
];

/** After the installation: the capabilities on the node, then the service at login. */
export const ANET_INBOX_SETUP_COMMANDS: readonly string[] = [
  "anet-inbox install",
  "systemctl --user daemon-reload && systemctl --user enable --now anet-inbox",
];

/** Opens a pairing window on the other computer and prints the pairing text. */
export const ANET_INBOX_PAIR_COMMAND = "anet-inbox pair";

export type ANetJoinTextView =
  | { readonly kind: "empty" }
  | { readonly kind: "problem"; readonly problem: ANetInboxJoinTextProblem }
  | {
      readonly kind: "ready";
      readonly aid: string;
      readonly name: string | null;
      /** Seconds until the pairing window closes; null when the text names no end. */
      readonly remainingSeconds: number | null;
      /** The computer this computer already belongs to with the same AID. */
      readonly already: ANetInboxComputer | null;
    };

/** What the owner confirms before joining: the computer's name and AID, and how long the text is valid. */
export function joinTextViewOf(
  text: string,
  context: {
    readonly nowSeconds: number;
    readonly ownAid: string | null;
    readonly computers: readonly ANetInboxComputer[];
  },
): ANetJoinTextView {
  if (text.trim() === "") return { kind: "empty" };
  const read = readInboxJoinText(text, { nowSeconds: context.nowSeconds, ownAid: context.ownAid });
  if (!read.ok) return { kind: "problem", problem: read.problem };
  return {
    kind: "ready",
    aid: read.aid,
    name: read.name,
    remainingSeconds: read.expires === null ? null : Math.max(0, read.expires - context.nowSeconds),
    already: context.computers.find((computer) => computer.aid === read.aid) ?? null,
  };
}

/** The owner's computers first, then other people's; by name within each group. */
export function sortComputersForDisplay(
  computers: readonly ANetInboxComputer[],
): ANetInboxComputer[] {
  return [...computers].sort(
    (a, b) =>
      Number(a.peer) - Number(b.peer) || a.name.localeCompare(b.name) || a.aid.localeCompare(b.aid),
  );
}

/** Refusal reasons the page explains in words; others are shown with their code. */
const KNOWN_REFUSALS = new Set([
  "bad_pair",
  "bad_aid",
  "no_window",
  "node_unavailable",
  "node_refused",
  "timeout",
  "unreachable",
  "refused",
  "unknown_request",
  "unsupported",
  "remote_read_only",
]);

/** The message key that explains why ANet Inbox refused an action on another computer. */
export function computerRefusalMessageId(reason: string | null): string {
  return reason && KNOWN_REFUSALS.has(reason)
    ? `anetLink.computers.refusal.${reason}`
    : "anetLink.computers.refusal.other";
}
