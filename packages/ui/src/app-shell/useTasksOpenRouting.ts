import { useEffect, useRef, useState } from "react";
import {
  addANetTasksOpenListener,
  useANetPageFocus,
  useANetTasksTarget,
} from "@/anet-link/index.js";
import { tasksOpenDestinationOf, type NeedsYouRow } from "@/task-list/index.js";

/**
 * The Shell's answer to requests to open the tasks (requestANetTasksOpen, and
 * requestANetRequestOpen of a notification's click): a task named by a link or a row opens its
 * detail; a notification's request opens its task when a task of the list claims it, else Needs you
 * with that request's card selected; nothing named opens Needs you (2.4.1, 5.1). The pending target
 * and focus are read once the request has rendered.
 */
export function useTasksOpenRouting({
  rows,
  hasService,
  onOpenTaskDetail,
  onOpenNeedsYou,
}: {
  rows: readonly NeedsYouRow[];
  hasService: boolean;
  onOpenTaskDetail(): void;
  /** highlight: the key of the Needs you card to select, or null. */
  onOpenNeedsYou(highlight: string | null): void;
}): void {
  const [target] = useANetTasksTarget();
  const [focus, clearFocus] = useANetPageFocus();
  const [request, setRequest] = useState(0);
  const handled = useRef(0);
  useEffect(() => addANetTasksOpenListener(() => setRequest((current) => current + 1)), []);
  const latest = useRef({
    target,
    focus,
    clearFocus,
    rows,
    hasService,
    onOpenTaskDetail,
    onOpenNeedsYou,
  });
  useEffect(() => {
    latest.current = {
      target,
      focus,
      clearFocus,
      rows,
      hasService,
      onOpenTaskDetail,
      onOpenNeedsYou,
    };
  });
  useEffect(() => {
    if (request === handled.current) return;
    handled.current = request;
    const current = latest.current;
    const destination = tasksOpenDestinationOf({
      hasTarget: current.target !== null,
      focus: current.focus,
      rows: current.rows,
      hasService: current.hasService,
    });
    if (destination.view === "anet-tasks") {
      current.onOpenTaskDetail();
      return;
    }
    // Needs you does not read the focus; it is handled here so that it cannot later select a row
    // of the task detail instead.
    if (destination.consumedFocus) current.clearFocus();
    current.onOpenNeedsYou(destination.highlight);
  }, [request]);
}
