import { useState } from "react";
import { ChevronDown, Download, Info, RefreshCw, Trash2, Wrench } from "lucide-react";
import type {
  ANetComponentActionResult,
  ANetComponentId,
  ANetComponentStatus,
  ANetComponentsSectionProps,
} from "@/anet-components/contract.js";
import {
  useANetComponents,
  type ANetComponentsController,
} from "@/anet-components/app/useANetComponents.js";
import {
  ANET_COMPONENT_NAMES,
  availabilityMessageOf,
  componentRowOf,
  resultViewOf,
  stepViewOf,
  type ANetComponentRowShape,
  type ANetStepView,
} from "@/anet-components/domain/components.js";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Switch } from "@/components/ui/switch.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot, type StatusDotTone } from "@/settings/StatusDot.js";

/** 形状表达状态（品牌规则：不只靠颜色）：实心点、次要色实心点、空心圈，旁边的文字说明含义。 */
const SHAPE_TONE: Record<ANetComponentRowShape, StatusDotTone> = {
  current: "green",
  attention: "amber",
  absent: "red",
};

const ENTER_MOTION =
  "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-quick motion-safe:ease-smooth-out";

function useStepText() {
  const { intl } = useANetOneIntl();
  return (view: ANetStepView) => {
    const reason = view.codeKey
      ? intl.formatMessage({ id: view.codeKey })
      : (view.rawCode ?? intl.formatMessage({ id: `anetComponents.outcome.${view.outcome}` }));
    return intl.formatMessage(
      { id: "anetComponents.result.keyStep" },
      { step: intl.formatMessage({ id: `anetComponents.step.${view.step}` }), reason },
    );
  };
}

