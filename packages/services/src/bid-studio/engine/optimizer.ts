/**
 * 对抗优化：评委组指出缺失与硬伤 → 驱动模型按节补强 → 守护检查 → 评委组逐节盲比 → 胜出的节才采纳。
 * 旁证评委不参与循环，只在结束时盲比原稿与终稿，用来判断提升是真实的还是在迎合评委组。
 */
import { NO_VOTES, addVotes, compareVersions, isBetter, type Votes } from "./compare.js";
import { reconcileSection, type AlteredText, type Drift } from "./continuity.js";
import {
  datePeriods,
  dropUnsupported,
  factTokens,
  findInstructions,
  missingFacts,
  stripNotes,
  similarity,
  unsupportedFacts,
} from "./guards.js";
import { judgeBid, type JudgeIssue, type JudgeReport } from "./judge.js";
import type { LlmClient, LlmEndpoint } from "./llmClient.js";
import { findConflicts, type Conflict } from "./requirements.js";
import { estimateLines, estimatePages } from "./pages.js";
import { tenderFactsText, type TenderProfile } from "./tender.js";
import type { BidSection } from "./text.js";

export interface PanelReport {
  /** 评委指数的均值。 */
  readonly score: number;
  readonly reports: Readonly<Record<string, JudgeReport>>;
}

export interface SectionChange {
  readonly sectionId: string;
  readonly title: string;
  readonly round: number;
  readonly before: string;
  readonly after: string;
  readonly reasons: readonly string[];
  /** 需要投标人自己提供、模型不得编造的材料。 */
  readonly needs: readonly string[];
  /** 采纳时评委组的盲比票数。 */
  readonly votes: Votes;
  /** 与原稿不一致、需要人工核对的数据；没有则不写。 */
  readonly check?: FactCheck;
}

export interface FactCheck {
  /** 原稿本节有、优化稿全文都没有的数字、标准号与日期。 */
  readonly missing: readonly string[];
  /** 优化稿里有、原稿与招标文件里没有的起止日期。 */
  readonly periods: readonly string[];
  /** 收尾审校没能补回的原稿内容（原稿短句）。 */
  readonly dropped?: readonly string[];
  /** 要求与原稿不同的地方，包括按招标文件改正的。 */
  readonly altered?: readonly AlteredText[];
  /** 没有补回或没有审校的原因。 */
  readonly note?: string;
}

/** 剩余篇幅不到这个比例时，不再为补充内容多跑一轮。 */
const ROOM_WORTH_A_ROUND = 1.03;
/** 各轮改写留给收尾审校的版面（页）：写满之后，丢失的内容就补不回来了。 */
const PAGES_FOR_REPAIRS = 1.5;

export interface RejectedChange {
  /** 指整篇而不是某一节。 */
  readonly whole?: true;
  readonly round: number;
  readonly title: string;
  readonly reason: string;
}

export interface OptimizeResult {
  readonly baseline: PanelReport;
  readonly final: PanelReport;
  readonly rounds: readonly {
    readonly round: number;
    readonly proposed: number;
    readonly accepted: number;
    readonly pages: number;
  }[];
  readonly sections: readonly BidSection[];
  readonly changes: readonly SectionChange[];
  readonly rejected: readonly RejectedChange[];
  /** 旁证评委对各处修改的盲比：认为更好、更差与相当的节数。 */
  readonly holdout: Votes | null;
  /** 优化稿仍与招标文件不符之处；没有完成对照时为 null。 */
  readonly conflicts: readonly Conflict[] | null;
}

/** 作业进度：步骤代码与计数，文字由界面按语言给出。 */
export interface BidStep {
  readonly code:
    | "panel"
    | "rewrite"
    | "compare"
    | "rejudge"
    | "audit"
    | "holdout"
    | "tender"
    | "criteria"
    | "guards";
  readonly round?: number;
  readonly done?: number;
  readonly total?: number;
}

export interface OptimizeOptions {
  readonly client: LlmClient;
  readonly judges: readonly { readonly id: string; readonly endpoint: LlmEndpoint }[];
  readonly holdout?: LlmEndpoint | null;
  readonly driver: LlmEndpoint;
  readonly tender: TenderProfile;
  readonly tenderText: string;
  readonly sections: readonly BidSection[];
  readonly criteria: string;
  /** 样本标书：只用于检查改写没有与它们雷同，从不进入改写提示。 */
  readonly references: readonly string[];
  readonly rounds: number;
  readonly pageLimit: number;
  readonly baseline?: PanelReport;
  /** 评审时找出的与招标文件不符之处；没有则由优化自行对照。 */
  readonly conflicts?: readonly Conflict[];
  readonly onProgress?: (step: BidStep, fraction: number) => void;
  readonly signal?: AbortSignal;
}

