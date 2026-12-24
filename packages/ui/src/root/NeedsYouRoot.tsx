import { useMemo, type ReactNode } from "react";
import { useOptionalProjectDirectory } from "@/project-sidebar/index.js";
import {
  ANetTaskSourcesProvider,
  NeedsYouProvider,
  type NeedsYouLocalSource,
} from "@/task-list/index.js";

const EMPTY_LOCAL: readonly NeedsYouLocalSource[] = [];

/**
 * The window's task sources and Needs you count (2.4), mounted once below the project directory:
 * the local tasks come from the directory, the Inbox requests and the tasks of other computers
 * from the Inbox. The sidebar, the Needs you view, the narrow-window bar and the Dock read the
 * same count.
 */
export function NeedsYouRoot({ children }: { children: ReactNode }) {
  const directory = useOptionalProjectDirectory();
  const tree = directory?.tree;
  const local = useMemo<readonly NeedsYouLocalSource[]>(() => {
    if (!tree) return EMPTY_LOCAL;
    const names = new Map(
      tree.projects.map((project) => [`${project.hostId}::${project.id}`, project.name]),
    );
    return tree.tasks.map((task) => ({
      task,
      project: task.projectId ? (names.get(`${task.hostId}::${task.projectId}`) ?? null) : null,
    }));
  }, [tree]);
  return (
    <ANetTaskSourcesProvider>
      <NeedsYouProvider local={local}>{children}</NeedsYouProvider>
    </ANetTaskSourcesProvider>
  );
}
