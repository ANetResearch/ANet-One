import { useState } from "react";
import { FlaskConical, KeyRound, Trash2 } from "lucide-react";
import type {
  ANetLocalEngines,
  ANetLocalProviderId,
  ANetLocalProviders,
} from "@/anet-services/contract.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  baseUrlError,
  detectedChoicesOf,
  keyInputError,
  keySubmissionOf,
} from "@/anet-services/domain/providers.js";
import { refusalMessageOf, type ANetLocalConfirmation } from "@/anet-services/domain/services.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import { ANetLocalLoading } from "@/anet-services/ui/ANetLocalSectionFrame.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { useMessageText, useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

type Controller = Pick<
  ANetLocalController,
  "changeProvider" | "testProvider" | "pending" | "readOnly"
>;

/**
 * 密钥输入：只写。输入框中的密钥在发送时先清空，再发往 Host；之后它不在任何界面状态中。
 * 已有密钥时显示「已配置」与替换、清除，从不显示或读回密钥本身。
 */
function KeyField({
  provider,
  name,
  configured,
  controller,
  onClear,
}: {
  provider: "minimax" | "openai";
  name: string;
  configured: boolean;
  controller: Controller;
  onClear: () => void;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [draft, setDraft] = useState("");
  const busy = controller.pending.has(`provider:${provider}`);
  const problem = draft === "" ? null : keyInputError(draft);
  const id = `anet-local-key-${provider}`;
  const submit = async () => {
    const submission = keySubmissionOf(provider, draft);
    if (!submission) return;
    // 先清空输入框，再发送：发送期间与之后的界面状态中都没有密钥。
    setDraft(submission.nextDraft);
    if (feedback(await controller.changeProvider(submission.change))) {
      toast(intl.formatMessage({ id: "anetServices.providers.keySaved" }, { name }));
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "anetServices.providers.key" })}
      </Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          type="password"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 font-mono"
          value={draft}
          placeholder={intl.formatMessage({
            id: configured
              ? "anetServices.providers.keyReplacePlaceholder"
              : "anetServices.providers.keyPlaceholder",
          })}
          aria-invalid={problem !== null}
          data-testid={id}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void submit();
          }}
        />
        <Button
          type="button"
          size="sm"
          disabled={busy || draft === "" || problem !== null}
          data-testid={`${id}-save`}
          onClick={() => void submit()}
        >
          <KeyRound className="size-3.5" aria-hidden="true" />
          {intl.formatMessage({
            id: configured ? "anetServices.providers.keyReplace" : "anetServices.providers.keySet",
          })}
        </Button>
        {configured ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            data-testid={`${id}-clear`}
            onClick={onClear}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetServices.providers.keyClear" })}
          </Button>
        ) : null}
      </div>
      {problem ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: `anetServices.providers.keyInvalid.${problem}` })}
        </p>
      ) : (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetServices.providers.keyHint" })}
        </p>
      )}
    </div>
  );
}

/** 非机密的文字设置：失去焦点或回车时发送，与核心的值相同则不发送。 */
function TextSetting({
  id,
  label,
  value,
  disabled,
  validate,
  onSave,
}: {
  id: string;
  label: string;
  value: string;
  disabled: boolean;
  validate?: (text: string) => string | null;
  onSave: (text: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  const problem = draft !== null && validate ? validate(draft) : null;
  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next !== value && !(validate && validate(next))) onSave(next);
  };
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-ui-sm text-foreground-subtle">
        {label}
      </Label>
      <Input
        id={id}
        value={shown}
        disabled={disabled}
        spellCheck={false}
        aria-invalid={problem !== null}
        data-testid={id}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
      {problem ? <p className="text-ui-sm text-foreground-subtle">{problem}</p> : null}
    </div>
  );
}

