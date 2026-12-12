import { Download } from "lucide-react";
import { useState, type ReactNode } from "react";
import type {
  ANetLocalEngineChange,
  ANetLocalEngines,
  ANetLocalInference,
  ANetLocalModel,
  ANetLocalSectionProps,
} from "@/anet-services/contract.js";
import { InfoHint, TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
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
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import { useANetLocal, type ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  inferenceViewOf,
  modelRowsOf,
  selectNeedsConfirmation,
} from "@/anet-services/domain/inference.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import {
  ANetLocalOfflineNotice,
  ANetLocalOlderNotice,
  ANetLocalReadOnlyNotice,
} from "@/anet-services/ui/ANetLocalNotices.js";
import { ANetLocalProvidersCard } from "@/anet-services/ui/ANetLocalProvidersCard.js";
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
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.models.description" })}>
            {intl.formatMessage({ id: "anetServices.models.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {inference === null ? (
          <Loading />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Label
                    htmlFor="anet-local-model-source"
                    className="text-ui-sm text-foreground-subtle"
                  >
                    {intl.formatMessage({ id: "anetServices.models.source" })}
                  </Label>
                  {/* 下载校验与来源的选择相关：说明放在「下载来源」旁。 */}
                  <InfoHint>{intl.formatMessage({ id: "anetServices.models.verify" })}</InfoHint>
                </span>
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

function EngineRow({
  label,
  detail,
  shape,
  stateText,
  action,
}: {
  label: string;
  detail: string | null;
  shape: "solid" | "secondary" | "hollow" | "spinner";
  stateText: string;
  action: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-ui-base text-foreground">{label}</span>
        {detail ? <span className="text-ui-sm text-foreground-subtle">{detail}</span> : null}
      </div>
      <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
        <ANetLocalStatus shape={shape}>{stateText}</ANetLocalStatus>
        {action}
      </div>
    </li>
  );
}

/** 大模型之外的本机引擎：意图识别、文本向量、本机语音识别与语音合成。 */
function EnginesCard({
  engines,
  controller,
}: {
  engines: ANetLocalEngines | null;
  controller: Pick<ANetLocalController, "changeEngine" | "pending" | "readOnly">;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const run = async (change: ANetLocalEngineChange) =>
    feedback(await controller.changeEngine(change));
  const button = (change: ANetLocalEngineChange, labelId: string) =>
    controller.readOnly ? null : (
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={controller.pending.has(`engine:${change.engine}`)}
        data-testid={`anet-local-engine-${change.engine}-${change.action}`}
        onClick={() => void run(change)}
      >
        {intl.formatMessage({ id: labelId })}
      </Button>
    );
  const loaded = (value: boolean) =>
    intl.formatMessage({
      id: value ? "anetServices.engines.loaded" : "anetServices.engines.notLoaded",
    });
  return (
    <Card data-testid="anet-local-engines">
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.engines.description" })}>
            {intl.formatMessage({ id: "anetServices.engines.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {engines === null ? (
          <Loading />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {engines.intent ? (
              <EngineRow
                label={intl.formatMessage({ id: "anetServices.service.intent.title" })}
                detail={
                  engines.intent.installed
                    ? null
                    : intl.formatMessage({ id: "anetServices.engines.notInstalled" })
                }
                shape={engines.intent.loaded ? "solid" : "hollow"}
                stateText={loaded(engines.intent.loaded)}
                action={
                  engines.intent.installed
                    ? button(
                        {
                          engine: "intent",
                          action: engines.intent.loaded ? "stop" : "start",
                        },
                        engines.intent.loaded
                          ? "anetServices.engines.unload"
                          : "anetServices.engines.load",
                      )
                    : null
                }
              />
            ) : null}
            {engines.embedding ? (
              <EngineRow
                label={intl.formatMessage({ id: "anetServices.service.embed.title" })}
                detail={
                  engines.embedding.dimension > 0
                    ? intl.formatMessage(
                        { id: "anetServices.engines.dimension" },
                        { dimension: engines.embedding.dimension },
                      )
                    : null
                }
                shape={engines.embedding.loaded ? "solid" : "hollow"}
                stateText={loaded(engines.embedding.loaded)}
                action={button(
                  {
                    engine: "embedding",
                    action: engines.embedding.loaded ? "stop" : "start",
                  },
                  engines.embedding.loaded
                    ? "anetServices.engines.unload"
                    : "anetServices.engines.load",
                )}
              />
            ) : null}
            {engines.asr ? (
              <EngineRow
                label={intl.formatMessage({ id: "anetServices.engines.asr" })}
                detail={
                  engines.asr.supported === false
                    ? intl.formatMessage({ id: "anetServices.engines.asrUnsupported" })
                    : engines.asr.locale || null
                }
                shape={engines.asr.installed ? "solid" : "hollow"}
                stateText={intl.formatMessage({
                  id: engines.asr.installed
                    ? "anetServices.engines.installed"
                    : "anetServices.engines.notInstalled",
                })}
                action={
                  !engines.asr.installed && engines.asr.supported !== false
                    ? button({ engine: "asr", action: "install" }, "anetServices.engines.install")
                    : null
                }
              />
            ) : null}
            {engines.tts ? (
              <EngineRow
                label={intl.formatMessage({ id: "anetServices.service.tts.title" })}
                detail={intl.formatMessage(
                  { id: "anetServices.engines.voices" },
                  { count: engines.tts.voices },
                )}
                shape={engines.tts.voices > 0 ? "solid" : "hollow"}
                stateText={intl.formatMessage({
                  id:
                    engines.tts.voices > 0
                      ? "anetServices.engines.installed"
                      : "anetServices.engines.notInstalled",
                })}
                action={null}
              />
            ) : null}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * 「模型」分区（specs/anet-local-core-link.md「Models section」）：本机大模型的选择与下载，模型服务商的
 * 密钥（只写）与设置、检测到的本机 OpenAI 兼容服务，以及其他本机引擎。readOnly（手机远控）时只显示
 * 核心的值，不提供密钥。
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
        <ANetLocalOfflineNotice
          offline={state.offline}
          onRecheck={controller.recheck}
          showComponents={!readOnly}
        />
      ) : (
        <>
          {readOnly ? <ANetLocalReadOnlyNotice /> : null}
          {state.core ? <ANetLocalOlderNotice core={state.core} /> : null}
          <LocalModelCard inference={state.inference} controller={controller} />
          <ANetLocalProvidersCard
            providers={state.providers}
            engines={state.engines}
            controller={controller}
          />
          <EnginesCard engines={state.engines} controller={controller} />
        </>
      )}
    </div>
  );
}
