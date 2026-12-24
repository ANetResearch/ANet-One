import { ArrowDown, ArrowUp, Monitor, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import type {
  ANetInboxRouting,
  ANetInboxRoutingAgentRule,
  ANetRoutingClass,
  IANetInboxService,
} from "@/anet-link/contract.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useANetRouting } from "@/anet-link/app/useANetRouting.js";
import { ChoiceField, Group, NumberField, SwitchRow } from "@/anet-link/ui/ANetRoutingFields.js";
import {
  addAgentRule,
  isAppRouted,
  isRoutingChanged,
  MAX_AGENT_RULES,
  moveAgentRule,
  removeAgentRule,
  replaceAgentRule,
  ROUTING_APPS,
  ROUTING_CLASSES,
  routingProblemsOf,
} from "@/anet-link/domain/routing.js";

type Edit = (update: (draft: ANetInboxRouting) => ANetInboxRouting) => void;

const SWITCHES = ["decisions", "lifecycle", "progress", "conversation"] as const;

function ClassesGroup({
  draft,
  edit,
  readOnly,
}: {
  draft: ANetInboxRouting;
  edit: Edit;
  readOnly: boolean;
}) {
  const { intl } = useANetOneIntl();
  return (
    <Group
      title={intl.formatMessage({ id: "anetLink.routing.classes.title" })}
      description={intl.formatMessage({ id: "anetLink.routing.classes.description" })}
      testId="anet-routing-classes"
    >
      {ROUTING_CLASSES.map((cls) => (
        <div key={cls} className="flex flex-col gap-1 py-2">
          <span className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: `anetLink.routing.class.${cls}` })}
          </span>
          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {SWITCHES.map((name) => (
              <SwitchRow
                key={name}
                label={intl.formatMessage({ id: `anetLink.routing.switch.${name}` })}
                checked={draft.classes[cls][name]}
                disabled={readOnly}
                testId={`anet-routing-${cls}-${name}`}
                onChange={(checked) =>
                  edit((current) => ({
                    ...current,
                    classes: {
                      ...current.classes,
                      [cls]: { ...current.classes[cls], [name]: checked },
                    },
                  }))
                }
              />
            ))}
          </div>
        </div>
      ))}
      {draft.deviceOverrides > 0 ? (
        <p className="py-2 text-ui-sm text-foreground-subtle">
          {intl.formatMessage(
            { id: "anetLink.routing.classes.overrides" },
            { count: draft.deviceOverrides },
          )}
        </p>
      ) : null}
    </Group>
  );
}

