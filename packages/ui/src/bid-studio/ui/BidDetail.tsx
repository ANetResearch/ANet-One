import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Gauge,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { BidStudioController } from "@/bid-studio/app/useBidStudio.js";
import type { BidPrediction, BidProjectView } from "@/bid-studio/contract.js";
import { base64Bytes, gapText } from "@/bid-studio/domain/format.js";
import { DataTable, Empty, Stat } from "@/bid-studio/ui/parts.js";

/** 第三轮只在版面还有余地时进行。 */
const ROUNDS = 3;

export function BidDetail({
  id,
  controller,
  onBack,
}: {
  id: string;
  controller: BidStudioController;
  onBack: () => void;
}) {
  const { intl } = useANetOneIntl();
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: `bidStudio.${key}` }, values);
  const platform = usePlatform();
  const [project, setProject] = useState<BidProjectView | null>(null);
  const { service, revision, overview, run, showError } = controller;
  useEffect(() => {
    let active = true;
    service.getProject(id).then(
      (next) => {
        if (!active) return;
        if (next) setProject(next);
        else onBack();
      },
      (reason: unknown) => {
        if (active) showError(reason);
      },
    );
    return () => {
      active = false;
    };
  }, [id, onBack, revision, service, showError]);

  if (!project)
    return (
      <div className="flex justify-center py-10">
        <Spinner className="size-4" />
      </div>
    );

  const busy = overview?.job?.state === "running";
  const { review, optimization } = project;
  const now = optimization?.after ?? review?.prediction ?? null;
  const findings = optimization?.findings ?? review?.findings ?? [];
  const save = (data: ArrayBuffer, name: string) =>
    platform.saveFile?.({ data, suggestedName: name });
  // 提出过修改但从未被采纳的章节。
  const adopted = new Set(optimization?.changes.map((change) => change.title));
  const unresolved = new Set(
    optimization?.rejected
      .filter((item) => !item.whole && !adopted.has(item.title))
      .map((item) => item.title),
  ).size;
  // 优化后同时显示前后两个版本的数值。
  const versions = (pick: (p: BidPrediction) => string): ReactNode =>
    optimization ? (
      <span className="inline-flex items-center gap-1.5">
        {pick(optimization.before)}
        <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
        {pick(optimization.after)}
      </span>
    ) : review ? (
      pick(review.prediction)
    ) : (
      "—"
    );

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="bid-studio-detail">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={t("back")}>
          <ChevronLeft />
        </Button>
        <h2 className="min-w-0 flex-1 truncate text-ui-lg font-semibold">{project.name}</h2>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => void run(() => service.startJob({ kind: "review", projectId: id }))}
          data-testid="bid-studio-review"
        >
          <Gauge />
          {t(review ? "review.again" : "review.start")}
        </Button>
        <Button
          disabled={busy}
          onClick={() =>
            void run(() => service.startJob({ kind: "optimize", projectId: id, rounds: ROUNDS }))
          }
          data-testid="bid-studio-optimize"
        >
          <Sparkles />
          {t("optimize.start")}
        </Button>
        {review ? (
          <Button
            variant="ghost"
            onClick={() =>
              void run(async () => {
                const file = await service.exportReport(id);
                if (file)
                  await save(
                    new TextEncoder().encode(file.text).buffer as ArrayBuffer,
                    file.fileName,
                  );
              })
            }
          >
            <FileText />
            {t("export.report")}
          </Button>
        ) : null}
        {optimization ? (
          <Button
            variant="ghost"
            onClick={() =>
              void run(async () => {
                const file = await service.exportBid(id);
                if (file) await save(base64Bytes(file.base64), file.fileName);
              })
            }
            data-testid="bid-studio-export"
          >
            <Download />
            {t("export.bid")}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("remove")}
          onClick={() => {
            if (!window.confirm(t("remove.confirm", { name: project.name }))) return;
            void run(() => service.removeProject(id)).then((ok) => (ok ? onBack() : undefined));
          }}
        >
          <Trash2 />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat
          label={t("stat.gap")}
          value={
            now
              ? now.gap === null
                ? "—"
                : versions((p) => gapText({ ...p, margin: null }) ?? "—")
              : "—"
          }
          note={
            now?.gap === null || !now
              ? t("stat.gap.none")
              : t("stat.gap.margin", { margin: (now.margin ?? 0).toFixed(1) })
          }
        />
        {optimization ? (
          // 整篇评分的波动大于改写带来的变化，优化后只展示逐节盲比；指数见导出的报告。
          <Stat
            label={t("stat.panel")}
            value={t("stat.panel.value", {
              kept: optimization.changes.length,
              total: optimization.changes.length + unresolved,
            })}
            note={t("stat.panel.note")}
          />
        ) : (
          <Stat
            label={t("stat.index")}
            value={versions((p) => p.index.toFixed(1))}
            note={t("stat.index.note")}
          />
        )}
        <Stat
          label={t("stat.volume")}
          value={versions((p) => String(p.characters))}
          note={versions((p) => t("stat.pages", { pages: p.pages }))}
        />
        <Stat
          label={t("stat.holdout")}
          value={
            optimization?.holdout
              ? t("stat.holdout.value", {
                  wins: optimization.holdout.wins,
                  total:
                    optimization.holdout.wins +
                    optimization.holdout.losses +
                    optimization.holdout.ties,
                })
              : "—"
          }
          note={t("stat.holdout.note")}
        />
      </div>
      <p className="text-ui-xs text-foreground-subtle">{t("disclaimer")}</p>

      {!review ? (
        <Empty>{t("review.empty")}</Empty>
      ) : (
        <Tabs defaultValue="items" className="min-w-0">
          <TabsList>
            <TabsTrigger value="items">{t("tab.items")}</TabsTrigger>
            <TabsTrigger value="issues">{t("tab.issues")}</TabsTrigger>
            <TabsTrigger value="guards">{t("tab.guards", { count: findings.length })}</TabsTrigger>
            {optimization ? (
              <TabsTrigger value="changes" data-testid="bid-studio-changes-tab">
                {t("tab.changes", { count: optimization.changes.length })}
              </TabsTrigger>
            ) : null}
          </TabsList>
          <TabsContent value="items" className="flex flex-col gap-4 pt-3">
            {Object.entries(review.reports).map(([judge, report]) => (
              <div key={judge} className="flex flex-col gap-2">
                <h4 className="text-ui-sm text-foreground-subtle">
                  {t("judge.heading", { judge, score: report.score.toFixed(1) })}
                </h4>
                <DataTable
                  head={["item", "points", "depth", "breadth", "fit", "missing"].map((k) =>
                    t(`col.${k}`),
                  )}
                  numeric={[1, 2, 3, 4]}
                  rows={report.items.map((item) => ({
                    key: item.name,
                    cells: [
                      item.name,
                      item.points,
                      item.depth.toFixed(0),
                      item.breadth.toFixed(0),
                      item.fit.toFixed(0),
                      item.missing.join("；") || "—",
                    ],
                  }))}
                />
              </div>
            ))}
          </TabsContent>
          <TabsContent value="issues" className="pt-3">
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {Object.entries(review.reports).flatMap(([judge, report]) =>
                report.issues.map((issue, index) => (
                  <li key={`${judge}-${index}`} className="flex flex-col gap-1 px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={issue.severity === "high" ? "default" : "outline"}>
                        {t(`severity.${issue.severity}`)}
                      </Badge>
                      <span className="text-ui-sm text-foreground-subtle">
                        {issue.item} · {judge}
                      </span>
                    </div>
                    <p className="text-ui-base text-foreground">{issue.problem}</p>
                    {issue.quote ? (
                      <p className="text-ui-sm text-foreground-subtle">“{issue.quote}”</p>
                    ) : null}
                    <p className="text-ui-sm text-foreground">{issue.suggestion}</p>
                  </li>
                )),
              )}
            </ul>
          </TabsContent>
          <TabsContent value="guards" className="pt-3">
            {findings.length === 0 ? (
              <Empty>{t("guards.empty")}</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
                {findings.map((finding) => (
                  <li
                    key={`${finding.kind}-${finding.detail}`}
                    className="flex flex-col gap-1 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant={finding.severity === "high" ? "default" : "outline"}>
                        {t(`severity.${finding.severity}`)}
                      </Badge>
                      <span className="text-ui-base">{finding.detail}</span>
                    </div>
                    {finding.quote ? (
                      <p className="text-ui-sm text-foreground-subtle">“{finding.quote}”</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          {optimization ? (
            <TabsContent value="changes" className="flex flex-col gap-3 pt-3">
              <Needs project={project} title={t("needs.title")} />
              <Checks project={project} />
              {optimization.changes.length === 0 ? <Empty>{t("changes.empty")}</Empty> : null}
              {optimization.changes.map((change) => (
                <Collapsible key={change.sectionId} className="rounded-lg border border-border">
                  <CollapsibleTrigger className="group flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-surface-hover">
                    <ChevronRight
                      className="size-4 shrink-0 text-foreground-subtle transition-transform group-data-[state=open]:rotate-90"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-ui-base">{change.title}</span>
                    <span className="shrink-0 text-ui-sm text-foreground-subtle tabular-nums">
                      {t("changes.length", {
                        before: change.before.length,
                        after: change.after.length,
                      })}
                    </span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="flex flex-col gap-3 border-t border-border p-3">
                    <p className="text-ui-sm text-foreground-subtle">
                      {t("changes.votes", {
                        wins: change.votes.wins,
                        losses: change.votes.losses,
                        ties: change.votes.ties,
                      })}
                    </p>
                    <ul className="list-disc pl-5 text-ui-sm text-foreground">
                      {change.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                    <div className="grid gap-3 lg:grid-cols-2">
                      {(["before", "after"] as const).map((side) => (
                        <div key={side} className="flex min-w-0 flex-col gap-1">
                          <span className="text-ui-xs text-foreground-subtle">
                            {t(`changes.${side}`)}
                          </span>
                          <div className="max-h-96 overflow-y-auto rounded-md border border-border bg-surface p-3 text-ui-sm whitespace-pre-wrap">
                            {change[side]}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}
              {optimization.rejected.length ? (
                <details className="text-ui-sm text-foreground-subtle">
                  <summary>{t("rejected.title", { count: optimization.rejected.length })}</summary>
                  <ul className="list-disc pt-1 pl-5">
                    {optimization.rejected.map((item) => (
                      <li key={`${item.round}-${item.title}`}>
                        {item.title}：{item.reason}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </TabsContent>
          ) : null}
        </Tabs>
      )}
    </div>
  );
}

/** 优化稿与原稿对不上的数据与要求；盲比看不出，逐节列给用户核对。 */
function Checks({ project }: { project: BidProjectView }) {
  const { intl } = useANetOneIntl();
  const t = (key: string, values?: Record<string, string>) =>
    intl.formatMessage({ id: `bidStudio.${key}` }, values);
  const items = (project.optimization?.changes ?? []).flatMap(({ title, check }) => [
    ...(check?.missing.length
      ? [t("check.missing", { title, items: check.missing.join("、") })]
      : []),
    ...(check?.periods.length
      ? [t("check.periods", { title, items: check.periods.join("、") })]
      : []),
    ...(check?.note ? [`${title}：${check.note}`] : []),
    ...(check?.dropped ?? []).map((quote) => t("check.dropped", { title, quote })),
    ...(check?.altered ?? []).map(({ before, after, tender }) =>
      t(tender ? "check.altered.tender" : "check.altered", { title, before, after }),
    ),
  ]);
  if (items.length === 0) return null;
  return (
    <div
      className="rounded-lg border border-border bg-surface px-3 py-2.5"
      data-testid="bid-studio-checks"
    >
      <h4 className="text-ui-sm font-semibold">{t("check.title")}</h4>
      <ul className="list-disc pt-1 pl-5 text-ui-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Needs({ project, title }: { project: BidProjectView; title: string }) {
  const needs = [...new Set(project.optimization?.changes.flatMap((change) => change.needs))];
  if (needs.length === 0) return null;
  return (
    <div
      className="rounded-lg border border-border bg-surface px-3 py-2.5"
      data-testid="bid-studio-needs"
    >
      <h4 className="text-ui-sm font-semibold">{title}</h4>
      <ul className="list-disc pt-1 pl-5 text-ui-sm">
        {needs.map((need) => (
          <li key={need}>{need}</li>
        ))}
      </ul>
    </div>
  );
}
