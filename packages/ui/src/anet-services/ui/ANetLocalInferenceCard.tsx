import { Download, Play, Square } from "lucide-react";
import type {
  ANetLocalInference,
  ANetLocalInferenceChange,
  ANetLocalServiceEntry,
} from "@/anet-services/contract.js";
import { InfoHint, TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Label } from "@/components/ui/label.js";
import { Progress } from "@/components/ui/progress.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Switch } from "@/components/ui/switch.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import { inferenceViewOf } from "@/anet-services/domain/inference.js";
import {
  CHAT_SERVICE_KEY,
  chatEngineFor,
  chatUsesLocalModel,
} from "@/anet-services/domain/services.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

/** 开关一行：标签旁的 (i) 说明开关的作用；note 是需要直接看到的状态（例如开关为何不可用）。 */
function SwitchRow({
  id,
  label,
  hint,
  note,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  note?: string | null;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Label htmlFor={id} className="text-ui-base text-foreground">
            {label}
          </Label>
          <InfoHint>{hint}</InfoHint>
        </span>
        {note ? <p className="text-ui-sm text-foreground-subtle">{note}</p> : null}
      </div>
      <Switch
        id={id}
        data-testid={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

/**
 * 「本机推理」：本机大模型的状态与启动、停止，登录时启动，以及对话服务是否使用本机大模型。
 * 模型的选择与下载在「模型」分区。
 */
export function ANetLocalInferenceCard({
  inference,
  services,
  controller,
}: {
  inference: ANetLocalInference | null;
  services: readonly ANetLocalServiceEntry[] | null;
  controller: Pick<
    ANetLocalController,
    "changeInference" | "changeService" | "pending" | "readOnly"
  >;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  // 只读（手机远控）时开关停用、操作按钮隐藏，只显示核心的值。
  const { readOnly } = controller;
  const busy = controller.pending.has("inference") || readOnly;
  const chatBusy = controller.pending.has(`service:${CHAT_SERVICE_KEY}`) || readOnly;
  const run = async (change: ANetLocalInferenceChange) => {
    feedback(await controller.changeInference(change));
  };
  const setChatLocal = async (useLocal: boolean) => {
    const engine = chatEngineFor(services, useLocal);
    if (engine === null) return;
    feedback(await controller.changeService({ kind: "settings", key: CHAT_SERVICE_KEY, engine }));
  };

  if (!inference) {
    return (
      <Card data-testid="anet-local-inference">
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "anetServices.inference.title" })}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <Spinner className="size-3.5" />
          {intl.formatMessage({ id: "anetServices.loading" })}
        </CardContent>
      </Card>
    );
  }

  const view = inferenceViewOf(inference);
  const chatLocal = chatUsesLocalModel(services);
  const canSwitchChat = chatEngineFor(services, !chatLocal) !== null;
  return (
    <Card data-testid="anet-local-inference" data-state={inference.state}>
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.inference.description" })}>
            {intl.formatMessage({ id: "anetServices.inference.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <ANetLocalStatus shape={view.shape} testId="anet-local-inference-state">
              {intl.formatMessage({ id: view.labelId })}
            </ANetLocalStatus>
            <p className="text-ui-sm text-foreground-subtle">
              {inference.selected
                ? intl.formatMessage(
                    { id: "anetServices.inference.model" },
                    { model: inference.selected.title, size: inference.selected.size },
                  )
                : intl.formatMessage({ id: "anetServices.inference.noModel" })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {view.canStart && !readOnly ? (
              <Button
                type="button"
                size="sm"
                disabled={busy}
                data-testid="anet-local-start"
                onClick={() => void run({ kind: "start" })}
              >
                <Play className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.inference.start" })}
              </Button>
            ) : null}
            {view.canStop && !readOnly ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                data-testid="anet-local-stop"
                onClick={() => void run({ kind: "stop" })}
              >
                <Square className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.inference.stop" })}
              </Button>
            ) : null}
            {view.canInstall && inference.selected && !readOnly ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                data-testid="anet-local-install"
                onClick={() =>
                  inference.selected && void run({ kind: "install", model: inference.selected.id })
                }
              >
                <Download className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.inference.install" })}
              </Button>
            ) : null}
          </div>
        </div>
        {view.phaseId ? (
          <div className="flex flex-col gap-1.5" data-testid="anet-local-inference-progress">
            <div className="flex items-center justify-between gap-2 text-ui-sm text-foreground-subtle">
              <span>{intl.formatMessage({ id: view.phaseId })}</span>
              {view.percent !== null ? <span className="tabular-nums">{view.percent}%</span> : null}
            </div>
            {view.percent !== null ? (
              <Progress
                value={view.percent}
                aria-label={intl.formatMessage({ id: view.phaseId })}
              />
            ) : null}
            {inference.detail ? (
              <p className="text-ui-xs break-words text-foreground-subtle">{inference.detail}</p>
            ) : null}
          </div>
        ) : null}
        {view.failure ? (
          <p className="text-ui-sm break-words text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.inference.failure" }, { detail: view.failure })}
          </p>
        ) : null}
        <SwitchRow
          id="anet-local-autostart"
          label={intl.formatMessage({ id: "anetServices.inference.autostart" })}
          hint={intl.formatMessage({ id: "anetServices.inference.autostart.description" })}
          checked={inference.autostart}
          disabled={busy}
          onChange={(enabled) => void run({ kind: "autostart", enabled })}
        />
        <SwitchRow
          id="anet-local-chat-uses-local"
          label={intl.formatMessage({ id: "anetServices.inference.chatUsesLocal" })}
          hint={intl.formatMessage({ id: "anetServices.inference.chatUsesLocal.description" })}
          note={
            canSwitchChat
              ? null
              : intl.formatMessage({ id: "anetServices.inference.chatUsesLocal.unavailable" })
          }
          checked={chatLocal}
          disabled={chatBusy || !canSwitchChat}
          onChange={(useLocal) => void setChatLocal(useLocal)}
        />
      </CardContent>
    </Card>
  );
}