function ResultMessage({ result }: { result: ANetComponentActionResult }) {
  const { intl } = useANetOneIntl();
  const stepText = useStepText();
  const [open, setOpen] = useState(false);
  const view = resultViewOf(result);
  const name = ANET_COMPONENT_NAMES[result.id];
  return (
    <div
      className={`flex flex-col gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 ${ENTER_MOTION}`}
      data-testid="anet-component-result"
      data-outcome={result.outcome}
      role="status"
    >
      <p className="text-ui-sm text-foreground">
        {intl.formatMessage({ id: view.messageKey }, { name })}
        {view.keyStep ? (
          <span className="text-foreground-subtle"> {stepText(view.keyStep)}</span>
        ) : null}
      </p>
      {result.steps.length > 0 ? (
        <>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="w-fit px-1 text-foreground-subtle"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              className={`size-3 transition-transform duration-quick ease-smooth-out ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
            {intl.formatMessage({
              id: open ? "anetComponents.details.hide" : "anetComponents.details.show",
            })}
          </Button>
          {open ? (
            <ol className={`flex flex-col gap-1 ${ENTER_MOTION}`}>
              {result.steps.map((step, index) => {
                const stepView = stepViewOf(step);
                return (
                  <li
                    key={`${step.step}-${index}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 text-ui-sm"
                    data-step={step.step}
                    data-outcome={step.outcome}
                  >
                    <span className="min-w-0 text-foreground">
                      {intl.formatMessage({ id: `anetComponents.step.${step.step}` })}
                      {stepView.codeKey || stepView.rawCode ? (
                        <span className="text-foreground-subtle">
                          {" "}
                          (
                          {stepView.codeKey
                            ? intl.formatMessage({ id: stepView.codeKey })
                            : stepView.rawCode}
                          )
                        </span>
                      ) : null}
                    </span>
                    <span className="text-foreground-subtle">
                      {intl.formatMessage({ id: `anetComponents.outcome.${step.outcome}` })}
                    </span>
                    {step.detail ? (
                      <span
                        className="col-span-2 min-w-0 truncate font-mono text-ui-xs text-foreground-subtle"
                        title={step.detail}
                      >
                        {step.detail}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function stateValues(status: ANetComponentStatus) {
  return {
    installed: status.installedVersion ?? "",
    carried: status.carriedVersion ?? "",
  };
}

function ComponentRow({
  status,
  controller,
  onUninstall,
}: {
  status: ANetComponentStatus;
  controller: ANetComponentsController;
  onUninstall: (id: ANetComponentId) => void;
}) {
  const { intl } = useANetOneIntl();
  const row = componentRowOf(status);
  const busy = controller.pending !== null || controller.status?.activity?.state === "running";
  const pendingAction = controller.pending?.id === status.id ? controller.pending.action : null;
  const result = controller.results[status.id];
  const stateKey =
    row.state === "installed" && !status.installedVersion
      ? "anetComponents.state.installed-unknown"
      : `anetComponents.state.${row.state}`;

  const actionIcon = (action: "install" | "repair" | "uninstall", Icon: typeof Download) =>
    pendingAction === action ? <Spinner className="size-3" /> : <Icon aria-hidden="true" />;

  return (
    <li
      className="flex min-w-0 flex-col gap-2 py-3 first:pt-0 last:pb-0"
      data-testid="anet-component"
      data-component={status.id}
      data-state={row.state}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-ui-base font-semibold text-foreground">{row.name}</span>
          <span className="flex min-w-0 items-center gap-1.5 text-ui-sm text-foreground-subtle">
            <StatusDot tone={SHAPE_TONE[row.shape]} />
            <span className="min-w-0">
              {intl.formatMessage({ id: stateKey }, stateValues(status))}
            </span>
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {row.primary ? (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              data-testid="anet-component-install"
              onClick={() => void controller.run(status.id, "install")}
            >
              {actionIcon("install", row.primary.label === "update" ? RefreshCw : Download)}
              {intl.formatMessage({ id: `anetComponents.action.${row.primary.label}` })}
            </Button>
          ) : null}
          {row.repair ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              data-testid="anet-component-repair"
              onClick={() => void controller.run(status.id, "repair")}
            >
              {actionIcon("repair", Wrench)}
              {intl.formatMessage({ id: "anetComponents.action.repair" })}
            </Button>
          ) : null}
          {row.uninstall ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              data-testid="anet-component-uninstall"
              onClick={() => onUninstall(status.id)}
            >
              {actionIcon("uninstall", Trash2)}
              {intl.formatMessage({ id: "anetComponents.action.uninstall" })}
            </Button>
          ) : null}
        </div>
      </div>
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: `anetComponents.about.${status.id}` })}
      </p>
      {status.location ? (
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-ui-sm">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="text-foreground-subtle">
              {intl.formatMessage({ id: "anetComponents.location" })}
            </span>
            <code
              className="min-w-0 truncate font-mono text-ui-xs text-foreground"
              title={status.location}
            >
              {status.location}
            </code>
          </span>
          {status.installed && status.running !== null ? (
            <span
              className="flex items-center gap-1.5 text-foreground-subtle"
              data-running={status.running}
            >
              <StatusDot tone={status.running ? "green" : "red"} />
              {intl.formatMessage({
                id: status.running ? "anetComponents.running.yes" : "anetComponents.running.no",
              })}
            </span>
          ) : null}
        </div>
      ) : null}
      {status.heldBack && !status.installed ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetComponents.heldBack" })}
        </p>
      ) : null}
      {result ? <ResultMessage result={result} /> : null}
    </li>
  );
}

function UninstallDialog({
  status,
  pending,
  onCancel,
  onConfirm,
}: {
  status: ANetComponentStatus | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { intl } = useANetOneIntl();
  const name = status ? ANET_COMPONENT_NAMES[status.id] : "";
  const destination =
    status?.id === "anet-local"
      ? "~/Library/Application Support/ANet One/component-backups"
      : `${status?.location ?? ""}.anet-one-prev`;
  return (
    <AlertDialog
      open={status !== null}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent data-testid="anet-component-uninstall-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {intl.formatMessage({ id: "anetComponents.uninstall.title" }, { name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {status
              ? intl.formatMessage(
                  { id: `anetComponents.uninstall.${status.id}` },
                  { path: destination },
                )
              : null}{" "}
            {intl.formatMessage({ id: "anetComponents.uninstall.noReinstall" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel type="button" size="sm" disabled={pending}>
            {intl.formatMessage({ id: "common.cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="destructive"
            data-testid="anet-component-uninstall-confirm"
            disabled={pending}
            onClick={onConfirm}
          >
            {intl.formatMessage({ id: "anetComponents.uninstall.confirm" })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * ANet 页的「组件」分区（specs/anet-components.md）：三个组件的版本、状态、位置与安装、修复、卸载，
 * 以及「自动安装和更新 ANet 组件」开关。卸载需要确认。
 */
export function ANetComponentsSection({ service, active }: ANetComponentsSectionProps) {
  const { intl } = useANetOneIntl();
  const controller = useANetComponents(service, active);
  const [confirming, setConfirming] = useState<ANetComponentId | null>(null);
  const { status } = controller;
  const availability = status ? availabilityMessageOf(status.availability) : null;
  const confirmingStatus = status?.components.find((item) => item.id === confirming) ?? null;
  const automaticLabel = intl.formatMessage({ id: "anetComponents.automatic.label" });

  return (
    <Card data-testid="anet-components" data-availability={status?.availability ?? "loading"}>
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "anetComponents.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "anetComponents.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {status === null ? (
          controller.loadError ? (
            <div className="flex flex-col gap-2">
              <p className="text-ui-sm text-foreground">
                {intl.formatMessage(
                  { id: "anetComponents.loadFailed" },
                  { reason: controller.loadError },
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
              {intl.formatMessage({ id: "anetComponents.loading" })}
            </div>
          )
        ) : (
          <>
            {availability ? (
              <p
                className="flex items-start gap-2 text-ui-sm text-foreground-subtle"
                data-testid="anet-components-availability"
              >
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {intl.formatMessage(
                    { id: `anetComponents.availability.${availability}` },
                    { detail: status.detail ?? "" },
                  )}
                </span>
              </p>
            ) : null}
            {status.availability === "available" ? (
              <div className="flex items-start justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-ui-base text-foreground">{automaticLabel}</span>
                  <span className="text-ui-sm text-foreground-subtle">
                    {intl.formatMessage({ id: "anetComponents.automatic.description" })}
                  </span>
                </div>
                <Switch
                  data-testid="anet-components-automatic"
                  aria-label={automaticLabel}
                  checked={status.automatic}
                  disabled={controller.savingAutomatic}
                  onCheckedChange={(enabled) => void controller.setAutomatic(enabled)}
                />
              </div>
            ) : null}
            {status.availability !== "unsupported" ? (
              <ul className="flex flex-col divide-y divide-border">
                {status.components.map((component) => (
                  <ComponentRow
                    key={component.id}
                    status={component}
                    controller={controller}
                    onUninstall={setConfirming}
                  />
                ))}
              </ul>
            ) : null}
          </>
        )}
      </CardContent>
      <UninstallDialog
        status={confirmingStatus}
        pending={controller.pending !== null}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const id = confirming;
          setConfirming(null);
          if (id) void controller.run(id, "uninstall");
        }}
      />
    </Card>
  );
}
