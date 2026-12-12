import { CircleAlert, Info, Minus, Plus, RefreshCw, TerminalSquare } from "lucide-react";
import type {
  ANetAgentConnectionPlan,
  ANetAgentConnections,
  IANetComponentsService,
} from "@/anet-components/contract.js";
import {
  useANetAgentConnections,
  type ANetAgentConnectionPending,
  type ANetAgentConnectionsController,
} from "@/anet-components/app/useANetAgentConnections.js";
import {
  connectionChangeRowsOf,
  connectionChangeTitleOf,
  connectionRequestOf,
  connectionSwitchStateOf,
  connectionUpdatesOf,
  type ANetConnectionChangeRow,
  type ANetConnectionSwitch,
} from "@/anet-components/domain/agentConnections.js";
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
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Switch } from "@/components/ui/switch.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

const SWITCHES: readonly ANetConnectionSwitch[] = ["decisions", "progress", "tools"];

function matcherText(matcher: string | null): string {
  return matcher === null || matcher === "" ? "" : ` (${matcher})`;
}

function ChangeRow({ row }: { row: ANetConnectionChangeRow }) {
  const { intl } = useANetOneIntl();
  const Icon = row.kind === "remove" ? Minus : row.kind === "add" ? Plus : TerminalSquare;
  return (
    <li className="flex items-start gap-2 py-1.5" data-change={row.kind}>
      <Icon className="mt-0.5 size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-0.5">
        {row.kind === "run" ? null : (
          <span className="text-ui-sm text-foreground">
            {row.event}
            {matcherText(row.matcher)}
            {row.kind === "add"
              ? ` · ${intl.formatMessage(
                  { id: "anetComponents.agents.change.entry" },
                  { profile: row.profile, timeout: String(row.timeout) },
                )}${row.async ? ` · ${intl.formatMessage({ id: "anetComponents.agents.change.async" })}` : ""}`
              : null}
          </span>
        )}
        <code className="break-all font-mono text-ui-xs text-foreground-subtle">{row.command}</code>
      </div>
    </li>
  );
}

/**
 * Every change of a plan, as ANet Inbox reported it from `--dry-run --json`: the file, the backup,
 * the entries removed and added with their commands, and the commands run. Exported for tests.
 */
