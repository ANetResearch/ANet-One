import { MIN_SAMPLES, applyCalibration, calibrate, isUseful } from "./engine/calibration.js";
import { criteriaText, induceCriteria, sampleCard } from "./engine/criteria.js";
import { bidFeatures, contentCharacters } from "./engine/features.js";
import { complianceFindings, similarity, type GuardFinding } from "./engine/guards.js";
import { judgeBid, type JudgeReport } from "./engine/judge.js";
import { LlmClient, LlmError, type FetchLike, type LlmEndpoint } from "./engine/llmClient.js";
import {
  joinSections,
  optimizeBid,
  panelJudge,
  type BidStep,
  type PanelReport,
} from "./engine/optimizer.js";
import { DRAWING_PAGES, estimatePages } from "./engine/pages.js";
import { conflictFindings, findConflicts, type Conflict } from "./engine/requirements.js";
import { profileTender, tenderFactsText, type TenderProfile } from "./engine/tender.js";
import { cleanBidText, locateRubric, splitSections, type BidSection } from "./engine/text.js";
import type { IBidStudioService } from "./contract.js";
import { bidDocx } from "./docx.js";
import { bidReportMarkdown } from "./report.js";
import { DEFAULT_SETTINGS, checkSettings, type StoredSettings } from "./settings.js";
import { createJsonStore, type JsonStore } from "./store.js";
import type {
  BidCalibrationView,
  BidDocument,
  BidErrorCode,
  BidJob,
  BidJobKind,
  BidPrediction,
  BidProjectView,
  BidStudioOverview,
} from "./types.js";

interface StoredSample {
  readonly id: string;
  readonly name: string;
  readonly score: number;
  readonly fullScore: number;
  readonly lineScore: number;
  readonly tenderText: string;
  readonly rubric: string;
  readonly bidText: string;
  readonly createdAt: string;
  /** 各评委席位（按模型）的初评。 */
  readonly reports?: Readonly<Record<string, JudgeReport>>;
}

type StoredProject = Omit<BidProjectView, "before" | "after"> & {
  readonly tenderText: string;
  readonly bidText: string;
  readonly panel: PanelReport | null;
  /** 评审时找出的与招标文件不符之处；旧数据没有，对照失败时为 null。 */
  readonly conflicts?: readonly Conflict[] | null;
  readonly finalSections: readonly BidSection[] | null;
};

type StoredCalibration = Omit<BidCalibrationView, "stale"> & {
  readonly fingerprint: string;
};

