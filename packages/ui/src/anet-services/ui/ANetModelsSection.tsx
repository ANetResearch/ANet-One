import { Download, ExternalLink, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type {
  ANetLocalInference,
  ANetLocalModel,
  ANetLocalProvider,
  ANetLocalSectionProps,
} from "@/anet-services/contract.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Label } from "@/components/ui/label.js";
import { Progress } from "@/components/ui/progress.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import { useANetLocal, type ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  inferenceViewOf,
  modelRowsOf,
  selectNeedsConfirmation,
} from "@/anet-services/domain/inference.js";
import { engineTextId } from "@/anet-services/domain/services.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import {
  ANetLocalOfflineNotice,
  ANetLocalOlderNotice,
  ANetLocalReadOnlyNotice,
} from "@/anet-services/ui/ANetLocalNotices.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

const SOURCES = ["modelscope", "huggingface"] as const;

function Loading() {
  const { intl } = useANetOneIntl();
  return (
    <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
      <Spinner className="size-3.5" />
      {intl.formatMessage({ id: "anetServices.loading" })}
    </div>
  );
}

function ModelRow({
  model,
  selected,
  downloading,
  canDownload,
  canSelect,
  percent,
  busy,
  onDownload,
  onSelect,
}: {
  model: ANetLocalModel;
  selected: boolean;
  downloading: boolean;
  canDownload: boolean;
  canSelect: boolean;
  percent: number | null;
  busy: boolean;
  onDownload: () => void;
  onSelect: () => void;
}) {
  const { intl } = useANetOneIntl();
  const stateId = downloading
    ? "anetServices.models.state.downloading"
    : model.installed
      ? "anetServices.models.state.installed"
      : "anetServices.models.state.notInstalled";
  return (
    <li
      className="flex flex-col gap-2 py-2.5"
      data-testid={`anet-local-model-${model.id}`}
      data-selected={selected}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-ui-base text-foreground">
            {model.title}
            {selected ? (
              <span className="ml-2 text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetServices.models.selected" })}
              </span>
            ) : null}
          </span>
          <span className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage(
              { id: "anetServices.models.meta" },
              { size: model.size || "—", memory: model.memoryGB.toFixed(1) },
            )}
          </span>
          <span className="truncate font-mono text-ui-xs text-foreground-subtle" title={model.repo}>
            {model.repo}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-ui-sm text-foreground-subtle">
            <ANetLocalStatus shape={downloading ? "spinner" : model.installed ? "solid" : "hollow"}>
              {intl.formatMessage({ id: stateId })}
            </ANetLocalStatus>
          </span>
          {canDownload ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              data-testid={`anet-local-model-${model.id}-download`}
              onClick={onDownload}
            >
              <Download className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.models.download" })}
            </Button>
          ) : null}
          {canSelect ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              data-testid={`anet-local-model-${model.id}-select`}
              onClick={onSelect}
            >
              {intl.formatMessage({ id: "anetServices.models.select" })}
            </Button>
          ) : null}
        </div>
      </div>
      {downloading && percent !== null ? (
        <Progress value={percent} aria-label={intl.formatMessage({ id: stateId })} />
      ) : null}
    </li>
  );
}