function TestButton({
  provider,
  controller,
}: {
  provider: ANetLocalProviderId;
  controller: Controller;
}) {
  const { intl } = useANetOneIntl();
  const text = useMessageText();
  const [result, setResult] = useState<string | null>(null);
  const run = async () => {
    setResult(null);
    const reply = await controller.testProvider(provider);
    if (reply.kind === "offline") return;
    if (reply.kind === "failed") {
      setResult(intl.formatMessage({ id: "anetServices.change.failed" }));
      return;
    }
    setResult(
      reply.result.outcome === "done"
        ? intl.formatMessage(
            { id: "anetServices.providers.testDone" },
            { ms: reply.result.ms, reply: reply.result.reply.slice(0, 120) },
          )
        : text(refusalMessageOf(reply.result.refusal)),
    );
  };
  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-fit"
        disabled={controller.pending.has(`test:${provider}`)}
        data-testid={`anet-local-test-${provider}`}
        onClick={() => void run()}
      >
        <FlaskConical className="size-3.5" aria-hidden="true" />
        {intl.formatMessage({ id: "anetServices.providers.test" })}
      </Button>
      {result ? (
        <p className="text-ui-sm break-words text-foreground-subtle" role="status">
          {result}
        </p>
      ) : null}
    </div>
  );
}

/**
 * 模型服务商（specs/anet-local-core-link.md「Models section」）：MiniMax 与 OpenAI 兼容接口的密钥
 * （设置、替换、清除；只写）、模型与语音，本机语音合成的声音，检测到的本机 OpenAI 兼容服务，以及
 * 一次测试调用。手机远控只显示是否已配置。
 */
