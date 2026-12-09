import {
  DEFAULT_FEEDBACK_TICKET_FRAMEWORK,
  type ANetOneProvider,
  type FeedbackTicketFramework,
} from "@anet-one/shared";

export function inferFeedbackFrameworkFromAgentProvider(
  _provider: ANetOneProvider | null | undefined,
): FeedbackTicketFramework {
  return DEFAULT_FEEDBACK_TICKET_FRAMEWORK;
}
