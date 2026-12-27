import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { BidStudioController } from "@/bid-studio/app/useBidStudio.js";
import type { BidStudioOverview } from "@/bid-studio/contract.js";
import { signed } from "@/bid-studio/domain/format.js";
import { AddBidDialog } from "@/bid-studio/ui/AddBidDialog.js";
import { DataTable, Empty, Panel, Stat } from "@/bid-studio/ui/parts.js";

/** 与 Host 的 MIN_SAMPLES 一致；Host 仍会再次检查。 */
const MIN_SAMPLES = 6;

export function SamplesTab({
  overview,
  controller,
}: {
  overview: BidStudioOverview;
  controller: BidStudioController;
}) {
  const { intl } = useANetOneIntl();
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: `bidStudio.${key}` }, values);
  const [adding, setAdding] = useState(false);
  const { samples, calibration, job } = overview;
  const busy = job?.state === "running";
  // 归纳结果用 S1、S2 指代样本；表格带上同样的编号。
  const codeOf = new Map(
    calibration?.points.map((point, index) => [point.sampleId, `S${index + 1}`]),
  );
  const predictedOf = new Map(
    calibration?.points.map((point) => [point.sampleId, point.predicted]),
  );
  const result = calibration?.result;
  return (
    <div className="flex flex-col gap-6">
      <Panel
        title={t("samples.title")}
        testId="bid-studio-samples"
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setAdding(true)}
              data-testid="bid-studio-add-sample-open"
            >
              <Plus />
              {t("samples.add")}
            </Button>
            <Button
              disabled={busy || samples.length < MIN_SAMPLES}
              onClick={() =>
                void controller.run(() => controller.service.startJob({ kind: "calibrate" }))
              }
              data-testid="bid-studio-calibrate"
            >
              {t("calibrate.start")}
            </Button>
          </div>
        }
      >
        <p className="text-ui-sm text-foreground-subtle">
          {t("samples.description", { min: MIN_SAMPLES })}
        </p>
        {samples.length === 0 ? (
          <Empty>{t("samples.empty")}</Empty>
        ) : (
          <DataTable
            head={["name", "score", "line", "gap", "predicted", "characters"]
              .map((k) => t(`col.${k}`))
              .concat("")}
            numeric={[1, 2, 3, 4, 5]}
            rows={samples.map((sample) => {
              const predicted = predictedOf.get(sample.id);
              return {
                key: sample.id,
                cells: [
                  [codeOf.get(sample.id), sample.name].filter(Boolean).join(" · "),
                  `${sample.score} / ${sample.fullScore}`,
                  sample.lineScore,
                  signed(sample.gap),
                  predicted === undefined ? "—" : signed(predicted),
                  sample.characters,
                  <Button
                    key="remove"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("remove")}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(t("remove.confirm", { name: sample.name })))
                        void controller.run(() => controller.service.removeSample(sample.id));
                    }}
                  >
                    <Trash2 />
                  </Button>,
                ],
              };
            })}
          />
        )}
      </Panel>
      {calibration && result ? (
        <Panel title={t("calibration.title")} testId="bid-studio-calibration">
          <p className="text-ui-sm text-foreground" role="status">
            {t(calibration.useful ? "calibration.useful" : "calibration.useless")}
            {calibration.stale ? ` ${t("calibration.stale")}` : ""}
          </p>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Stat
              label={t("calibration.error")}
              value={`± ${(result.error ?? 0).toFixed(1)}`}
              note={t("calibration.error.note")}
            />
            <Stat
              label={t("calibration.baseline")}
              value={`± ${(result.baselineError ?? 0).toFixed(1)}`}
              note={t("calibration.baseline.note")}
            />
            <Stat
              label={t("calibration.rank")}
              value={(result.rankCorrelation ?? 0).toFixed(2)}
              note={t("calibration.rank.note")}
            />
            <Stat
              label={t("calibration.feature")}
              value={result.feature ? t(`feature.${result.feature}`) : "—"}
              note={t("calibration.samples", { count: result.samples })}
            />
          </div>
          <p className="text-ui-sm text-foreground">{calibration.criteria.summary}</p>
          <DataTable
            head={["criterion", "weight", "high", "low", "evidence"].map((k) => t(`col.${k}`))}
            numeric={[1]}
            rows={calibration.criteria.criteria.map((criterion) => ({
              key: criterion.name,
              cells: [
                <span key="name" className="block min-w-32">
                  {criterion.name}
                </span>,
                criterion.weight,
                criterion.high,
                criterion.low,
                criterion.evidence,
              ],
            }))}
          />
        </Panel>
      ) : null}
      {adding ? (
        <AddBidDialog kind="sample" controller={controller} onClose={() => setAdding(false)} />
      ) : null}
    </div>
  );
}
