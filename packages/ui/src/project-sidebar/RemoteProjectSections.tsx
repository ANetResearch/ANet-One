import { useLayoutEffect, useMemo, useState } from "react";
import {
  RemoteTaskRow,
  projectSectionsOf,
  useTaskRowText,
  type RemoteTaskEntry,
} from "@/task-list/index.js";

/**
 * The tasks of the owner's other computers in the Project view with All computers (2.3.1): one
 * section per project, "No project" last, each row naming its computer on the place line. Rows open
 * their task in the main area, as in the State view.
 */
export function RemoteProjectSections({
  entries,
  showPlace,
  onOpen,
  activeKey,
}: {
  entries: readonly RemoteTaskEntry[];
  showPlace: boolean;
  onOpen?: (entry: RemoteTaskEntry) => void;
  activeKey: string | null;
}) {
  const text = useTaskRowText();
  const [nowMs, setNowMs] = useState(() => Date.now());
  // Relative times follow the clock once a minute.
  useLayoutEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const sections = useMemo(() => projectSectionsOf(entries), [entries]);
  if (sections.length === 0) return null;
  return (
    <div className="flex flex-col gap-3 px-2" data-testid="task-list-remote-projects">
      {sections.map((section) => (
        <section
          key={section.project ?? ""}
          data-testid="task-list-remote-project"
          data-project={section.project ?? ""}
        >
          <h3 className="truncate px-2.5 py-1 text-ui-base font-medium text-foreground-subtlest">
            {section.project ?? text.noProject()}
          </h3>
          {section.entries.map((entry) => (
            <RemoteTaskRow
              key={entry.key}
              entry={entry}
              // The section names the project; the place line names the computer.
              showPlace={showPlace}
              nowMs={nowMs}
              active={activeKey === entry.key}
              onOpen={(next) => onOpen?.(next)}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
