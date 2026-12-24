/**
 * One action for "Toggle coding tools" (ia-spec 2.10, ⇧⌘U): the keyboard shortcut and the
 * application menu item (whose accelerator takes the key before the window sees it) run the same
 * handler. The introduction registers it: while the introduction is open the action flips the
 * selected card; otherwise it writes Coding tools through useSetCodingTools.
 */

type CodingToolsToggle = () => void;

let current: CodingToolsToggle | null = null;

/** Registers the handler; the returned function removes it (only if it is still the current one). */
export function registerCodingToolsToggle(handler: CodingToolsToggle): () => void {
  current = handler;
  return () => {
    if (current === handler) current = null;
  };
}

/** Runs the registered handler. False when none is registered. */
export function runCodingToolsToggle(): boolean {
  if (!current) return false;
  current();
  return true;
}