export function ANetLocalProvidersCard({
  providers,
  engines,
  controller,
}: {
  providers: ANetLocalProviders | null;
  engines: ANetLocalEngines | null;
  controller: Controller;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [confirmation, setConfirmation] = useState<ANetLocalConfirmation | null>(null);
  const { readOnly } = controller;
  const send = async (change: Parameters<Controller["changeProvider"]>[0]) =>
    feedback(await controller.changeProvider(change));
  const detected = detectedChoicesOf(engines);
  const urlProblem = (text: string) =>
    baseUrlError(text) ? intl.formatMessage({ id: "anetServices.providers.baseUrlInvalid" }) : null;
  const configuredText = (configured: boolean) =>
    intl.formatMessage({
      id: configured ? "anetServices.providers.configured" : "anetServices.providers.notConfigured",
    });
  const minimaxName = intl.formatMessage({ id: "anetServices.engine.minimax" });
  const openaiName = intl.formatMessage({ id: "anetServices.engine.openai" });

  return (
    <Card data-testid="anet-local-providers">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "anetServices.providers.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "anetServices.providers.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {providers === null ? (
          <ANetLocalLoading />
        ) : (
          <>
            {providers.minimax ? (
              <section
                className="flex flex-col gap-3"
                data-testid="anet-local-provider-minimax"
                data-configured={providers.minimax.configured}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-ui-base font-semibold text-foreground">{minimaxName}</h3>
                  <ANetLocalStatus shape={providers.minimax.configured ? "solid" : "hollow"}>
                    {configuredText(providers.minimax.configured)}
                  </ANetLocalStatus>
                </div>
                {readOnly ? null : (
                  <>
                    <KeyField
                      provider="minimax"
                      name={minimaxName}
                      configured={providers.minimax.configured}
                      controller={controller}
                      onClear={() =>
                        setConfirmation({
                          kind: "clear-key",
                          provider: "minimax",
                          name: minimaxName,
                        })
                      }
                    />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <TextSetting
                        id="anet-local-minimax-model"
                        label={intl.formatMessage({ id: "anetServices.providers.chatModel" })}
                        value={providers.minimax.chatModel}
                        disabled={controller.pending.has("provider:minimax")}
                        onSave={(chatModel) => void send({ provider: "minimax", chatModel })}
                      />
                      <TextSetting
                        id="anet-local-minimax-voice"
                        label={intl.formatMessage({ id: "anetServices.providers.voice" })}
                        value={providers.minimax.voice}
                        disabled={controller.pending.has("provider:minimax")}
                        onSave={(voice) => void send({ provider: "minimax", voice })}
                      />
                    </div>
                    {providers.minimax.configured ? (
                      <TestButton provider="minimax" controller={controller} />
                    ) : null}
                  </>
                )}
              </section>
            ) : null}
            {providers.openai ? (
              <section
                className="flex flex-col gap-3 border-t border-border pt-4"
                data-testid="anet-local-provider-openai"
                data-configured={providers.openai.configured}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-ui-base font-semibold text-foreground">{openaiName}</h3>
                  <ANetLocalStatus shape={providers.openai.configured ? "solid" : "hollow"}>
                    {configuredText(providers.openai.configured)}
                  </ANetLocalStatus>
                </div>
                {readOnly ? null : (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <TextSetting
                        id="anet-local-openai-url"
                        label={intl.formatMessage({ id: "anetServices.providers.baseUrl" })}
                        value={providers.openai.baseURL}
                        disabled={controller.pending.has("provider:openai")}
                        validate={urlProblem}
                        onSave={(baseURL) => void send({ provider: "openai", baseURL })}
                      />
                      <TextSetting
                        id="anet-local-openai-model"
                        label={intl.formatMessage({ id: "anetServices.providers.model" })}
                        value={providers.openai.model}
                        disabled={controller.pending.has("provider:openai")}
                        onSave={(model) => void send({ provider: "openai", model })}
                      />
                    </div>
                    <KeyField
                      provider="openai"
                      name={openaiName}
                      configured={providers.openai.hasKey}
                      controller={controller}
                      onClear={() =>
                        setConfirmation({ kind: "clear-key", provider: "openai", name: openaiName })
                      }
                    />
                    {detected.length > 0 ? (
                      <div className="flex flex-col gap-1.5" data-testid="anet-local-detected">
                        <span className="text-ui-sm text-foreground-subtle">
                          {intl.formatMessage({ id: "anetServices.providers.detected" })}
                        </span>
                        <ul className="flex flex-col divide-y divide-border">
                          {detected.map((choice) => {
                            const inUse =
                              choice.baseURL === providers.openai?.baseURL &&
                              choice.model === providers.openai?.model;
                            return (
                              <li
                                key={`${choice.baseURL} ${choice.model}`}
                                className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                              >
                                <span className="min-w-0 text-ui-sm text-foreground">
                                  {choice.name} · <span className="font-mono">{choice.model}</span>
                                  <span className="ml-2 font-mono text-ui-xs text-foreground-subtle">
                                    {choice.baseURL}
                                  </span>
                                </span>
                                {inUse ? (
                                  <span className="text-ui-sm text-foreground-subtle">
                                    {intl.formatMessage({ id: "anetServices.providers.inUse" })}
                                  </span>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={controller.pending.has("provider:openai")}
                                    onClick={() =>
                                      void send({
                                        provider: "openai",
                                        baseURL: choice.baseURL,
                                        model: choice.model,
                                      })
                                    }
                                  >
                                    {intl.formatMessage({ id: "anetServices.providers.use" })}
                                  </Button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null}
                    {providers.openai.configured ? (
                      <TestButton provider="openai" controller={controller} />
                    ) : null}
                  </>
                )}
              </section>
            ) : null}
            {providers.apple && !readOnly ? (
              <section
                className="flex flex-col gap-2 border-t border-border pt-4"
                data-testid="anet-local-provider-apple"
              >
                <h3 className="text-ui-base font-semibold text-foreground">
                  {intl.formatMessage({ id: "anetServices.engine.apple" })}
                </h3>
                <Label
                  htmlFor="anet-local-apple-voice"
                  className="text-ui-sm text-foreground-subtle"
                >
                  {intl.formatMessage({ id: "anetServices.providers.appleVoice" })}
                </Label>
                <Select
                  value={providers.apple.voice || "__default"}
                  disabled={controller.pending.has("provider:apple")}
                  onValueChange={(voice) =>
                    void send({ provider: "apple", voice: voice === "__default" ? "" : voice })
                  }
                >
                  <SelectTrigger id="anet-local-apple-voice" className="w-full sm:w-80">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__default">
                      {intl.formatMessage({ id: "anetServices.providers.appleVoiceDefault" })}
                    </SelectItem>
                    {providers.apple.voices.map((voice) => (
                      <SelectItem key={voice.id} value={voice.id}>
                        {voice.name} ({voice.language})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </section>
            ) : null}
          </>
        )}
      </CardContent>
      <ANetLocalConfirmDialog
        confirmation={confirmation}
        onCancel={() => setConfirmation(null)}
        onConfirm={(confirmed) => {
          setConfirmation(null);
          if (confirmed.kind === "clear-key") {
            void send({ provider: confirmed.provider, key: null });
          }
        }}
      />
    </Card>
  );
}