function QuietGroup({
  draft,
  edit,
  readOnly,
}: {
  draft: ANetInboxRouting;
  edit: Edit;
  readOnly: boolean;
}) {
  const { intl } = useANetOneIntl();
  const update = (
    cls: ANetRoutingClass,
    change: Partial<ANetInboxRouting["quiet"][ANetRoutingClass]>,
  ) =>
    edit((current) => ({
      ...current,
      quiet: { ...current.quiet, [cls]: { ...current.quiet[cls], ...change } },
    }));
  return (
    <Group
      title={intl.formatMessage({ id: "anetLink.routing.quiet.title" })}
      description={intl.formatMessage({ id: "anetLink.routing.quiet.description" })}
      testId="anet-routing-quiet"
    >
      {ROUTING_CLASSES.map((cls) => {
        const quiet = draft.quiet[cls];
        return (
          <div key={cls} className="flex flex-col gap-2 py-2">
            <SwitchRow
              label={intl.formatMessage({ id: `anetLink.routing.class.${cls}` })}
              checked={quiet.on}
              disabled={readOnly}
              testId={`anet-routing-quiet-${cls}`}
              onChange={(on) => update(cls, { on })}
            />
            {quiet.on ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <span className="text-ui-xs text-foreground-subtle">
                    {intl.formatMessage({ id: "anetLink.routing.quiet.from" })}
                  </span>
                  <Input
                    type="time"
                    value={quiet.from}
                    disabled={readOnly}
                    aria-label={intl.formatMessage({ id: "anetLink.routing.quiet.from" })}
                    onChange={(event) => update(cls, { from: event.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-ui-xs text-foreground-subtle">
                    {intl.formatMessage({ id: "anetLink.routing.quiet.to" })}
                  </span>
                  <Input
                    type="time"
                    value={quiet.to}
                    disabled={readOnly}
                    aria-label={intl.formatMessage({ id: "anetLink.routing.quiet.to" })}
                    onChange={(event) => update(cls, { to: event.target.value })}
                  />
                </div>
                <ChoiceField
                  label={intl.formatMessage({ id: "anetLink.routing.quiet.asks" })}
                  value={quiet.asks}
                  disabled={readOnly}
                  options={(["hold", "quiet", "deliver"] as const).map((value) => ({
                    value,
                    label: intl.formatMessage({ id: `anetLink.routing.quiet.asks.${value}` }),
                  }))}
                  onChange={(asks) => update(cls, { asks })}
                />
              </div>
            ) : null}
          </div>
        );
      })}
    </Group>
  );
}

function AgentRuleRow({
  rule,
  index,
  count,
  invalid,
  readOnly,
  edit,
}: {
  rule: ANetInboxRoutingAgentRule;
  index: number;
  count: number;
  invalid: boolean;
  readOnly: boolean;
  edit: Edit;
}) {
  const { intl } = useANetOneIntl();
  const id = useId();
  const change = (patch: Partial<ANetInboxRoutingAgentRule>) =>
    edit((current) => ({ ...current, agents: replaceAgentRule(current.agents, index, patch) }));
  const decision = (["always", "away", "never"] as const).map((value) => ({
    value,
    label: intl.formatMessage({ id: `anetLink.routing.rule.mode.${value}` }),
  }));
  return (
    <li className="flex flex-col gap-3 py-3" data-testid="anet-routing-rule">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Label htmlFor={id} className="text-ui-xs font-normal text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.routing.rule.thread" })}
          </Label>
          <Input
            id={id}
            value={rule.thread}
            disabled={readOnly}
            aria-invalid={invalid || undefined}
            className="font-mono"
            onChange={(event) => change({ thread: event.target.value.trim() })}
          />
        </div>
        {readOnly ? null : (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={index === 0}
              aria-label={intl.formatMessage({ id: "anetLink.routing.rule.up" })}
              onClick={() =>
                edit((current) => ({
                  ...current,
                  agents: moveAgentRule(current.agents, index, -1),
                }))
              }
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={index === count - 1}
              aria-label={intl.formatMessage({ id: "anetLink.routing.rule.down" })}
              onClick={() =>
                edit((current) => ({ ...current, agents: moveAgentRule(current.agents, index, 1) }))
              }
            >
              <ArrowDown className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={count <= 1}
              aria-label={intl.formatMessage({ id: "anetLink.routing.rule.remove" })}
              onClick={() =>
                edit((current) => ({ ...current, agents: removeAgentRule(current.agents, index) }))
              }
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      {invalid ? (
        <p className="text-ui-sm text-foreground" role="alert">
          {intl.formatMessage({ id: "anetLink.routing.rule.invalid" })}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ChoiceField
          label={intl.formatMessage({ id: "anetLink.routing.rule.approvals" })}
          value={rule.approvals}
          options={decision}
          disabled={readOnly || !rule.routing}
          onChange={(approvals) => change({ approvals })}
        />
        <ChoiceField
          label={intl.formatMessage({ id: "anetLink.routing.rule.questions" })}
          value={rule.questions}
          options={decision}
          disabled={readOnly || !rule.routing}
          onChange={(questions) => change({ questions })}
        />
        <ChoiceField
          label={intl.formatMessage({ id: "anetLink.routing.rule.progress" })}
          value={rule.progress}
          options={(["milestones", "all", "off"] as const).map((value) => ({
            value,
            label: intl.formatMessage({ id: `anetLink.routing.rule.progress.${value}` }),
          }))}
          disabled={readOnly || !rule.routing}
          onChange={(progress) => change({ progress })}
        />
      </div>
      <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        <SwitchRow
          label={intl.formatMessage({ id: "anetLink.routing.rule.routing" })}
          checked={rule.routing}
          disabled={readOnly}
          onChange={(routing) => change({ routing })}
        />
        <SwitchRow
          label={intl.formatMessage({ id: "anetLink.routing.rule.cardTitles" })}
          checked={rule.cardTitles}
          disabled={readOnly || !rule.routing}
          onChange={(cardTitles) => change({ cardTitles })}
        />
      </div>
    </li>
  );
}

function AgentsGroup({
  draft,
  edit,
  readOnly,
  invalidRules,
}: {
  draft: ANetInboxRouting;
  edit: Edit;
  readOnly: boolean;
  invalidRules: ReadonlySet<number>;
}) {
  const { intl } = useANetOneIntl();
  const [pattern, setPattern] = useState("");
  const addId = useId();
  const canAdd = !readOnly && pattern.trim() !== "" && draft.agents.length < MAX_AGENT_RULES;
  return (
    <Group
      title={intl.formatMessage({ id: "anetLink.routing.agents.title" })}
      description={intl.formatMessage({ id: "anetLink.routing.agents.description" })}
      testId="anet-routing-agents"
    >
      <ul className="flex flex-col divide-y divide-border">
        {draft.agents.map((rule, index) => (
          <AgentRuleRow
            key={index}
            rule={rule}
            index={index}
            count={draft.agents.length}
            invalid={invalidRules.has(index)}
            readOnly={readOnly}
            edit={edit}
          />
        ))}
      </ul>
      {readOnly ? null : (
        <div className="flex flex-wrap items-end gap-2 py-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Label htmlFor={addId} className="text-ui-xs font-normal text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.routing.agents.newThread" })}
            </Label>
            <Input
              id={addId}
              value={pattern}
              placeholder="claude:*"
              className="font-mono"
              onChange={(event) => setPattern(event.target.value.trim())}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={!canAdd}
            onClick={() => {
              edit((current) => ({ ...current, agents: addAgentRule(current.agents, pattern) }));
              setPattern("");
            }}
            data-testid="anet-routing-add-rule"
          >
            <Plus className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "anetLink.routing.agents.add" })}
          </Button>
        </div>
      )}
    </Group>
  );
}

