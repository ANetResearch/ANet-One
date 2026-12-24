/**
 * A Coding tools choice made in this window before the one-time migration has written
 * `advancedFeatures` (⇧⌘U, the profile menu, or the introduction of an existing installation). The
 * migration applies it to the switches it writes, so that the choice is kept and rules A and C are
 * still evaluated; nothing else reads it. It lives in this window's memory only: a window that
 * closes before the migration has written loses it, as a store-only change did before.
 */
let pendingCodingTools: boolean | null = null;

/** Records the choice; a later choice replaces an earlier one. */
export function setPendingCodingToolsChoice(codingTools: boolean): void {
  pendingCodingTools = codingTools;
}

/** The pending choice, or null when none was made. */
export function readPendingCodingToolsChoice(): boolean | null {
  return pendingCodingTools;
}

/** The migration has written the switches; the choice is part of them now. */
export function clearPendingCodingToolsChoice(): void {
  pendingCodingTools = null;
}
