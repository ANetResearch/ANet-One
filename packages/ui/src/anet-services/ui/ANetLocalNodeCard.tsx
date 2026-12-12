import { Rocket } from "lucide-react";
import { useState } from "react";
import type {
  ANetLocalNode,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
} from "@/anet-services/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  NODE_NAME_MAX,
  hubInputOf,
  isValidHubAddress,
  isValidNodeName,
  nodeViewOf,
} from "@/anet-services/domain/inference.js";
import { outcomeMessageOf, shortId } from "@/anet-services/domain/services.js";
import { ANetLocalField, ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { ANetLocalSetupSteps } from "@/anet-services/ui/ANetLocalSetupSteps.js";

interface SetupRun {
  readonly ok: boolean;
  readonly steps: readonly ANetLocalSetupStep[];
}

/**
 * 加入 hub 所需的两项：节点名称与 hub 地址（预填核心建议的地址）。核心在缺少或给错这两项时
 * 让 hub 一步为 needs_action；填写后带上它们再次运行初始化。格式要求在标题旁的 (i) 中，
 * 输入不符合要求时才在下方显示错误。
 */
function HubForm({
  suggestedHub,
  busy,
  onSubmit,
}: {
  suggestedHub: string;
  busy: boolean;
  onSubmit: (request: ANetLocalSetupRequest) => void;
}) {
  const { intl } = useANetOneIntl();
  const [name, setName] = useState("");
  const [hub, setHub] = useState(suggestedHub);
  const nameValid = isValidNodeName(name);
  const hubValid = isValidHubAddress(hub);
  const nameError = name.trim() !== "" && !nameValid;
  const hubError = hub.trim() !== "" && !hubValid;
  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-border p-3"
      data-testid="anet-local-setup-hub"
      onSubmit={(event) => {
        event.preventDefault();
        if (nameValid && hubValid) onSubmit({ hub: hub.trim(), name: name.trim() });
      }}
    >
      <p className="text-ui-sm font-medium text-foreground">
        <TitleWithHint hint={intl.formatMessage({ id: "anetServices.node.hubForm.description" })}>
          {intl.formatMessage({ id: "anetServices.node.step.hub" })}
        </TitleWithHint>
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Label htmlFor="anet-local-setup-name" className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.node.hubForm.name" })}
          </Label>
          <Input
            id="anet-local-setup-name"
            data-testid="anet-local-setup-name"
            value={name}
            maxLength={NODE_NAME_MAX * 2}
            aria-invalid={nameError || undefined}
            disabled={busy}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <Label htmlFor="anet-local-setup-address" className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.node.hubForm.hub" })}
          </Label>
          <Input
            id="anet-local-setup-address"
            data-testid="anet-local-setup-address"
            value={hub}
            inputMode="url"
            aria-invalid={hubError || undefined}
            disabled={busy}
            onChange={(event) => setHub(event.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-ui-xs text-foreground-subtle">
          {nameError
            ? intl.formatMessage({ id: "anetServices.node.hubForm.nameInvalid" })
            : hubError
              ? intl.formatMessage({ id: "anetServices.node.hubForm.hubInvalid" })
              : null}
        </p>
        <Button
          type="submit"
          size="sm"
          disabled={busy || !nameValid || !hubValid}
          data-testid="anet-local-setup-join"
        >
          {busy ? <Spinner className="size-3.5" /> : null}
          {intl.formatMessage({ id: "anetServices.node.hubForm.submit" })}
        </Button>
      </div>
    </form>
  );
}

/** 「在 ANet 上提供」：节点的 AID、hub、是否注册与运行，以及一键初始化（逐步显示结果）。 */
export function ANetLocalNodeCard({
  node,
  setupSupported,
  controller,
}: {
  node: ANetLocalNode | null;
  setupSupported: boolean;
  controller: Pick<ANetLocalController, "setupNode" | "pending" | "readOnly">;
}) {
  const { intl } = useANetOneIntl();
  const [run, setRun] = useState<SetupRun | null>(null);
  const busy = controller.pending.has("node");
  const runSetup = async (request?: ANetLocalSetupRequest) => {
    const reply = await controller.setupNode(request);
    if (reply.kind === "failed") {
      toast(intl.formatMessage({ id: "anetServices.change.failed" }));
      return;
    }
    if (reply.kind !== "done") return;
    const message = outcomeMessageOf(reply.result.result);
    if (message) {
      toast(intl.formatMessage({ id: message.id }, message.values));
      return;
    }
    setRun({ ok: reply.result.ok, steps: reply.result.steps });
  };
  const view = node ? nodeViewOf(node) : null;
  const hubInput = run ? hubInputOf(run.steps) : null;
  return (
    <Card data-testid="anet-local-node">
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.node.description" })}>
            {intl.formatMessage({ id: "anetServices.node.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {node && view ? (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.node.state" })}>
              <ANetLocalStatus shape={view.shape} testId="anet-local-node-state">
                {intl.formatMessage({ id: view.labelId })}
              </ANetLocalStatus>
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.node.aid" })}>
              <span className="min-w-0 truncate font-mono text-ui-sm" title={node.aid || undefined}>
                {node.aid
                  ? shortId(node.aid)
                  : intl.formatMessage({ id: "anetServices.node.noAid" })}
              </span>
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.node.hub" })}>
              <span className="min-w-0 truncate" title={node.hub || undefined}>
                {intl.formatMessage({ id: view.hubId })}
                {node.hub ? ` · ${node.hub}` : ""}
              </span>
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.node.offered" })}>
              <span className="tabular-nums" title={node.offered.join(", ") || undefined}>
                {node.offered.length}
              </span>
            </ANetLocalField>
          </dl>
        ) : (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetServices.loading" })}
          </div>
        )}
        {node && !node.running && node.message ? (
          <p className="text-ui-sm break-words text-foreground-subtle">{node.message}</p>
        ) : null}
        {controller.readOnly ? null : setupSupported ? (
          <div className="flex flex-col gap-3">
            <Button
              type="button"
              size="sm"
              variant={hubInput ? "outline" : "default"}
              className="w-fit"
              disabled={busy || !node}
              data-testid="anet-local-setup"
              onClick={() => void runSetup()}
            >
              {busy ? (
                <Spinner className="size-3.5" />
              ) : (
                <Rocket className="size-3.5" aria-hidden="true" />
              )}
              {intl.formatMessage({
                id: busy
                  ? "anetServices.node.setupRunning"
                  : run
                    ? "anetServices.node.setupAgain"
                    : "anetServices.node.setup",
              })}
            </Button>
            {run && run.steps.length > 0 ? (
              <div className="flex flex-col gap-3">
                <p className="text-ui-sm text-foreground" data-testid="anet-local-setup-summary">
                  {intl.formatMessage({
                    id: run.ok
                      ? "anetServices.node.setupComplete"
                      : "anetServices.node.setupIncomplete",
                  })}
                </p>
                <ANetLocalSetupSteps steps={run.steps} />
                {hubInput ? (
                  <HubForm
                    key={hubInput.suggestedHub}
                    suggestedHub={hubInput.suggestedHub}
                    busy={busy}
                    onSubmit={(request) => void runSetup(request)}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-ui-sm text-foreground-subtle" data-testid="anet-local-setup-older">
            {intl.formatMessage({ id: "anetServices.node.setupOlder" })}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