export function AgentConnectionChanges({ plan }: { plan: ANetAgentConnectionPlan }) {
  const { intl } = useANetOneIntl();
  const rows = connectionChangeRowsOf(plan);
  const groups = (["remove", "add", "run"] as const)
    .map((kind) => ({ kind, rows: rows.filter((row) => row.kind === kind) }))
    .filter((group) => group.rows.length > 0);
  return (
    <div className="flex flex-col gap-3" data-testid="anet-agent-connection-changes">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-ui-sm">
        <dt className="text-foreground-subtle">
          {intl.formatMessage({ id: "anetComponents.agents.change.file" })}
        </dt>
        <dd className="min-w-0 break-all font-mono text-ui-xs text-foreground">{plan.file}</dd>
        {plan.target === "hooks" && plan.action === "install" ? (
          <>
            <dt className="text-foreground-subtle">
              {intl.formatMessage({ id: "anetComponents.agents.change.profiles" })}
            </dt>
            <dd className="font-mono text-ui-xs text-foreground">{plan.profiles.join(", ")}</dd>
          </>
        ) : null}
        {plan.scope ? (
          <>
            <dt className="text-foreground-subtle">
              {intl.formatMessage({ id: "anetComponents.agents.change.scope" })}
            </dt>
            <dd className="font-mono text-ui-xs text-foreground">{plan.scope}</dd>
          </>
        ) : null}
      </dl>
      {plan.nothing ? (
        <p className="text-ui-sm text-foreground">
          {intl.formatMessage({ id: "anetComponents.agents.change.nothing" })}
        </p>
      ) : (
        <>
          {plan.backup ? (
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetComponents.agents.change.backup" })}
            </p>
          ) : null}
          {groups.map((group) => (
            <section key={group.kind} className="flex flex-col gap-1">
              <h4 className="text-ui-sm font-medium text-foreground">
                {intl.formatMessage(
                  { id: `anetComponents.agents.change.${group.kind}` },
                  { count: String(group.rows.length) },
                )}
              </h4>
              <ul className="flex flex-col divide-y divide-border">
                {group.rows.map((row, index) => (
                  <ChangeRow key={`${group.kind}-${index}`} row={row} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

function ConfirmDialog({
  pending,
  working,
  onCancel,
  onConfirm,
}: {
  pending: ANetAgentConnectionPending | null;
  working: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { intl } = useANetOneIntl();
  const nothing = pending?.plan.nothing ?? false;
  return (
    <AlertDialog
      open={pending !== null}
      onOpenChange={(next) => {
        if (!next && !working) onCancel();
      }}
    >
      <AlertDialogContent
        data-testid="anet-agent-connection-confirm-dialog"
        className="flex max-h-[85vh] flex-col gap-4 sm:max-w-2xl"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>
            {pending
              ? intl.formatMessage({ id: connectionChangeTitleOf(pending.request, pending.update) })
              : null}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {intl.formatMessage({
              id: pending?.replanned
                ? "anetComponents.agents.confirm.replanned"
                : "anetComponents.agents.confirm.description",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {pending ? <AgentConnectionChanges plan={pending.plan} /> : null}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel type="button" size="sm" disabled={working}>
            {intl.formatMessage({ id: nothing ? "common.close" : "common.cancel" })}
          </AlertDialogCancel>
          {nothing ? null : (
            <AlertDialogAction
              type="button"
              data-testid="anet-agent-connection-confirm"
              disabled={working}
              onClick={(event) => {
                // The dialog stays open until the change is applied or replanned.
                event.preventDefault();
                onConfirm();
              }}
            >
              {working ? <Spinner className="size-3.5" /> : null}
              {intl.formatMessage({ id: "anetComponents.agents.confirm.apply" })}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function StateNote({ connections }: { connections: ANetAgentConnections }) {
  const { intl } = useANetOneIntl();
  const notes: string[] = [];
  if (connections.claude) {
    notes.push(
      intl.formatMessage(
        {
          id: connections.claude.version
            ? "anetComponents.agents.claude.found"
            : "anetComponents.agents.claude.foundUnversioned",
        },
        { version: connections.claude.version ?? "", path: connections.claude.path },
      ),
    );
  } else {
    notes.push(intl.formatMessage({ id: "anetComponents.agents.claude.missing" }));
  }
  if (connections.settings?.error) {
    notes.push(
      intl.formatMessage(
        { id: "anetComponents.agents.settings.error" },
        { path: connections.settings.path, detail: connections.settings.error },
      ),
    );
  }
  if (connections.hooks.length > 0 && !connections.binaryFound) {
    notes.push(intl.formatMessage({ id: "anetComponents.agents.binaryMissing" }));
  }
  if ((connections.hooks.length > 0 || connections.mcp?.registered) && !connections.inboxRunning) {
    notes.push(intl.formatMessage({ id: "anetComponents.agents.inboxStopped" }));
  }
  return (
    <ul className="flex flex-col gap-1">
      {notes.map((note) => (
        <li key={note} className="flex items-start gap-2 text-ui-sm text-foreground-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{note}</span>
        </li>
      ))}
    </ul>
  );
}

function SwitchRow({
  name,
  connections,
  controller,
}: {
  name: ANetConnectionSwitch;
  connections: ANetAgentConnections;
  controller: ANetAgentConnectionsController;
}) {
  const { intl } = useANetOneIntl();
  const state = connectionSwitchStateOf(connections, name);
  const label = intl.formatMessage({ id: `anetComponents.agents.switch.${name}` });
  return (
    <li
      className="flex items-start justify-between gap-4 py-2.5"
      data-switch={name}
      data-state={state}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-ui-base text-foreground">
          <TitleWithHint
            hint={intl.formatMessage({ id: `anetComponents.agents.switch.${name}.description` })}
          >
            {label}
          </TitleWithHint>
        </span>
        {state === "partial" ? (
          <span className="text-ui-sm text-foreground">
            {intl.formatMessage({ id: "anetComponents.agents.partial" })}
          </span>
        ) : null}
      </div>
      <Switch
        aria-label={label}
        data-testid={`anet-agent-connection-${name}`}
        checked={state !== "off"}
        disabled={controller.working || controller.pending !== null}
        onCheckedChange={(on) =>
          void controller.propose(connectionRequestOf(connections, name, on), false)
        }
      />
    </li>
  );
}

/**
 * Agent connections (specs/anet-components.md): ANet Inbox's hooks and MCP server for Claude Code.
 * The state is ANet Inbox's own report; a switch or Update plans the change with ANet Inbox and
 * opens one confirmation that lists exactly that change. Nothing is installed automatically.
 */
export function ANetAgentConnectionsCard({
  service,
  active,
}: {
  service: IANetComponentsService;
  active: boolean;
}) {
  const { intl } = useANetOneIntl();
  const controller = useANetAgentConnections(service, active);
  const { connections } = controller;
  if (connections?.availability === "unsupported") return null;
  const updates = connections?.availability === "available" ? connectionUpdatesOf(connections) : [];

  return (
    <Card
      data-testid="anet-agent-connections"
      data-availability={connections?.availability ?? "loading"}
    >
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetComponents.agents.description" })}>
            {intl.formatMessage({ id: "anetComponents.agents.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {connections === null ? (
          controller.loadError ? (
            <div className="flex flex-col gap-2">
              <p className="text-ui-sm text-foreground">
                {intl.formatMessage(
                  { id: "anetComponents.agents.availability.failed" },
                  { detail: controller.loadError },
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={controller.refresh}
              >
                <RefreshCw aria-hidden="true" />
                {intl.formatMessage({ id: "anetComponents.retry" })}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
              <Spinner className="size-3.5" />
              {intl.formatMessage({ id: "anetComponents.agents.loading" })}
            </div>
          )
        ) : connections.availability !== "available" ? (
          <div className="flex flex-col gap-2">
            <p className="flex items-start gap-2 text-ui-sm text-foreground-subtle">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>
                {intl.formatMessage(
                  { id: `anetComponents.agents.availability.${connections.availability}` },
                  { detail: connections.detail ?? "" },
                )}
              </span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={controller.refresh}
            >
              <RefreshCw aria-hidden="true" />
              {intl.formatMessage({ id: "anetComponents.retry" })}
            </Button>
          </div>
        ) : (
          <>
            <StateNote connections={connections} />
            <ul className="flex flex-col divide-y divide-border">
              {SWITCHES.map((name) => (
                <SwitchRow
                  key={name}
                  name={name}
                  connections={connections}
                  controller={controller}
                />
              ))}
            </ul>
            {updates.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5">
                <span className="text-ui-sm text-foreground">
                  {intl.formatMessage({ id: "anetComponents.agents.update.description" })}
                </span>
                <div className="flex gap-2">
                  {updates.map((request) => (
                    <Button
                      key={request.target}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={controller.working || controller.pending !== null}
                      data-testid={`anet-agent-connection-update-${request.target}`}
                      onClick={() => void controller.propose(request, true)}
                    >
                      {intl.formatMessage({ id: `anetComponents.agents.update.${request.target}` })}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
        {controller.working && controller.pending === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetComponents.agents.planning" })}
          </div>
        ) : null}
        {controller.outcome ? (
          <p
            className="flex items-start gap-2 text-ui-sm text-foreground"
            role="status"
            data-testid="anet-agent-connection-outcome"
            data-outcome={controller.outcome.kind}
          >
            {controller.outcome.kind === "done" ? null : (
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="min-w-0 break-words">
              {intl.formatMessage(
                { id: `anetComponents.agents.outcome.${controller.outcome.kind}` },
                { detail: controller.outcome.detail ?? "" },
              )}
            </span>
          </p>
        ) : null}
      </CardContent>
      <ConfirmDialog
        pending={controller.pending}
        working={controller.working}
        onCancel={controller.dismiss}
        onConfirm={() => void controller.confirm()}
      />
    </Card>
  );
}