function LocalModelCard({
  inference,
  controller,
}: {
  inference: ANetLocalInference | null;
  controller: Pick<ANetLocalController, "changeInference" | "pending" | "readOnly">;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [pendingModel, setPendingModel] = useState<ANetLocalModel | null>(null);
  // 只读（手机远控）时来源停用，下载与选择不显示。
  const { readOnly } = controller;
  const busy = controller.pending.has("inference") || readOnly;
  const select = async (id: string) =>
    feedback(await controller.changeInference({ kind: "select", model: id }));
  return (
    <Card data-testid="anet-local-models">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "anetServices.models.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "anetServices.models.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {inference === null ? (
          <Loading />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <Label
                  htmlFor="anet-local-model-source"
                  className="text-ui-sm text-foreground-subtle"
                >
                  {intl.formatMessage({ id: "anetServices.models.source" })}
                </Label>
                <Select
                  value={inference.source ?? undefined}
                  disabled={busy || inference.state === "installing"}
                  onValueChange={(source) =>
                    void controller
                      .changeInference({
                        kind: "source",
                        source: source as (typeof SOURCES)[number],
                      })
                      .then(feedback)
                  }
                >
                  <SelectTrigger
                    id="anet-local-model-source"
                    className="w-64"
                    data-testid="anet-local-model-source"
                  >
                    <SelectValue
                      placeholder={intl.formatMessage({ id: "anetServices.models.sourceUnknown" })}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCES.map((source) => (
                      <SelectItem key={source} value={source}>
                        {intl.formatMessage({ id: `anetServices.models.source.${source}` })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="flex items-start gap-1.5 text-ui-sm text-foreground-subtle">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.models.verify" })}
            </p>
            {inference.catalog.length === 0 ? (
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetServices.models.empty" })}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {modelRowsOf(inference).map((row) => (
                  <ModelRow
                    key={row.model.id}
                    {...row}
                    canDownload={row.canDownload && !readOnly}
                    canSelect={row.canSelect && !readOnly}
                    percent={inferenceViewOf(inference).percent}
                    busy={busy}
                    onDownload={() =>
                      void controller
                        .changeInference({ kind: "install", model: row.model.id })
                        .then(feedback)
                    }
                    onSelect={() => {
                      if (selectNeedsConfirmation(inference)) {
                        setPendingModel(row.model);
                        return;
                      }
                      void select(row.model.id);
                    }}
                  />
                ))}
              </ul>
            )}
            {inference.state === "failed" && inference.detail ? (
              <p className="text-ui-sm break-words text-foreground-subtle">
                {intl.formatMessage(
                  { id: "anetServices.inference.failure" },
                  { detail: inference.detail },
                )}
              </p>
            ) : null}
          </>
        )}
      </CardContent>
      <ANetLocalConfirmDialog
        confirmation={pendingModel ? { kind: "select-model", model: pendingModel.title } : null}
        onCancel={() => setPendingModel(null)}
        onConfirm={() => {
          if (!pendingModel) return;
          setPendingModel(null);
          void select(pendingModel.id);
        }}
      />
    </Card>
  );
}

function ProvidersCard({
  providers,
  controller,
}: {
  providers: readonly ANetLocalProvider[] | null;
  controller: Pick<ANetLocalController, "openCorePage" | "pending" | "readOnly">;
}) {
  const { intl } = useANetOneIntl();
  const open = async () => {
    const reply = await controller.openCorePage("models");
    if (reply.kind === "failed") toast(intl.formatMessage({ id: "anetServices.change.failed" }));
    if (reply.kind === "done" && reply.result.outcome !== "applied") {
      toast(intl.formatMessage({ id: "anetServices.providers.openUnavailable" }));
    }
  };
  return (
    <Card data-testid="anet-local-providers">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "anetServices.providers.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "anetServices.providers.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {providers === null ? (
          <Loading />
        ) : providers.length === 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.providers.empty" })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {providers.map((provider) => {
              const nameId = engineTextId(provider.id);
              return (
                <li
                  key={provider.id}
                  className="flex items-center justify-between gap-3 py-2"
                  data-testid={`anet-local-provider-${provider.id}`}
                  data-configured={provider.configured}
                >
                  <span className="text-ui-base text-foreground">
                    {nameId ? intl.formatMessage({ id: nameId }) : provider.id}
                  </span>
                  <span className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                    <StatusDot tone={provider.configured ? "green" : "red"} />
                    {intl.formatMessage({
                      id: provider.configured
                        ? "anetServices.providers.configured"
                        : "anetServices.providers.notConfigured",
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {controller.readOnly ? null : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-fit"
            disabled={controller.pending.has("page")}
            data-testid="anet-local-open-models"
            onClick={() => void open()}
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetServices.providers.open" })}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * 「模型」分区（specs/anet-local-core-link.md「Models section」）：本机大模型的选择与下载，
 * 以及 ANet Local 知道的模型服务商（只显示是否已配置）。readOnly（手机远控）时只显示核心的值。
 */
export function ANetModelsSection({ service, active, readOnly = false }: ANetLocalSectionProps) {
  const { intl } = useANetOneIntl();
  const controller = useANetLocal(service, { section: "models", active, readOnly });
  const { state } = controller;
  return (
    <div
      className="flex flex-col gap-6"
      data-testid="anet-models-section"
      data-connection={state.connection}
    >
      {state.connection === "checking" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StatusDot tone="muted" spinning />
              {intl.formatMessage({ id: "anetServices.checking" })}
            </CardTitle>
          </CardHeader>
        </Card>
      ) : state.offline ? (
        <ANetLocalOfflineNotice offline={state.offline} onRecheck={controller.recheck} />
      ) : (
        <>
          {readOnly ? <ANetLocalReadOnlyNotice /> : null}
          {state.core ? <ANetLocalOlderNotice core={state.core} /> : null}
          <LocalModelCard inference={state.inference} controller={controller} />
          <ProvidersCard providers={state.providers} controller={controller} />
        </>
      )}
    </div>
  );
}
