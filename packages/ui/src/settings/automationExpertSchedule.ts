import type { ANetOneAutomationScheduleRule } from "@anet-one/shared";
import {
  isSessionCreatedAutomation,
  parseCronToBuilder,
  type CronFrequency,
} from "@/settings/automationFormat.js";

/**
 * Plain schedules (ia-spec 2.10.2): the frequencies offered while Settings > Advanced features >
 * Automation details is off. Monthly and custom repeats, cron expressions and schedules created by
 * agents need the switch.
 */
export const PLAIN_AUTOMATION_FREQUENCIES: readonly CronFrequency[] = [
  "hourly",
  "daily",
  "weekdays",
  "weekly",
];

const PLAIN_RULE_UNITS: ReadonlySet<ANetOneAutomationScheduleRule["unit"]> = new Set([
  "hourly",
  "daily",
  "weekly",
]);

interface AutomationScheduleLike {
  readonly cronExpr: string;
  readonly scheduleRule?: ANetOneAutomationScheduleRule;
  readonly targetTaskId?: string;
}

/** The schedule was created by an agent inside a task (the automation reports back to that task). */
export function isAgentCreatedAutomation(automation: AutomationScheduleLike): boolean {
  return isSessionCreatedAutomation(automation);
}

/** The schedule is not one of the plain frequencies: a custom repeat or a cron expression. */
export function hasCustomCronSchedule(automation: AutomationScheduleLike): boolean {
  const rule = automation.scheduleRule;
  if (rule) return rule.interval !== 1 || !PLAIN_RULE_UNITS.has(rule.unit);
  return !PLAIN_AUTOMATION_FREQUENCIES.includes(parseCronToBuilder(automation.cronExpr).frequency);
}

/** Rule A of the migration and the gate of the list: an agent-created or custom cron schedule. */
export function isExpertAutomation(automation: AutomationScheduleLike): boolean {
  return isAgentCreatedAutomation(automation) || hasCustomCronSchedule(automation);
}
