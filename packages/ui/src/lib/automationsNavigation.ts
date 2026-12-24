/**
 * Requests to open the Automations view (`workspaceMainView === "automations"`). Automations left
 * the Settings list (ia-spec 2.9.2): a Settings intent for the old page `automations` opens this
 * view instead. The window that shows the workspace listens and navigates; the request never
 * creates or changes an automation.
 */
const OPEN_AUTOMATIONS_EVENT = "anet-one:open-automations";

export function requestAutomationsOpen(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_AUTOMATIONS_EVENT));
}

export function addAutomationsOpenListener(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleOpen = () => listener();
  window.addEventListener(OPEN_AUTOMATIONS_EVENT, handleOpen);
  return () => window.removeEventListener(OPEN_AUTOMATIONS_EVENT, handleOpen);
}
