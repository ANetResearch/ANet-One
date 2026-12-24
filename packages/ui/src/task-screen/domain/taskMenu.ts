import type { TaskMenuEntry, TaskMenuInput, TaskMenuItemId } from "@/task-screen/contract.js";

/**
 * The items of the task menu (section 2.5.2), in order, for one task. The header menu and the row
 * menu show the same list. An item the task cannot support is absent, never disabled:
 *
 * 1. Pin / Unpin — always (a local mark for tasks of other computers)
 * 2. Rename… — local tasks
 * 3. Mark as unread — Done or Failed tasks
 * 4. Share… — a share service is set up (local tasks)
 * — divider
 * 5. Stop — Working, or a running turn that needs the owner
 * 6. Archive / Unarchive — always
 *    Continue on phone, Move to another computer…, Second opinion — only when their service exists
 * — divider, then items for advanced use (Agent details or Coding tools)
 * 7. Copy task ID — Agent details
 * 8. Open model settings — Agent details, local tasks
 * 9. Restart — Agent details, where offered
 * 10. Show in the file manager, Copy path, Copy task path, Copy log path — Coding tools, local
 *     tasks (the file-manager item is today's, kept with the other path items)
 * 11. View model trajectory — Coding tools, where offered
 */
export function taskMenuOf(input: TaskMenuInput): TaskMenuEntry[] {
  const local = input.place === "local";
  const ended = input.state === "done" || input.state === "failed";
  const first: TaskMenuItemId[] = [input.pinned ? "unpin" : "pin"];
  if (local) first.push("rename");
  if (ended) first.push("markUnread");
  if (local && input.shareAvailable) first.push("share");

  const second: TaskMenuItemId[] = [];
  if (input.state === "working" || input.running === true) second.push("stop");
  second.push(input.archived ? "unarchive" : "archive");
  if (!input.archived) {
    if (input.capabilities.handover) second.push("continueOnPhone");
    if (local && input.capabilities.delegation) second.push("moveToComputer");
    if (input.capabilities.secondOpinion && ended) second.push("secondOpinion");
  }

  const advanced: TaskMenuItemId[] = [];
  if (input.agentDetails) {
    advanced.push("copyTaskId");
    if (local) advanced.push("openModelSettings");
    if (local && input.restartOffered) advanced.push("restart");
  }
  if (input.codingTools && local) {
    advanced.push("revealInFileManager", "copyPath", "copyTaskPath", "copyLogPath");
    if (input.trajectoryOffered) advanced.push("viewModelTrajectory");
  }

  const entries: TaskMenuEntry[] = first.map((id) => ({ kind: "item", id }));
  entries.push({ kind: "divider" });
  for (const id of second) entries.push({ kind: "item", id });
  if (advanced.length > 0) {
    entries.push({ kind: "divider" });
    for (const id of advanced) entries.push({ kind: "item", id });
  }
  return entries;
}

/** The ids of a menu, without dividers (tests and callers that only check presence). */
export function taskMenuItemIds(entries: readonly TaskMenuEntry[]): TaskMenuItemId[] {
  return entries.flatMap((entry) => (entry.kind === "item" ? [entry.id] : []));
}

/** Message id of an item's label. Existing keys keep their key (section 6.10). */
export function taskMenuItemMessageId(id: TaskMenuItemId): string {
  switch (id) {
    case "pin":
      return "taskMenu.pin";
    case "unpin":
      return "taskMenu.unpin";
    case "rename":
      return "taskMenu.rename";
    case "markUnread":
      return "taskMenu.markUnread";
    case "share":
      return "taskMenu.share";
    case "stop":
      return "taskMenu.stop";
    case "archive":
      return "taskMenu.archive";
    case "unarchive":
      return "taskMenu.unarchive";
    case "continueOnPhone":
      return "taskMenu.continueOnPhone";
    case "moveToComputer":
      return "taskMenu.moveToComputer";
    case "secondOpinion":
      return "taskMenu.secondOpinion";
    case "copyTaskId":
      return "taskMenu.copyTaskId";
    case "openModelSettings":
      return "taskMenu.openModelSettings";
    case "restart":
      return "taskList.restart";
    case "revealInFileManager":
      // The label names the platform's file manager; the caller supplies it.
      return "appHeader.copyPath";
    case "copyPath":
      return "appHeader.copyPath";
    case "copyTaskPath":
      return "appHeader.copyTaskPath";
    case "copyLogPath":
      return "appHeader.copyLogPath";
    case "viewModelTrajectory":
      return "taskList.viewModelTrajectory";
  }
}