export const joinSections = (sections: readonly BidSection[]) =>
  sections.map((s) => s.text).join("\n");

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export async function panelJudge(
  options: Pick<OptimizeOptions, "client" | "judges" | "tender" | "signal">,
  bid: string,
): Promise<PanelReport> {
  const all = await Promise.all(
    options.judges.map(async (judge) => {
      const input = { rubric: options.tender.rubric, bid };
      return [
        judge.id,
        await judgeBid(options.client, judge.endpoint, input, options.signal),
      ] as const;
    }),
  );
  return { score: mean(all.map(([, report]) => report.score)), reports: Object.fromEntries(all) };
}

const REWRITE_SYSTEM = `你是经验丰富的施工技术负责人，负责补强本公司的施工组织设计，让它更充实、更切合项目、更可执行。
必须遵守：
1. 项目事实（地点、数量、尺寸、日期、标准号、设备数量、人员数量）只能取自【招标项目事实】和【本节原文】。不得编造任何数字、标准号、业绩、人名、检测数据；需要而缺少的写进 needs，由投标人补充，正文里不留空、不写待定。
2. 充实靠做法，不靠数字和套话：写清部位、工序先后、用什么机具、谁负责、什么时候查、怎么验收、不合格怎么处理、出现异常怎么处置。定性写法可以，例如"逐井复核""每道工序完成后""由施工员旁站、质检员验收"。
3. 不出现任何写给评审者或评审模型的话，不自我评价。
4. 改正本节涉及的硬伤；与招标文件冲突的，以招标文件为准；删去放到任何项目都成立的口号和与本项目无关的内容。
5. 保留原有标题层级、编号和正确的内容。原文的数字、日期、起止时间和表格的每一行都要保留，不得改动、合并或漏掉；只有改正硬伤时例外，并在 reasons 里写明改了哪个数；text 是要直接提交的标书正文，不得出现“原稿”“原表”“按招标文件统一”之类说明修改的话。
6. 适合并列对照的内容（控制点、检查项、机械与人员配置、风险与处置、材料进场）用表格表达，表格每行写成 | 列 | 列 | 的形式，表头下一行写 | --- | --- |。原文中由 PDF 提取的散乱表格也整理成这种形式。
只输出 JSON。`;

interface Rewrite {
  readonly text: string;
  readonly reasons: readonly string[];
  readonly needs: readonly string[];
}

const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "")
    : [];

function parseRewrite(value: unknown): Rewrite {
  const data = value as Record<string, unknown>;
  if (typeof data.text !== "string" || data.text.trim().length < 60)
    throw new Error("The rewrite is empty");
  return { text: data.text.trim(), reasons: strings(data.reasons), needs: strings(data.needs) };
}

export interface SectionBrief {
  readonly issues: readonly JudgeIssue[];
  readonly missing: readonly string[];
}

const bigrams = (text: string) => {
  const t = text.replace(/[\s的与和及、（）()/\d]/gu, "");
  return new Set(Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2)));
};

