// Platform region: texts the bootstrap package records into a session's model context — session
// goal state reminders and the tool result of a permission the user denied.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built.
import { definePrompt } from "../../registry.js";

const SESSION_FACADE = "apps/anet-one-cli/packages/bootstrap/src/app/session-facade.ts";

export const PLATFORM_REMINDER_GOAL_PAUSED_PROMPT = definePrompt({
  id: "reminder.goal.paused",
  title: "Session goal paused",
  component: "reminders",
  usedIn: [SESSION_FACADE],
  description: "Reminder recorded in the session when the user pauses the active session goal.",
  defaultText:
    "The active session goal is paused. Do not continue pursuing it unless the user resumes or replaces the goal.",
});

export const PLATFORM_REMINDER_GOAL_RESUMED_PROMPT = definePrompt({
  id: "reminder.goal.resumed",
  title: "Session goal resumed",
  component: "reminders",
  usedIn: [SESSION_FACADE],
  description: "Reminder recorded in the session when the user resumes a paused session goal.",
  defaultText: "The session goal is active again and will be pursued.",
});

export const PLATFORM_REMINDER_GOAL_CLEARED_PROMPT = definePrompt({
  id: "reminder.goal.cleared",
  title: "Session goal cleared",
  component: "reminders",
  usedIn: [SESSION_FACADE],
  description: "Reminder recorded in the session when the user clears the session goal.",
  defaultText:
    "The session goal has been cleared. Do not continue pursuing any previous goal unless the user sets a new goal.",
});

/**
 * A user's denial must tell the model that the tool did not run and that it has to wait for the
 * user's next instruction; the text is also the provider-visible tool_result content. Without it
 * the runtime falls back to a generic `Permission denied for <tool>`, which does not stop the model
 * from trying a way around the denial.
 */
export const PLATFORM_PERMISSION_DENIED_PROMPT = definePrompt({
  id: "permission.denied-by-user",
  title: "Permission denied by the user",
  component: "tools",
  usedIn: [
    "apps/anet-one-cli/packages/bootstrap/src/permission-options.ts",
    "apps/anet-one-cli/packages/bootstrap/src/anet-one-protocol/interaction-broker.ts",
  ],
  description:
    "Tool result sent to the model when the user denies a permission request for a tool call.",
  defaultText:
    "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.",
});

export const PLATFORM_PERMISSION_DENIED_FEEDBACK_PROMPT = definePrompt({
  id: "permission.denied-by-user.feedback",
  title: "Permission denied with user feedback",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/permission-options.ts"],
  description:
    "Tool result sent when the user denies a permission request and types an instruction; denial is the text of permission.denied-by-user and feedback the user's words.",
  placeholders: ["denial", "feedback"],
  defaultText: "{{denial}} To tell you how to proceed, the user said:\n{{feedback}}",
});
