import type { ProjectSidebarView } from "@/project-sidebar/contract.js";
import { migrateSidebarView } from "@/advanced-features/index.js";
import { getSafeLocalStorage } from "@/lib/browserEnvironment.js";

/**
 * The stored view of the task list, migrated on read (5.1): `projects` stays; `grouped` stays (the
 * sidebar shows State instead once it knows that no task group exists, effectiveViewOf);
 * `timeline`, `unread` and an absent value become `state`. The older key of the sidebar
 * (`organizeBy`) is read only when the current one holds no view.
 */
export function readProjectSidebarView(
  storage: Pick<Storage, "getItem"> | null = getSafeLocalStorage(),
): ProjectSidebarView {
  const read = (key: string): Record<string, unknown> => {
    try {
      return JSON.parse(storage?.getItem(key) ?? "null") ?? {};
    } catch {
      return {};
    }
  };
  const current = read("anet-one-project-sidebar-preferences").view;
  if (typeof current === "string" && current !== "") return parseProjectSidebarView(current);
  const legacy = read("anet-one-sidebar-task-preferences").organizeBy;
  return legacy === "grouped" ? "grouped" : "state";
}

/** A stored or received view value as a view of this release (5.1); grouped is kept. */
export function parseProjectSidebarView(value: unknown): ProjectSidebarView {
  return migrateSidebarView(value, true);
}