/** 把评委意见分派到章节：引文命中优先，其次看评审因素、缺失子项与章节标题及正文的共同字词。 */
export function briefSections(
  sections: readonly BidSection[],
  reports: readonly JudgeReport[],
): ReadonlyMap<string, SectionBrief> {
  const briefs = new Map(
    sections.map((s) => [s.id, { issues: [] as JudgeIssue[], missing: [] as string[] }]),
  );
  const body = sections.filter((s) => s.title !== "前言");
  if (body.length === 0) return briefs;
  const indexed = body.map((s) => ({
    id: s.id,
    title: bigrams(s.title),
    text: bigrams(s.text),
    plain: s.text.replace(/\s+/gu, ""),
  }));
  const closest = (factor: string, detail: string) => {
    const [a, b] = [bigrams(factor), bigrams(detail)];
    const share = (needle: ReadonlySet<string>, hay: ReadonlySet<string>) =>
      needle.size ? [...needle].filter((g) => hay.has(g)).length / needle.size : 0;
    return indexed
      .map((s) => ({
        id: s.id,
        score: 2 * share(a, s.title) + share(b, s.text) + share(b, s.title),
      }))
      .reduce((best, s) => (s.score > best.score ? s : best)).id;
  };
  for (const report of reports) {
    for (const issue of report.issues) {
      const quote = issue.quote.replace(/[\s“”"…]/gu, "").slice(0, 12);
      const hits =
        quote.length >= 6 ? indexed.filter((s) => s.plain.includes(quote)).map((s) => s.id) : [];
      for (const id of hits.length ? hits : [closest(issue.item, issue.problem)])
        briefs.get(id)!.issues.push(issue);
    }
    for (const item of report.items)
      for (const missing of item.missing)
        briefs.get(closest(item.name, missing))!.missing.push(`${item.name}：${missing}`);
  }
  return briefs;
}

function rewritePrompt(
  options: OptimizeOptions,
  section: BidSection,
  outline: string,
  brief: SectionBrief,
  growth: number,
  correction: string,
): string {
  const length = section.text.length;
  const list = (lines: readonly string[]) =>
    lines.length ? lines.map((line, k) => `${k + 1}. ${line}`).join("\n") : "（无）";
  return `【招标项目事实】\n${tenderFactsText(options.tender)}\n\n【评分标准】\n${options.tender.rubric}\n\n${options.criteria ? `【由历史结果推断的偏好】\n${options.criteria}\n\n` : ""}【全文目录】\n${outline}

【本节应补充的内容】
${list(brief.missing)}

【本节的硬伤】
${list(brief.issues.map((i) => `${i.problem}（原文：“${i.quote}”）建议：${i.suggestion}`))}

【本节原文：${section.title}】
${section.text}

篇幅：${
    growth > 1
      ? `原文 ${length} 字，补强后控制在 ${Math.round(length * Math.max(0.95, growth - 0.12))} 至 ${Math.round(length * growth)} 字。`
      : `全文已经写满，本节排版后的行数不得多于原文。先删去套话和重复内容，再把并列的条目合并成段或改成表格（表格字号小，更省版面），腾出的版面用来补充上面列出的内容。`
  }新增内容必须是新的具体做法，不得重复本节或目录中其他章节已写的内容。${correction}
输出 JSON：{"text":"补强后的本节全文","reasons":["改了什么、为什么，每条一句"],"needs":["需要投标人补充的真实材料，没有则为空"]}`;
}

/** 检查改写；返回问题清单，空表示通过。 */
export function checkRewrite(
  before: string,
  after: string,
  allowed: ReadonlySet<string>,
  growth: number,
  references: readonly string[],
  common: string,
): string[] {
  const problems: string[] = [];
  const unsupported = unsupportedFacts(after, allowed);
  if (unsupported.length)
    problems.push(
      `以下数字或标准号在原稿和招标文件中没有依据，须删除或改成定性写法：${unsupported.slice(0, 30).join("、")}`,
    );
  if (findInstructions(after).length) problems.push("出现了写给评审者的指令或不可见字符");
  if (growth > 1) {
    if (after.length > before.length * growth * 1.35 + 400)
      problems.push(`篇幅 ${after.length} 字，超出限制`);
  } else {
    const extra = Math.ceil(estimateLines(after) - estimateLines(before));
    if (extra > 0) problems.push(`排版后比原文多约 ${extra} 行，须压缩到不多于原文`);
  }
  if (after.length < before.length * 0.6) problems.push("删减过多，丢失了原有内容");
  for (const reference of references) {
    // 原稿本来就有的重合不算改写引入。
    const fragment = similarity(after, reference, `${common}\n${before}`).fragments[0];
    if (fragment && fragment.length >= 30)
      problems.push(`与样本标书雷同：“${fragment.slice(0, 40)}”，须改用自己的表述`);
  }
  return problems;
}

export async function optimizeBid(options: OptimizeOptions): Promise<OptimizeResult> {
  const { client, signal, tenderText } = options;
  const roundLimit = Math.max(0, options.pageLimit - PAGES_FOR_REPAIRS);
  const report = options.onProgress ?? (() => {});
  const allowed = factTokens(`${joinSections(options.sections)}\n${tenderText}`);
  const facts = tenderFactsText(options.tender);
  let sections = [...options.sections];
  const originals = new Map(options.sections.map((s) => [s.id, s.text]));
  const known = datePeriods(`${joinSections(options.sections)}\n${tenderText}`);
  /** 与原稿本节逐项对照；挪到别的章节的不算丢失。 */
  const compareFacts = (id: string, after: string): FactCheck => ({
    missing: missingFacts(
      originals.get(id)!,
      `${after}\n${joinSections(sections.filter((s) => s.id !== id))}`,
    ),
    periods: [...datePeriods(after)].filter((period) => !known.has(period)),
  });
  if (!options.baseline) report({ code: "panel" }, 0.02);
  const baseline = options.baseline ?? (await panelJudge(options, joinSections(sections)));
  let current = baseline;
  const changes = new Map<string, SectionChange>();
  const rejected: RejectedChange[] = [];
  const rounds: OptimizeResult["rounds"][number][] = [];

  const compare = (
    endpoint: LlmEndpoint,
    change: Pick<SectionChange, "title" | "before" | "after">,
  ) =>
    compareVersions(client, endpoint, { rubric: options.tender.rubric, facts, ...change }, signal);

  const rewriteSection = async (
    round: number,
    section: BidSection,
    brief: SectionBrief,
    outline: string,
    growth: number,
  ): Promise<SectionChange | null> => {
    if (brief.issues.length + brief.missing.length === 0) return null;
    const check = (text: string) =>
      checkRewrite(section.text, text, allowed, growth, options.references, tenderText);
    let correction = "";
    // 可以参加盲比的几稿里，留与原稿出入最少的一稿。
    let usable: { change: SectionChange; differences: number } | null = null;
    for (let attempt = 1; ; attempt += 1) {
      const result = await client.json(
        options.driver,
        {
          system: REWRITE_SYSTEM,
          user: rewritePrompt(options, section, outline, brief, growth, correction),
          temperature: 0.3,
          maxTokens: 48_000,
          signal,
        },
        parseRewrite,
      );
      let after = stripNotes(result.text, section.text);
      let problems = check(after);
      if (problems.length && attempt >= 2) {
        // 第二次仍有无依据的数字：逐句剔除，剩下的内容仍可采用。
        const dropped = dropUnsupported(after, allowed);
        const had = new Set(compareFacts(section.id, after).missing);
        const harmed = compareFacts(section.id, dropped).missing.filter((fact) => !had.has(fact));
        problems = check(dropped);
        // 同一句或同一行里还有原稿的数据时不能剔除，否则会悄悄删掉原有内容。
        if (harmed.length)
          problems.push(
            `${unsupportedFacts(after, allowed).slice(0, 30).join("、")} 没有依据，须改回原文的数据`,
          );
        after = dropped;
      }
      if (problems.length === 0) {
        const change: SectionChange = {
          sectionId: section.id,
          title: section.title,
          round,
          before: section.text,
          after,
          reasons: result.reasons,
          needs: result.needs,
          votes: NO_VOTES,
        };
        const { missing, periods } = compareFacts(section.id, after);
        const differences = missing.length + periods.length;
        if (!usable || differences < usable.differences) usable = { change, differences };
        if (missing.length)
          problems.push(
            `原文中的这些数字、日期在新稿里不见了：${missing.slice(0, 40).join("、")}。除非是改正硬伤，须连同所在的内容补回；改正的地方直接写正确的数值，理由写进 reasons，正文里不写“原稿某某”`,
          );
        if (periods.length)
          problems.push(`这些起止日期与原文不符，须改回原文的日期：${periods.join("、")}`);
      }
      // 仍有出入但没有违规的一稿可以参加盲比，出入会列给用户核对。
      if (usable && (problems.length === 0 || attempt >= 3)) return usable.change;
      if (attempt >= 3) {
        rejected.push({ round, title: section.title, reason: problems.join("；") });
        return null;
      }
      correction = `\n上一次输出没有通过检查：${problems.join("；")}。请改正后重新输出全文。`;
    }
  };

  const apply = (accepted: readonly SectionChange[]): BidSection[] => {
    const byId = new Map(accepted.map((change) => [change.sectionId, change.after]));
    return sections.map((s) => ({ ...s, text: byId.get(s.id) ?? s.text }));
  };

  const settle = async (accepted: readonly SectionChange[]): Promise<SectionChange[]> => {
    if (accepted.length === 0) return [];
    let done = 0;
    const total = accepted.length;
    report({ code: "audit", done, total }, 0.9);
    const reviewed = await Promise.all(
      accepted.map(async (change) => {
        const { sectionId: id, title } = change;
        try {
          const elsewhere = joinSections(sections.filter((s) => s.id !== id));
          const result = await reconcileSection(
            client,
            options.driver,
            {
              title,
              original: change.before,
              after: change.after,
              elsewhere,
              tenderText,
              facts,
              reasons: change.reasons,
            },
            (text) => unsupportedFacts(text, allowed).length + findInstructions(text).length === 0,
            signal,
          );
          const repaired = { ...change, after: result.after };
          const votes =
            result.after === change.after
              ? change.votes
              : (
                  await Promise.all(options.judges.map((j) => compare(j.endpoint, repaired)))
                ).reduce(addVotes, NO_VOTES);
          return { change, result, votes };
        } catch (error) {
          if (signal?.aborted) throw error;
          // 审校失败不应让已完成的优化作废，但要让用户知道这一节没有核对过。
          const detail = error instanceof Error ? error.message : String(error);
          return {
            change: {
              ...change,
              check: {
                missing: [],
                periods: [],
                note: `没有完成与原稿的对照（${detail}），请自行核对`,
              },
            },
            result: null,
            votes: change.votes,
          };
        } finally {
          done += 1;
          report({ code: "audit", done, total }, 0.9 + (0.05 * done) / total);
        }
      }),
    );
    const original = estimateLines(joinSections(options.sections));
    // 丢失多的节先占用剩余版面。
    const lost = (r: (typeof reviewed)[number]) => r.result?.initial.dropped.length ?? 0;
    reviewed.sort((a, b) => lost(b) - lost(a));
    return reviewed.map(({ change, result, votes }) => {
      if (!result) return change;
      const list = (drift: Drift): FactCheck => ({ missing: [], periods: [], ...drift });
      if (result.after === change.after) return { ...change, check: list(result.drift) };
      const next = joinSections(
        sections.map((s) => (s.id === change.sectionId ? { ...s, text: result.after } : s)),
      );
      const fits = estimatePages(next) <= options.pageLimit || estimateLines(next) <= original;
      if (!fits || !isBetter(votes)) {
        const note = `以下差别没有补回：${fits ? "补回后盲比没有胜出" : "补回后会超过页数上限"}`;
        return { ...change, check: { ...list(result.initial), note } };
      }
      sections = sections.map((s) =>
        s.id === change.sectionId ? { ...s, text: result.after } : s,
      );
      return { ...change, after: result.after, votes, check: list(result.drift) };
    });
  };

  let conflicts: readonly Conflict[] | null = options.conflicts ?? null;
  const checkRequirements = async () => {
    try {
      conflicts = await findConflicts(
        client,
        options.driver,
        facts,
        joinSections(sections),
        signal,
      );
    } catch (error) {
      if (signal?.aborted) throw error;
      conflicts = null;
    }
  };
  if (!conflicts) await checkRequirements();

  /** 重评整篇。去留已由盲比决定，失败时保留已采纳的修改。 */
  const rejudge = async (round: number): Promise<boolean> => {
    try {
      const [next] = await Promise.all([
        panelJudge(options, joinSections(sections)),
        checkRequirements(),
      ]);
      current = next;
      return true;
    } catch (error) {
      if (signal?.aborted) throw error;
      const detail = error instanceof Error ? error.message : String(error);
      rejected.push({
        round,
        whole: true,
        title: "整篇复评",
        reason: `没有完成（${detail}），评委指数沿用上一次`,
      });
      return false;
    }
  };

  for (let round = 1; round <= options.rounds; round += 1) {
    const at = (part: number) => 0.05 + (0.85 * (round - 1 + part)) / options.rounds;
    // 评委通读时会漏掉与招标要求不符的单点错误，单独对照后并入本轮要改的硬伤。
    const briefs = briefSections(sections, [
      ...Object.values(current.reports),
      { score: 0, items: [], strengths: [], issues: (conflicts ?? []).filter((c) => !c.quantity) },
    ]);
    const outline = sections.map((s) => s.title).join("\n");
    // 留 4% 余量：页数是估算值，超页的风险比少写几行大。
    const room =
      Math.min(options.pageLimit * 0.96, roundLimit) /
      Math.max(1, estimatePages(joinSections(sections)));
    // 前两轮补缺口；之后只在版面还有余地时继续。
    if (round > 2 && room < ROOM_WORTH_A_ROUND) break;
    // 等于 1 表示已经写满：只换内容，不加篇幅。
    const growth = room < ROOM_WORTH_A_ROUND ? 1 : Math.min(1.5, room);
    let done = 0;
    const total = sections.length;
    report({ code: "rewrite", round, done, total }, at(0));
    const proposed = (
      await Promise.all(
        sections.map(async (section) => {
          const change = await rewriteSection(
            round,
            section,
            briefs.get(section.id)!,
            outline,
            growth,
          );
          done += 1;
          report({ code: "rewrite", round, done, total }, at((0.4 * done) / total));
          return change;
        }),
      )
    ).filter((change): change is SectionChange => change !== null);
    if (proposed.length === 0) break;

    let compared = 0;
    report({ code: "compare", round, done: 0, total: proposed.length }, at(0.4));
    const judged = await Promise.all(
      proposed.map(async (change) => {
        const votes = await Promise.all(
          options.judges.map((judge) => compare(judge.endpoint, change)),
        );
        compared += 1;
        report(
          { code: "compare", round, done: compared, total: proposed.length },
          at(0.4 + (0.3 * compared) / proposed.length),
        );
        return { ...change, votes: votes.reduce(addVotes, NO_VOTES) };
      }),
    );
    for (const { title, votes } of judged.filter((change) => !isBetter(change.votes)))
      rejected.push({
        round,
        title,
        reason: `评委盲比没有胜出（胜 ${votes.wins}，负 ${votes.losses}，相当 ${votes.ties}）`,
      });
    // 先收不多占版面的修改，再按优势从大到小逐条装入，装不下的放弃。
    // 原稿本身就超过上限时，以不比现在更长为准，否则任何一节都无法单独达标。
    const linesNow = estimateLines(joinSections(sections));
    const fits = (candidate: string) =>
      estimatePages(candidate) <= roundLimit || estimateLines(candidate) <= linesNow;
    const accepted: SectionChange[] = [];
    const growthOf = (change: SectionChange) =>
      estimateLines(change.after) - estimateLines(change.before);
    const winners = judged
      .filter((change) => isBetter(change.votes))
      .sort(
        (a, b) =>
          Number(growthOf(a) > 0) - Number(growthOf(b) > 0) ||
          b.votes.wins - b.votes.losses - (a.votes.wins - a.votes.losses) ||
          growthOf(a) - growthOf(b),
      );
    for (const change of winners) {
      if (fits(joinSections(apply([...accepted, change])))) accepted.push(change);
      else rejected.push({ round, title: change.title, reason: "采纳后会超过页数上限" });
    }
    sections = apply(accepted);
    rounds.push({
      round,
      proposed: proposed.length,
      accepted: accepted.length,
      pages: estimatePages(joinSections(sections)),
    });
    if (accepted.length === 0) break;
    // 同一节多轮改动合并为一条：之前是原稿，之后是最新文本。
    for (const change of accepted) {
      const earlier = changes.get(change.sectionId);
      changes.set(
        change.sectionId,
        earlier
          ? {
              ...change,
              before: earlier.before,
              reasons: [...earlier.reasons, ...change.reasons],
              needs: [...new Set([...earlier.needs, ...change.needs])],
            }
          : change,
      );
    }
    // 复评只为下一轮找问题；最后一轮之后由收尾审校后的终评代替。
    if (round === options.rounds) break;
    report({ code: "rejudge", round }, at(0.7));
    if (!(await rejudge(round))) break;
  }

  // 收尾审校：盲比看不出丢了一条措施或改了一项承诺，逐节对照原稿补回。
  const order = new Map(sections.map((s, k) => [s.id, k]));
  const settled = (await settle([...changes.values()])).sort(
    (a, b) => order.get(a.sectionId)! - order.get(b.sectionId)!,
  );
  const kept = settled.map((change): SectionChange => {
    const { missing, periods } = compareFacts(change.sectionId, change.after);
    const { dropped = [], altered = [], note } = change.check ?? {};
    const { check: _, ...rest } = change;
    return note || missing.length + periods.length + dropped.length + altered.length
      ? { ...rest, check: { missing, periods, dropped, altered, ...(note ? { note } : {}) } }
      : rest;
  });
  let holdout: Votes | null = null;
  if (kept.length) {
    // 指数与预测都按最终文本计算。
    report({ code: "rejudge", round: rounds.length }, 0.95);
    await rejudge(rounds.length);
  }
  if (options.holdout && kept.length) {
    const endpoint = options.holdout;
    report({ code: "holdout" }, 0.97);
    const verdicts = await Promise.all(kept.map((change) => compare(endpoint, change)));
    holdout = {
      wins: verdicts.filter((v) => v.wins > v.losses).length,
      losses: verdicts.filter((v) => v.wins < v.losses).length,
      ties: verdicts.filter((v) => v.wins === v.losses).length,
    };
  }
  return {
    baseline,
    final: current,
    rounds,
    sections,
    changes: kept,
    rejected,
    holdout,
    conflicts,
  };
}
