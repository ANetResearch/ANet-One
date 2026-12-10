import { Check, Send } from "lucide-react";
import { useState } from "react";
import type { ANetLocalTryResult } from "@/anet-services/contract.js";
import { Button } from "@/components/ui/button.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import { refusalMessageOf } from "@/anet-services/domain/services.js";
import { useMessageText } from "@/anet-services/ui/feedback.js";

const MAX_TEXT = 4000;

function TryOutput({ result }: { result: ANetLocalTryResult }) {
  const { intl } = useANetOneIntl();
  const text = useMessageText();
  if (result.outcome === "refused") {
    return (
      <p
        className="text-ui-sm break-words text-foreground-subtle"
        data-testid="anet-local-try-refused"
      >
        {text(refusalMessageOf(result.refusal))}
        {result.refusal.detail ? ` (${result.refusal.detail})` : ""}
      </p>
    );
  }
  const meta = [
    result.model,
    intl.formatMessage({ id: "anetServices.try.duration" }, { ms: Math.round(result.ms) }),
  ]
    .filter(Boolean)
    .join(" · ");
  const output = result.output;
  return (
    <div className="flex flex-col gap-1.5" data-testid="anet-local-try-output">
      {output.kind === "reply" ? (
        <p className="text-ui-base break-words whitespace-pre-wrap text-foreground">
          {output.text}
        </p>
      ) : output.kind === "summary" ? (
        <>
          {output.title ? (
            <p className="text-ui-base font-semibold text-foreground">{output.title}</p>
          ) : null}
          <p className="text-ui-base break-words text-foreground">{output.summary}</p>
          {output.todos.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {output.todos.map((todo, index) => (
                <li key={index} className="flex items-start gap-2 text-ui-sm text-foreground">
                  <Check
                    className="mt-0.5 size-3.5 shrink-0 text-foreground-subtle"
                    aria-hidden="true"
                  />
                  {todo}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : output.kind === "intent" ? (
        <p className="text-ui-base text-foreground">
          {intl.formatMessage(
            { id: "anetServices.try.intent" },
            {
              mode: output.mode,
              confidence: output.confidence === null ? "—" : output.confidence.toFixed(2),
            },
          )}
        </p>
      ) : (
        <p className="text-ui-base text-foreground">
          {intl.formatMessage(
            { id: "anetServices.try.embedding" },
            { dimension: output.dimension, count: output.count },
          )}
        </p>
      )}
      <p className="text-ui-xs text-foreground-subtle">{meta}</p>
    </div>
  );
}

/** 本机试用：以这台电脑的身份调用一项文字能力。结果只在本页显示，不保存。 */
export function ANetLocalTryOut({
  capability,
  controller,
}: {
  capability: string;
  controller: Pick<ANetLocalController, "tryService" | "pending">;
}) {
  const { intl } = useANetOneIntl();
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ANetLocalTryResult | null>(null);
  const busy = controller.pending.has(`try:${capability}`);
  const trimmed = input.trim();
  const tooLong = [...trimmed].length > MAX_TEXT;
  const run = async () => {
    setResult(null);
    const reply = await controller.tryService({ capability, text: trimmed });
    if (reply.kind === "failed") {
      toast(intl.formatMessage({ id: "anetServices.change.failed" }));
      return;
    }
    if (reply.kind === "done") setResult(reply.result);
  };
  return (
    <div className="flex flex-col gap-2" data-testid={`anet-local-try-${capability}`}>
      <div className="flex items-end gap-2">
        <Textarea
          value={input}
          rows={2}
          className="min-h-14"
          aria-label={intl.formatMessage({ id: "anetServices.try.input" })}
          placeholder={intl.formatMessage({ id: "anetServices.try.placeholder" })}
          onChange={(event) => setInput(event.target.value)}
        />
        <Button
          type="button"
          size="sm"
          disabled={busy || trimmed === "" || tooLong}
          data-testid={`anet-local-try-run-${capability}`}
          onClick={() => void run()}
        >
          {busy ? (
            <Spinner className="size-3.5" />
          ) : (
            <Send className="size-3.5" aria-hidden="true" />
          )}
          {intl.formatMessage({ id: "anetServices.try.run" })}
        </Button>
      </div>
      <p className="text-ui-xs text-foreground-subtle">
        {intl.formatMessage(
          {
            id: tooLong ? "anetServices.try.tooLong" : "anetServices.try.hint",
          },
          { max: MAX_TEXT },
        )}
      </p>
      {result ? <TryOutput result={result} /> : null}
    </div>
  );
}