export interface BidCredentials {
  load(key: string): Promise<string | null>;
  save(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface BidStudioServiceOptions {
  readonly directory: string;
  readonly credentials: BidCredentials;
  readonly fetch?: FetchLike;
  readonly concurrency?: number;
  readonly now?: () => Date;
}

class BidStudioError extends Error {
  constructor(
    readonly code: BidErrorCode,
    message: string,
  ) {
    super(message);
  }
}

const MAX_TEXT = 2_000_000;
const credentialKey = (providerId: string) => `bid-studio:provider:${providerId}`;
const gapOf = (sample: Pick<StoredSample, "score" | "fullScore" | "lineScore">) =>
  ((sample.score - sample.lineScore) / sample.fullScore) * 100;
/** 招标文件没有写页数上限时，按合肥示范文本的建议取 50 页。 */
const DEFAULT_PAGE_LIMIT = 50;

function checkDocument(document: BidDocument, what: string): string {
  if (document.text.length > MAX_TEXT) throw new Error(`The ${what} is too long`);
  if (document.text.replace(/\s/gu, "").length < 500)
    throw new Error(
      `No usable text was found in the ${what}; a scanned file needs text recognition first`,
    );
  return document.text;
}

const checkName = (name: string): string => {
  const value = name.trim().slice(0, 200);
  if (!value) throw new Error("A name is required");
  return value;
};

/** Host 侧标书评审服务（specs/bid-studio.md）。 */
export function createBidStudioService(options: BidStudioServiceOptions): IBidStudioService {
  const store: JsonStore = createJsonStore(options.directory);
  const now = () => (options.now?.() ?? new Date()).toISOString();
  const client = new LlmClient({ concurrency: options.concurrency ?? 12, fetch: options.fetch });
  let job: BidJob | null = null;
  let controller: AbortController | null = null;

  const readSettings = async (): Promise<StoredSettings> =>
    (await store.readFile<StoredSettings>("settings")) ?? DEFAULT_SETTINGS;

  async function endpointOf(settings: StoredSettings, seatId: string): Promise<LlmEndpoint> {
    const seat = settings.seats.find((item) => item.id === seatId);
    const provider = settings.providers.find((item) => item.id === seat?.providerId);
    if (!seat || !provider) throw new BidStudioError("missing-seat", "The seat is not configured");
    const apiKey = await options.credentials.load(credentialKey(provider.id));
    if (!apiKey) throw new BidStudioError("missing-key", provider.label);
    return { baseUrl: provider.baseUrl, apiKey, model: seat.model };
  }

  async function seatsOf(settings: StoredSettings) {
    const judges = settings.seats.filter((seat) => seat.role === "judge");
    const driver = settings.seats.find((seat) => seat.role === "driver");
    const holdout = settings.seats.find((seat) => seat.role === "holdout");
    if (!driver || judges.length === 0)
      throw new BidStudioError("missing-seat", "One driver and at least one judge are required");
    return {
      judges: await Promise.all(
        judges.map(async (seat) => ({
          id: seat.model,
          endpoint: await endpointOf(settings, seat.id),
        })),
      ),
      driver: await endpointOf(settings, driver.id),
      holdout: holdout ? await endpointOf(settings, holdout.id) : null,
    };
  }

  const fingerprintOf = (samples: readonly StoredSample[], judges: readonly string[]) =>
    JSON.stringify([
      samples
        .map((s) => [s.id, s.score, s.fullScore, s.lineScore] as const)
        .sort((a, b) => (a[0]! < b[0]! ? -1 : 1)),
      [...judges].sort(),
    ]);

  const readCalibration = () => store.readFile<StoredCalibration>("calibration");

  function predict(
    calibration: StoredCalibration | null,
    panel: PanelReport,
    bid: string,
  ): BidPrediction {
    // 评委席位与校准时不同，指标的尺度就不同，此时不给预测。
    const judged = Object.keys(panel.reports).sort().join("\n");
    const usable =
      calibration?.useful && judged === [...calibration.seats].sort().join("\n")
        ? calibration
        : null;
    const features = bidFeatures(bid, Object.values(panel.reports));
    return {
      index: panel.score,
      gap: usable ? applyCalibration(usable.result, features) : null,
      margin: usable?.result.error ?? null,
      characters: contentCharacters(bid),
      pages: estimatePages(bid),
    };
  }

  const viewOf = (project: StoredProject): BidProjectView => {
    const { tenderText: _t, bidText: _b, panel: _p, finalSections: _f, ...view } = project;
    return {
      ...view,
      before: project.review?.prediction ?? null,
      after: project.optimization?.after ?? null,
    };
  };

  async function overview(): Promise<BidStudioOverview> {
    const [settings, samples, calibration, projects] = await Promise.all([
      readSettings(),
      store.list<StoredSample>("samples"),
      readCalibration(),
      store.list<StoredProject>("projects"),
    ]);
    const judges = settings.seats.filter((s) => s.role === "judge").map((s) => s.model);
    const providers = await Promise.all(
      settings.providers.map(async (provider) => ({
        ...provider,
        hasKey: Boolean(await options.credentials.load(credentialKey(provider.id))),
      })),
    );
    let calibrationView: BidCalibrationView | null = null;
    if (calibration) {
      const { fingerprint, ...view } = calibration;
      calibrationView = { ...view, stale: fingerprint !== fingerprintOf(samples, judges) };
    }
    return {
      settings: { providers, seats: settings.seats },
      samples: samples
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((sample) => ({
          id: sample.id,
          name: sample.name,
          score: sample.score,
          fullScore: sample.fullScore,
          lineScore: sample.lineScore,
          gap: gapOf(sample),
          characters: contentCharacters(sample.bidText),
        })),
      calibration: calibrationView,
      projects: projects
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((project) => {
          const view = viewOf(project);
          return {
            id: view.id,
            name: view.name,
            updatedAt: view.updatedAt,
            before: view.before,
            after: view.after,
          };
        }),
      job,
    };
  }

  function start(
    kind: BidJobKind,
    projectId: string | null,
    run: (signal: AbortSignal) => Promise<void>,
  ): BidJob {
    if (job?.state === "running") throw new BidStudioError("busy", "Another job is running");
    const current = new AbortController();
    controller = current;
    const started: BidJob = {
      id: store.newId(),
      kind,
      projectId,
      state: "running",
      step: null,
      fraction: 0,
      startedAt: now(),
      error: null,
      errorDetail: null,
    };
    job = started;
    const finish = (change: Partial<BidJob>) => {
      if (job?.id === started.id) job = { ...job, ...change };
    };
    run(current.signal).then(
      () => finish({ state: "done", fraction: 1 }),
      (error: unknown) => {
        const cancelled = current.signal.aborted;
        // 一个请求失败后其余请求已无意义，一并停止，避免继续计费。
        current.abort();
        const code: BidErrorCode =
          error instanceof BidStudioError
            ? error.code
            : error instanceof LlmError && error.code !== "aborted"
              ? error.code
              : "failed";
        finish(
          cancelled
            ? { state: "cancelled" }
            : {
                state: "failed",
                error: code,
                errorDetail: error instanceof Error ? error.message.slice(0, 300) : null,
              },
        );
      },
    );
    return started;
  }

  const progress = (step: BidStep, fraction: number) => {
    if (job?.state === "running") job = { ...job, step, fraction };
  };

  async function runCalibration(signal: AbortSignal): Promise<void> {
    const { judges, driver } = await seatsOf(await readSettings());
    const samples = await store.list<StoredSample>("samples");
    if (samples.length < MIN_SAMPLES)
      throw new BidStudioError("too-few-samples", `At least ${MIN_SAMPLES} samples are required`);
    const total = samples.length * judges.length;
    let done = 0;
    progress({ code: "panel", done, total }, 0.01);
    const judged = await Promise.all(
      samples.map(async (sample) => {
        const reports: Record<string, JudgeReport> = { ...sample.reports };
        await Promise.all(
          judges.map(async (judge) => {
            reports[judge.id] ??= await judgeBid(
              client,
              judge.endpoint,
              { rubric: sample.rubric, bid: sample.bidText },
              signal,
            );
            done += 1;
            progress({ code: "panel", done, total }, (0.9 * done) / total);
          }),
        );
        // 评审结果逐份保存：中途停止后再次校准只补没有做完的样本。
        if (await store.get("samples", sample.id))
          await store.put("samples", sample.id, { ...sample, reports });
        return { sample, reports: judges.map((judge) => reports[judge.id]!) };
      }),
    );
    const result = calibrate(
      judged.map(({ sample, reports }) => ({
        features: bidFeatures(sample.bidText, reports),
        actual: gapOf(sample),
      })),
    );
    progress({ code: "criteria" }, 0.92);
    const cards = judged.map(({ sample, reports }, index) =>
      sampleCard(`S${index + 1}`, gapOf(sample), reports[0]!, sample.bidText),
    );
    const criteria = await induceCriteria(
      client,
      driver,
      samples[0]!.rubric,
      cards,
      result.candidates,
      signal,
    );
    const calibration: StoredCalibration = {
      at: now(),
      seats: judges.map((judge) => judge.id),
      result,
      useful: isUseful(result),
      criteria,
      points: samples.map((sample, index) => ({
        sampleId: sample.id,
        name: sample.name,
        gap: gapOf(sample),
        predicted: result.heldOut[index]!,
      })),
      fingerprint: fingerprintOf(
        samples,
        judges.map((judge) => judge.id),
      ),
    };
    await store.writeFile("calibration", calibration);
  }

  async function profileOf(
    project: StoredProject,
    driver: LlmEndpoint,
    signal: AbortSignal,
  ): Promise<TenderProfile> {
    return project.profile ?? (await profileTender(client, driver, project.tenderText, signal));
  }

  async function guardFindings(
    project: StoredProject,
    profile: TenderProfile,
    bid: string,
    pages: number | null,
  ): Promise<GuardFinding[]> {
    const samples = await store.list<StoredSample>("samples");
    const findings = complianceFindings({
      bid,
      pages,
      pageLimit: profile.pageLimit,
      blind: profile.blind,
      company: project.company,
    });
    for (const sample of samples) {
      // 同一公司的旧标书也要提示：交易中心的雷达监测会比对历史投标文件。
      const overlap = similarity(
        bid,
        sample.bidText,
        `${project.tenderText}\n${sample.tenderText}`,
      );
      if (overlap.ratio >= 0.05 && sample.bidText !== project.bidText)
        findings.push({
          kind: "similarity",
          severity: overlap.ratio >= 0.2 ? "high" : "medium",
          detail: `与样本《${sample.name}》逐字重合 ${(overlap.ratio * 100).toFixed(1)}%。`,
          quote: overlap.fragments[0]?.slice(0, 80),
        });
    }
    return findings;
  }

  const requirementFindings = (conflicts: readonly Conflict[] | null): GuardFinding[] =>
    conflicts
      ? conflictFindings(conflicts)
      : [
          {
            kind: "requirement",
            severity: "low",
            detail: "没有完成与招标文件硬性要求的对照，请自行核对人员资格、工期与数量。",
          },
        ];

  async function runReview(id: string, signal: AbortSignal): Promise<StoredProject> {
    const project = await requireProject(id);
    const { judges, driver } = await seatsOf(await readSettings());
    progress({ code: "tender" }, 0.05);
    const profile = await profileOf(project, driver, signal);
    progress({ code: "panel" }, 0.3);
    const calibration = await readCalibration();
    const [panel, conflicts] = await Promise.all([
      panelJudge({ client, judges, tender: profile, signal }, project.bidText),
      findConflicts(client, driver, tenderFactsText(profile), project.bidText, signal).catch(
        (error: unknown) => {
          if (signal.aborted) throw error;
          return null;
        },
      ),
    ]);
    progress({ code: "guards" }, 0.95);
    const next: StoredProject = {
      ...project,
      updatedAt: now(),
      profile,
      panel,
      conflicts,
      review: {
        at: now(),
        prediction: predict(calibration, panel, project.bidText),
        reports: panel.reports,
        findings: [
          ...requirementFindings(conflicts),
          ...(await guardFindings(project, profile, project.bidText, project.pages)),
        ],
      },
    };
    await saveProject(next);
    return next;
  }

  async function runOptimization(id: string, rounds: number, signal: AbortSignal): Promise<void> {
    const { judges, driver, holdout } = await seatsOf(await readSettings());
    const reviewed = await requireProject(id);
    const judged =
      reviewed.panel &&
      judges.every((judge) => reviewed.panel!.reports[judge.id]) &&
      reviewed.profile
        ? reviewed
        : await runReview(id, signal);
    const calibration = await readCalibration();
    const samples = await store.list<StoredSample>("samples");
    const result = await optimizeBid({
      client,
      judges,
      driver,
      holdout,
      tender: judged.profile!,
      tenderText: judged.tenderText,
      sections: splitSections(judged.bidText),
      criteria: criteriaText(calibration?.criteria ?? null),
      pageLimit: (judged.profile!.pageLimit ?? DEFAULT_PAGE_LIMIT) - DRAWING_PAGES,
      references: samples.filter((s) => s.bidText !== judged.bidText).map((s) => s.bidText),
      rounds,
      baseline: judged.panel!,
      ...(judged.conflicts ? { conflicts: judged.conflicts } : {}),
      onProgress: progress,
      signal,
    });
    const text = joinSections(result.sections);
    await saveProject({
      ...judged,
      updatedAt: now(),
      finalSections: result.sections,
      optimization: {
        at: now(),
        before: predict(calibration, result.baseline, judged.bidText),
        after: predict(calibration, result.final, text),
        rounds: result.rounds,
        holdout: result.holdout,
        changes: result.changes,
        rejected: result.rejected,
        findings: [
          ...requirementFindings(result.conflicts),
          ...(await guardFindings(judged, judged.profile!, text, estimatePages(text))),
        ],
      },
    });
  }

  async function requireProject(id: string): Promise<StoredProject> {
    const project = await store.get<StoredProject>("projects", id);
    if (!project) throw new BidStudioError("failed", "The bid no longer exists");
    return project;
  }

  /** 作业进行中项目可能已被删除；此时不再写回，否则会把它复活。 */
  async function saveProject(project: StoredProject): Promise<void> {
    if (await store.get("projects", project.id)) await store.put("projects", project.id, project);
  }

  return {
    getOverview: overview,

    async saveSettings(change) {
      const settings = checkSettings(change);
      const previous = await readSettings();
      for (const provider of change.providers) {
        const before = previous.providers.find((item) => item.id === provider.id);
        const typed = provider.apiKey?.trim();
        if (typed) await options.credentials.save(credentialKey(provider.id), typed);
        else if (
          provider.apiKey !== undefined ||
          // 地址换了主机而没有重填密钥：清除旧密钥，避免把它发给另一家服务。
          (before && new URL(before.baseUrl).host !== new URL(provider.baseUrl.trim()).host)
        )
          await options.credentials.delete(credentialKey(provider.id));
      }
      for (const provider of previous.providers)
        if (!settings.providers.some((item) => item.id === provider.id))
          await options.credentials.delete(credentialKey(provider.id));
      await store.writeFile("settings", settings);
      return overview();
    },

    async testSeat(seatId) {
      const started = Date.now();
      try {
        const endpoint = await endpointOf(await readSettings(), seatId);
        const tester = new LlmClient({ fetch: options.fetch, retries: 0 });
        await tester.text(endpoint, {
          system: "Answer briefly.",
          user: "Reply with OK.",
          maxTokens: 2000,
          signal: AbortSignal.timeout(60_000),
        });
        return { ok: true, ms: Date.now() - started, detail: "" };
      } catch (error) {
        const detail = error instanceof Error ? error.message.slice(0, 200) : "";
        return { ok: false, ms: Date.now() - started, detail };
      }
    },

    async addSample(sample) {
      if (!(sample.fullScore > 0) || !(sample.score >= 0) || sample.score > sample.fullScore)
        throw new Error("The score must be between 0 and the full score");
      if (!(sample.lineScore > 0) || sample.lineScore > sample.fullScore)
        throw new Error("The shortlist line must be between 0 and the full score");
      const tenderText = checkDocument(sample.tender, "tender document");
      const rubric = locateRubric(tenderText);
      if (!rubric) throw new Error("No scoring standard was found in the tender document");
      const id = store.newId();
      const stored: StoredSample = {
        id,
        name: checkName(sample.name),
        score: sample.score,
        fullScore: sample.fullScore,
        lineScore: sample.lineScore,
        tenderText,
        rubric,
        bidText: cleanBidText(checkDocument(sample.bid, "bid")),
        createdAt: now(),
      };
      await store.put("samples", id, stored);
      return overview();
    },

    async removeSample(id) {
      await store.remove("samples", id);
      return overview();
    },

    async addProject(input) {
      const project: StoredProject = {
        id: store.newId(),
        name: checkName(input.name),
        company: input.company.trim().slice(0, 100),
        updatedAt: now(),
        tenderFile: input.tender.fileName.slice(0, 200),
        bidFile: input.bid.fileName.slice(0, 200),
        pages: input.bid.pages,
        tenderText: checkDocument(input.tender, "tender document"),
        bidText: cleanBidText(checkDocument(input.bid, "bid")),
        profile: null,
        review: null,
        optimization: null,
        panel: null,
        finalSections: null,
      };
      await store.put("projects", project.id, project);
      return viewOf(project);
    },

    async getProject(id) {
      const project = await store.get<StoredProject>("projects", id);
      return project ? viewOf(project) : null;
    },

    async removeProject(id) {
      if (job?.state === "running" && job.projectId === id) controller?.abort();
      await store.remove("projects", id);
      return overview();
    },

    async startJob(request) {
      if (request.kind === "calibrate") return start("calibrate", null, runCalibration);
      const { projectId } = request;
      if (request.kind === "review")
        return start("review", projectId, async (signal) => {
          await runReview(projectId, signal);
        });
      const { rounds } = request;
      if (!Number.isInteger(rounds) || rounds < 1 || rounds > 6)
        throw new Error("Between 1 and 6 rounds");
      return start("optimize", projectId, (signal) => runOptimization(projectId, rounds, signal));
    },
    async cancelJob() {
      controller?.abort();
    },

    async exportBid(id) {
      const project = await store.get<StoredProject>("projects", id);
      if (!project?.finalSections) return null;
      const docx = bidDocx(`${project.name} 施工组织设计`, joinSections(project.finalSections));
      return { fileName: `${project.name}-优化稿.docx`, base64: docx.toString("base64") };
    },

    async exportReport(id) {
      const project = await store.get<StoredProject>("projects", id);
      if (!project?.review) return null;
      return { fileName: `${project.name}-评审报告.md`, text: bidReportMarkdown(viewOf(project)) };
    },
  };
}