/**
 * The Routing tab (specs/anet-inbox-link.md, "Routing tab"): the owner's switches of the Inbox's
 * routing policy. Every behaviour is a switch; the policy lives in the Inbox and applies to every
 * agent alike. Save sends only what changed; Reset restores the Inbox's defaults after a
 * confirmation. On mobile remote control the tab is read-only.
 */
export function ANetRoutingSection({
  service,
  active,
  remoteControl,
  showAgentRules = true,
}: {
  service: IANetInboxService;
  active: boolean;
  remoteControl: boolean;
  /** The per-agent rules; Settings > ANet > Delivery lists them only with Agent details on. */
  showAgentRules?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const routing = useANetRouting(service, active);
  const [confirmReset, setConfirmReset] = useState(false);
  const { load, draft } = routing;
  const readOnly = remoteControl || routing.saving;

  if (load.kind !== "ready" || !draft) {
    const message =
      load.kind === "loading"
        ? null
        : load.kind === "unsupported"
          ? "anetLink.routing.unsupported"
          : load.kind === "offline"
            ? "anetLink.routing.offline"
            : "anetLink.routing.failed";
    return (
      <Card data-testid="anet-routing" data-load={load.kind}>
        <CardHeader>
          <CardTitle>
            <TitleWithHint hint={intl.formatMessage({ id: "anetLink.routing.description" })}>
              {intl.formatMessage({ id: "anetLink.routing.title" })}
            </TitleWithHint>
          </CardTitle>
          <CardDescription>
            {message ? (
              intl.formatMessage({ id: message })
            ) : (
              <span className="flex items-center gap-2">
                <Spinner className="size-3.5" />
                {intl.formatMessage({ id: "anetLink.routing.loading" })}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        {load.kind === "failed" || load.kind === "offline" ? (
          <CardContent>
            <Button type="button" variant="outline" onClick={routing.reload}>
              {intl.formatMessage({ id: "anetLink.routing.retry" })}
            </Button>
          </CardContent>
        ) : null}
      </Card>
    );
  }

  const problems = routingProblemsOf(draft);
  const invalidRules = new Set(
    problems.flatMap((problem) => (problem.field === "agents" ? [problem.index] : [])),
  );
  const changed = isRoutingChanged(load.saved, draft);
  const edit: Edit = routing.edit;

  const report = (outcome: Awaited<ReturnType<typeof routing.save>>, savedId: string) => {
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.routing.saveFailed" }));
      return;
    }
    if (outcome.kind !== "done") return;
    if (outcome.result.outcome === "refused") {
      toast(
        intl.formatMessage(
          { id: "anetLink.routing.refused" },
          { reason: outcome.result.reason ?? "unknown" },
        ),
      );
      return;
    }
    toast(intl.formatMessage({ id: savedId }));
  };

  return (
    <div className="flex flex-col gap-6" data-testid="anet-routing" data-load="ready">
      <div className="space-y-1">
        <h3 className="text-ui-base font-medium text-foreground">
          <TitleWithHint hint={intl.formatMessage({ id: "anetLink.routing.description" })}>
            {intl.formatMessage({ id: "anetLink.routing.title" })}
          </TitleWithHint>
        </h3>
        {remoteControl ? (
          <p
            className="flex items-start gap-1.5 text-ui-sm text-foreground-subtle"
            data-testid="anet-routing-read-only"
          >
            <Monitor className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {intl.formatMessage({ id: "anetLink.routing.readOnly" })}
          </p>
        ) : null}
      </div>
      <ClassesGroup draft={draft} edit={edit} readOnly={readOnly} />
      {showAgentRules ? (
        <AgentsGroup draft={draft} edit={edit} readOnly={readOnly} invalidRules={invalidRules} />
      ) : null}
      <Group
        title={intl.formatMessage({ id: "anetLink.routing.apps.title" })}
        description={intl.formatMessage({ id: "anetLink.routing.apps.description" })}
        testId="anet-routing-apps"
      >
        {ROUTING_APPS.map((app) => (
          <SwitchRow
            key={app}
            label={intl.formatMessage({ id: `anetLink.tasks.app.${app}` })}
            checked={isAppRouted(draft, app)}
            disabled={readOnly}
            testId={`anet-routing-app-${app}`}
            onChange={(checked) =>
              edit((current) => ({ ...current, apps: { ...current.apps, [app]: checked } }))
            }
          />
        ))}
      </Group>
      <QuietGroup draft={draft} edit={edit} readOnly={readOnly} />
      <Group
        title={intl.formatMessage({ id: "anetLink.routing.rate.title" })}
        description={intl.formatMessage({ id: "anetLink.routing.rate.description" })}
        testId="anet-routing-rate"
      >
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.budget.alerting" })}
          value={draft.cardBudget.alerting}
          min={0}
          max={1000}
          disabled={readOnly}
          testId="anet-routing-budget-alerting"
          onChange={(alerting) =>
            edit((current) => ({ ...current, cardBudget: { ...current.cardBudget, alerting } }))
          }
        />
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.budget.silent" })}
          value={draft.cardBudget.silent}
          min={0}
          max={1000}
          disabled={readOnly}
          onChange={(silent) =>
            edit((current) => ({ ...current, cardBudget: { ...current.cardBudget, silent } }))
          }
        />
        {ROUTING_CLASSES.map((cls) => (
          <NumberField
            key={cls}
            label={intl.formatMessage(
              { id: "anetLink.routing.progressEvery" },
              { device: intl.formatMessage({ id: `anetLink.routing.class.${cls}` }) },
            )}
            value={draft.progressEvery[cls]}
            min={0}
            max={86_400}
            disabled={readOnly}
            onChange={(seconds) =>
              edit((current) => ({
                ...current,
                progressEvery: { ...current.progressEvery, [cls]: seconds },
              }))
            }
          />
        ))}
      </Group>
      <Group
        title={intl.formatMessage({ id: "anetLink.routing.other.title" })}
        testId="anet-routing-other"
      >
        <SwitchRow
          label={intl.formatMessage({ id: "anetLink.routing.phoneWake" })}
          description={intl.formatMessage({ id: "anetLink.routing.phoneWake.description" })}
          checked={draft.phoneWake}
          disabled={readOnly}
          testId="anet-routing-phone-wake"
          onChange={(phoneWake) => edit((current) => ({ ...current, phoneWake }))}
        />
        <SwitchRow
          label={intl.formatMessage({ id: "anetLink.routing.followups" })}
          description={intl.formatMessage({ id: "anetLink.routing.followups.description" })}
          checked={draft.followups}
          disabled={readOnly}
          onChange={(followups) => edit((current) => ({ ...current, followups }))}
        />
        <SwitchRow
          label={intl.formatMessage({ id: "anetLink.routing.redact" })}
          description={intl.formatMessage({ id: "anetLink.routing.redact.description" })}
          checked={draft.redact}
          disabled={readOnly}
          onChange={(redact) => edit((current) => ({ ...current, redact }))}
        />
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.visibleAfter" })}
          description={intl.formatMessage({ id: "anetLink.routing.visibleAfter.description" })}
          value={draft.visibleAfter}
          min={0}
          max={86_400}
          disabled={readOnly}
          onChange={(visibleAfter) => edit((current) => ({ ...current, visibleAfter }))}
        />
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.longTask" })}
          description={intl.formatMessage({ id: "anetLink.routing.longTask.description" })}
          value={draft.longTask}
          min={0}
          max={86_400}
          disabled={readOnly}
          onChange={(longTask) => edit((current) => ({ ...current, longTask }))}
        />
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.awayAfter" })}
          description={intl.formatMessage({ id: "anetLink.routing.awayAfter.description" })}
          value={draft.awayAfter}
          min={0}
          max={86_400}
          disabled={readOnly}
          onChange={(awayAfter) => edit((current) => ({ ...current, awayAfter }))}
        />
      </Group>
      <Group
        title={intl.formatMessage({ id: "anetLink.routing.retention.title" })}
        description={intl.formatMessage({ id: "anetLink.routing.retention.description" })}
        testId="anet-routing-retention"
      >
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.retention.content" })}
          value={draft.retention.contentDays}
          min={0}
          max={3650}
          disabled={readOnly}
          testId="anet-routing-retention-content"
          onChange={(contentDays) =>
            edit((current) => ({ ...current, retention: { ...current.retention, contentDays } }))
          }
        />
        <NumberField
          label={intl.formatMessage({ id: "anetLink.routing.retention.audit" })}
          value={draft.retention.auditDays}
          min={0}
          max={3650}
          disabled={readOnly}
          onChange={(auditDays) =>
            edit((current) => ({ ...current, retention: { ...current.retention, auditDays } }))
          }
        />
      </Group>
      {remoteControl ? null : (
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background py-3">
          <Button
            type="button"
            variant="outline"
            disabled={routing.saving}
            onClick={() => setConfirmReset(true)}
            data-testid="anet-routing-reset"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "anetLink.routing.reset" })}
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {problems.length > 0 ? (
              <span className="text-ui-sm text-foreground" role="alert">
                {intl.formatMessage({ id: "anetLink.routing.problems" })}
              </span>
            ) : null}
            <Button
              type="button"
              variant="outline"
              disabled={!changed || routing.saving}
              onClick={routing.discard}
              data-testid="anet-routing-discard"
            >
              {intl.formatMessage({ id: "anetLink.routing.discard" })}
            </Button>
            <Button
              type="button"
              disabled={!changed || problems.length > 0 || routing.saving}
              onClick={() =>
                void routing.save().then((outcome) => report(outcome, "anetLink.routing.saved"))
              }
              data-testid="anet-routing-save"
            >
              {routing.saving ? <Spinner className="size-4" /> : null}
              {intl.formatMessage({ id: "anetLink.routing.save" })}
            </Button>
          </div>
        </div>
      )}
      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent data-testid="anet-routing-reset-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage({ id: "anetLink.routing.resetConfirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "anetLink.routing.resetConfirm.description" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "anetLink.routing.resetConfirm.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmReset(false);
                void routing
                  .reset()
                  .then((outcome) => report(outcome, "anetLink.routing.resetDone"));
              }}
              data-testid="anet-routing-reset-confirm-action"
            >
              {intl.formatMessage({ id: "anetLink.routing.resetConfirm.action" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
