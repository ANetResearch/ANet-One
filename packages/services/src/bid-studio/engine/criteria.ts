/**
 * 评分标准推断：从少量「标书 + 真实结果」归纳评标大模型看重什么。
 *
 * 样本卡片只写评审结论与计量，不含样本原文，因此不会把别家标书的文字带进改写。
 */
import { contentCharacters } from "./features.js";
import type { JudgeReport } from "./judge.js";
import type { LlmClient, LlmEndpoint } from "./llmClient.js";

export interface SampleCard {
  readonly id: string;
  /** 距本项目入围线的分差（百分制），正数为入围。 */
  readonly gap: number;
  readonly report: JudgeReport;
  readonly characters: number;
  readonly tableRows: number;
}

export function sampleCard(id: string, gap: number, report: JudgeReport, bid: string): SampleCard {
  return {
    id,
    gap,
    report,
    characters: contentCharacters(bid),
    tableRows: bid.split("\n").filter((line) => /^\s*\d{1,3}\s+\S+(\s+\S+){2,}/u.test(line)).length,
  };
}

function cardText(card: SampleCard): string {
  const { report } = card;
  return `样本 ${card.id}｜距入围线 ${card.gap >= 0 ? "+" : ""}${card.gap.toFixed(1)} 分｜正文 ${card.characters} 字｜表格行约 ${card.tableRows}
  各因素（得分点数/充实度/覆盖度/针对性）：${report.items.map((i) => `${i.name} ${i.points}/${i.depth.toFixed(0)}/${i.breadth.toFixed(0)}/${i.fit.toFixed(0)}`).join("；")}
  长处：${report.strengths.slice(0, 5).join("；")}
  单薄处：${report.items
    .flatMap((i) => i.missing.slice(0, 2))
    .slice(0, 10)
    .join("；")}
  硬伤：${report.issues
    .slice(0, 5)
    .map((i) => i.problem)
    .join("；")}`;
}

const FEATURE_LABELS: Readonly<Record<string, string>> = {
  volume: "正文字数",
  breadth: "覆盖度",
  depth: "充实度",
  points: "得分点数",
};

const SYSTEM = `你是评标机制研究员。给你若干份技术标的评审摘要，以及它们在真实评标大模型下距入围线的分差。请推断该评标大模型实际看重什么。
要求：只归纳样本支持的规律，对照高低两组逐条核对；区分有区分度的因素与两组都有或都没有的因素；样本少时明说把握不大；规律必须关于标书的实质内容，可以逐条核对。name、high、low 写成适用于任何项目的通用要求，不出现样本编号、项目名、地名和具体工程量；样本编号与差异只写在 evidence。只输出 JSON。`;

export interface Criterion {
  readonly name: string;
  readonly weight: number;
  readonly high: string;
  readonly low: string;
  readonly evidence: string;
}

export interface InducedCriteria {
  readonly criteria: readonly Criterion[];
  readonly nonFactors: readonly string[];
  readonly summary: string;
}

export function induceCriteria(
  client: LlmClient,
  endpoint: LlmEndpoint,
  rubric: string,
  cards: readonly SampleCard[],
  correlations: Readonly<Record<string, number>>,
  signal?: AbortSignal,
): Promise<InducedCriteria> {
  const ordered = [...cards].sort((a, b) => b.gap - a.gap);
  const measured = Object.entries(correlations)
    .map(([name, rho]) => `${FEATURE_LABELS[name] ?? name} ${rho.toFixed(2)}`)
    .join("，");
  return client.json(
    endpoint,
    {
      system: SYSTEM,
      signal,
      maxTokens: 32_000,
      user: `【公开的评分标准】\n${rubric}\n\n【计量指标与真实结果的秩相关】\n${measured}\n\n【样本，按真实结果从好到差】\n${ordered.map(cardText).join("\n\n")}

输出 JSON：
{"criteria":[{"name":"标准名称","weight":权重（合计 100）,"high":"入围标书的通用做法","low":"落选标书的典型表现","evidence":"支持它的样本编号与差异"}],
"nonFactors":["看似重要但样本不支持的因素"],"summary":"两三句话概括偏好与把握程度"}
criteria 5 至 8 条，按权重从大到小。`,
    },
    (value) => {
      const data = value as Record<string, unknown>;
      const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
      const criteria = (Array.isArray(data.criteria) ? data.criteria : [])
        .map((raw) => {
          const c = raw as Record<string, unknown>;
          return {
            name: text(c.name),
            weight: Number(c.weight) || 0,
            high: text(c.high),
            low: text(c.low),
            evidence: text(c.evidence),
          };
        })
        .filter((c) => c.name && c.weight > 0);
      if (criteria.length < 3) throw new Error("Too few criteria were induced");
      return {
        criteria,
        nonFactors: (Array.isArray(data.nonFactors) ? data.nonFactors : [])
          .map(text)
          .filter(Boolean),
        summary: text(data.summary),
      };
    },
  );
}

export const criteriaText = (induced: InducedCriteria | null): string =>
  induced
    ? induced.criteria
        .map((c, i) => `${i + 1}. ${c.name}（权重 ${c.weight}）应做到：${c.high}；避免：${c.low}`)
        .join("\n")
    : "";
