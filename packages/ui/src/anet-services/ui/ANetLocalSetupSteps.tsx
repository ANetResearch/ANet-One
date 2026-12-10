import { ArrowRight, Check, Minus, X } from "lucide-react";
import type { ANetLocalSetupStep } from "@/anet-services/contract.js";
import { ANetCopyButton } from "@/anet-link/index.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  setupMarkOf,
  setupReasonTextId,
  setupStepTextId,
  type ANetSetupMark,
} from "@/anet-services/domain/inference.js";

/** 每种结果的图标：形状与文字一起表达状态，不用颜色区分。需要处理是中性提示，不是故障。 */
const MARK_ICON: Readonly<Record<ANetSetupMark, typeof Check>> = {
  complete: Check,
  action: ArrowRight,
  failed: X,
  skipped: Minus,
};

/** 核心给出的命令：原样显示在代码块中，附复制按钮。 */
function CommandBlock({ command, testId }: { command: string; testId: string }) {
  return (
    <div className="flex min-w-0 items-start gap-1 rounded-md border border-border bg-muted/40 py-1 pr-1 pl-2.5">
      <pre className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-ui-sm whitespace-pre text-foreground">
        <code data-testid={testId}>{command}</code>
      </pre>
      <ANetCopyButton
        value={command}
        copyLabelId="anetServices.node.copyCommand"
        copiedLabelId="anetServices.node.commandCopied"
        testId={`${testId}-copy`}
        compact
      />
    </div>
  );
}

/**
 * 节点初始化的逐步结果。已完成的一步只显示名称与核心的简短说明；需要处理或失败的一步另显示原因、
 * 核心的说明与要执行的命令；附带的建议（如设置恢复口令）原样显示。
 */
export function ANetLocalSetupSteps({ steps }: { steps: readonly ANetLocalSetupStep[] }) {
  const { intl } = useANetOneIntl();
  return (
    <ol className="flex flex-col gap-2.5" data-testid="anet-local-setup-steps">
      {steps.map((step) => {
        const mark = setupMarkOf(step);
        const Icon = MARK_ICON[mark];
        const nameId = setupStepTextId(step);
        const reasonId = setupReasonTextId(step);
        const attention = mark === "action" || mark === "failed";
        const testId = `anet-local-setup-step-${step.id}`;
        return (
          <li
            key={step.id}
            className="flex items-start gap-2 text-ui-sm"
            data-testid={testId}
            data-outcome={step.outcome}
          >
            <Icon className="mt-0.5 size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="min-w-0">
                <span className="text-foreground">
                  {nameId ? intl.formatMessage({ id: nameId }) : step.id}
                </span>
                <span className="text-foreground-subtle">
                  {" · "}
                  {intl.formatMessage({ id: `anetServices.node.outcome.${step.outcome}` })}
                  {!attention && step.detail ? ` · ${step.detail}` : ""}
                </span>
              </span>
              {attention && reasonId ? (
                <span className="text-foreground">{intl.formatMessage({ id: reasonId })}</span>
              ) : null}
              {attention && step.detail ? (
                <span className="break-words text-foreground-subtle">{step.detail}</span>
              ) : null}
              {step.command ? (
                <CommandBlock command={step.command} testId={`${testId}-command`} />
              ) : null}
              {step.advice ? (
                <div className="flex flex-col gap-1" data-testid={`${testId}-advice`}>
                  {step.advice.detail ? (
                    <span className="break-words text-foreground-subtle">{step.advice.detail}</span>
                  ) : null}
                  {step.advice.command ? (
                    <CommandBlock
                      command={step.advice.command}
                      testId={`${testId}-advice-command`}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
