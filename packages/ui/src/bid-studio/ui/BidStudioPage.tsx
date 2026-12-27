import { useCallback, useState } from "react";
import { ChevronRight, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Progress } from "@/components/ui/progress.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useBidStudio, type BidStudioController } from "@/bid-studio/app/useBidStudio.js";
import type { BidJob, BidStudioOverview, IBidStudioService } from "@/bid-studio/contract.js";
import { gapText } from "@/bid-studio/domain/format.js";
import { AddBidDialog } from "@/bid-studio/ui/AddBidDialog.js";
import { BidDetail } from "@/bid-studio/ui/BidDetail.js";
import { ModelsTab } from "@/bid-studio/ui/ModelsTab.js";
import { Empty, Panel } from "@/bid-studio/ui/parts.js";
import { SamplesTab } from "@/bid-studio/ui/SamplesTab.js";

export function BidStudioPage({ service }: { service: IBidStudioService }) {
  const { intl } = useANetOneIntl();
  const controller = useBidStudio(service);
  const { overview, error } = controller;
  const [open, setOpen] = useState<string | null>(null);
  const back = useCallback(() => setOpen(null), []);
  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="bid-studio-page">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-border bg-surface px-3 py-2"
        >
          <p className="min-w-0 flex-1 text-ui-sm text-destructive">{error}</p>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={controller.clearError}
            aria-label={intl.formatMessage({ id: "bidStudio.dismiss" })}
          >
            <X />
          </Button>
        </div>
      ) : null}
      {overview?.job ? <JobStatus job={overview.job} controller={controller} /> : null}
      {!overview ? (
        <div className="flex justify-center py-10">
          <Spinner className="size-4" />
        </div>
      ) : open ? (
        <BidDetail key={open} id={open} controller={controller} onBack={back} />
      ) : (
        <Tabs defaultValue="bids">
          <TabsList>
            <TabsTrigger value="bids">
              {intl.formatMessage({ id: "bidStudio.tab.bids" })}
            </TabsTrigger>
            <TabsTrigger value="samples" data-testid="bid-studio-tab-samples">
              {intl.formatMessage({ id: "bidStudio.tab.samples" })}
            </TabsTrigger>
            <TabsTrigger value="models" data-testid="bid-studio-tab-models">
              {intl.formatMessage({ id: "bidStudio.tab.models" })}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="bids" className="pt-3">
            <BidsTab overview={overview} controller={controller} onOpen={setOpen} />
          </TabsContent>
          <TabsContent value="samples" className="pt-3">
            <SamplesTab overview={overview} controller={controller} />
          </TabsContent>
          <TabsContent value="models" className="pt-3">
            <ModelsTab overview={overview} controller={controller} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function BidsTab({
  overview,
  controller,
  onOpen,
}: {
  overview: BidStudioOverview;
  controller: BidStudioController;
  onOpen: (id: string) => void;
}) {
  const { intl } = useANetOneIntl();
  const t = (key: string) => intl.formatMessage({ id: `bidStudio.${key}` });
  const [adding, setAdding] = useState(false);
  const keyless = overview.settings.providers.some(
    (p) => !p.hasKey && overview.settings.seats.some((seat) => seat.providerId === p.id),
  );
  return (
    <Panel
      title={t("bids.title")}
      action={
        <Button onClick={() => setAdding(true)} data-testid="bid-studio-add-bid-open">
          <Plus />
          {t("bids.add")}
        </Button>
      }
    >
      {keyless ? <p className="text-ui-sm text-foreground-subtle">{t("bids.keyless")}</p> : null}
      {!overview.calibration?.useful ? (
        <p className="text-ui-sm text-foreground-subtle">{t("bids.uncalibrated")}</p>
      ) : null}
      {overview.projects.length === 0 ? (
        <Empty>{t("bids.empty")}</Empty>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border">
          {overview.projects.map((project) => {
            const before = gapText(project.before);
            const after = gapText(project.after);
            return (
              <li key={project.id}>
                <button
                  type="button"
                  className="flex w-full min-w-0 items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none"
                  onClick={() => onOpen(project.id)}
                  data-testid="bid-studio-bid-row"
                >
                  <span className="min-w-0 flex-1 truncate text-ui-base">{project.name}</span>
                  <span className="shrink-0 text-ui-sm text-foreground-subtle tabular-nums">
                    {after ?? before ?? t(project.before ? "bids.reviewed" : "bids.new")}
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-foreground-subtle"
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {adding ? (
        <AddBidDialog
          kind="bid"
          controller={controller}
          onClose={() => setAdding(false)}
          onAdded={onOpen}
        />
      ) : null}
    </Panel>
  );
}

function JobStatus({ job, controller }: { job: BidJob; controller: BidStudioController }) {
  const { intl } = useANetOneIntl();
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: `bidStudio.${key}` }, values);
  if (job.state === "done" || job.state === "cancelled") return null;
  if (job.state === "failed")
    return (
      <p
        role="alert"
        className="rounded-lg border border-border bg-surface px-3 py-2 text-ui-sm text-destructive"
      >
        {t(`error.${job.error ?? "failed"}`, { detail: job.errorDetail ?? "" })}
      </p>
    );
  const step = job.step;
  const text = step ? t(`step.${step.code}`, { round: step.round ?? 1 }) : t("step.start");
  const count = step?.total ? ` ${step.done ?? 0}/${step.total}` : "";
  return (
    <div
      className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"
      role="status"
      data-testid="bid-studio-job"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-ui-sm">
          {t(`job.${job.kind}`)} · {text}
          {count}
        </span>
        <Progress value={job.fraction * 100} />
      </div>
      <Button
        variant="ghost"
        onClick={() => void controller.run(() => controller.service.cancelJob())}
      >
        {t("stop")}
      </Button>
    </div>
  );
}
