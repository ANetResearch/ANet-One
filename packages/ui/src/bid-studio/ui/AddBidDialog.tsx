import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { BidStudioController } from "@/bid-studio/app/useBidStudio.js";
import { DocumentTextError, readBidDocument } from "@/bid-studio/domain/documentText.js";
import { Field, FilePick } from "@/bid-studio/ui/parts.js";

/** 添加待评标书（bid）或带真实得分的样本（sample）。 */
export function AddBidDialog({
  kind,
  controller,
  onClose,
  onAdded,
}: {
  kind: "bid" | "sample";
  controller: BidStudioController;
  onClose: () => void;
  onAdded?: (projectId: string) => void;
}) {
  const { intl } = useANetOneIntl();
  const t = (id: string) => intl.formatMessage({ id: `bidStudio.${id}` });
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [tender, setTender] = useState<File | null>(null);
  const [bid, setBid] = useState<File | null>(null);
  const [score, setScore] = useState("");
  const [line, setLine] = useState("");
  const [full, setFull] = useState("100");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const numbers = [score, line, full].map(Number);
  const scored =
    kind === "bid" ||
    ([score, line, full].every((value) => value.trim() !== "") &&
      numbers.every((value) => Number.isFinite(value) && value >= 0) &&
      numbers[0]! <= numbers[2]! &&
      numbers[1]! <= numbers[2]! &&
      numbers[1]! > 0);
  const ready = name.trim() !== "" && tender !== null && bid !== null && scored && !busy;

  const submit = async () => {
    if (!tender || !bid) return;
    setBusy(true);
    setProblem(null);
    try {
      const documents = {
        name: name.trim(),
        tender: await readBidDocument(tender),
        bid: await readBidDocument(bid),
      };
      if (kind === "sample")
        await controller.service.addSample({
          ...documents,
          score: numbers[0]!,
          lineScore: numbers[1]!,
          fullScore: numbers[2]!,
        });
      else {
        const project = await controller.service.addProject({ ...documents, company });
        onAdded?.(project.id);
      }
      await controller.run(async () => {});
      onClose();
    } catch (error) {
      setProblem(
        error instanceof DocumentTextError
          ? t(`file.error.${error.code}`)
          : error instanceof Error
            ? error.message
            : String(error),
      );
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => (open || busy ? undefined : onClose())}>
      <DialogContent className="max-w-lg" data-testid={`bid-studio-add-${kind}`}>
        <DialogHeader>
          <DialogTitle>{t(`add.${kind}.title`)}</DialogTitle>
          <DialogDescription>{t(`add.${kind}.description`)}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <Field label={t("add.name")}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="bid-studio-name"
            />
          </Field>
          <FilePick
            label={t("add.tender")}
            file={tender}
            onPick={setTender}
            testId="bid-studio-tender"
          />
          <FilePick
            label={t("add.bid")}
            hint={t("add.bid.hint")}
            file={bid}
            onPick={setBid}
            testId="bid-studio-bid"
          />
          {kind === "bid" ? (
            <Field label={t("add.company")} hint={t("add.company.hint")}>
              <Input value={company} onChange={(e) => setCompany(e.target.value)} />
            </Field>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Field label={t("add.score")}>
                  <Input
                    inputMode="decimal"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    data-testid="bid-studio-score"
                  />
                </Field>
                <Field label={t("add.line")}>
                  <Input
                    inputMode="decimal"
                    value={line}
                    onChange={(e) => setLine(e.target.value)}
                    data-testid="bid-studio-line"
                  />
                </Field>
                <Field label={t("add.full")}>
                  <Input
                    inputMode="decimal"
                    value={full}
                    onChange={(e) => setFull(e.target.value)}
                  />
                </Field>
              </div>
              <p className="text-ui-xs text-foreground-subtle">{t("add.line.hint")}</p>
            </>
          )}
          {problem ? (
            <p role="alert" className="text-ui-sm text-destructive">
              {problem}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t("cancel")}
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={!ready}
            data-testid="bid-studio-add-submit"
          >
            {busy ? <Spinner className="size-3.5" /> : null}
            {t(busy ? "add.reading" : "add.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
