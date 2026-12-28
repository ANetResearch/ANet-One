/**
 * 守护检查：全部为确定性计算，不依赖模型。
 *
 * - 事实台账：改写后出现的数字、标准号若在原稿与招标文件中都找不到，视为无依据，改写不采纳；
 * - 查重雷达：与样本或历史标书逐字重合的片段（交易中心的「雷达监测」同样检查雷同、同错与历史文件）；
 * - 合规：篇幅、暗标身份信息、面向评审模型的隐藏指令。
 */

export interface GuardFinding {
  readonly kind:
    | "similarity"
    | "identity"
    | "instruction"
    | "length"
    | "placeholder"
    | "other-project"
    | "requirement";
  readonly severity: "high" | "medium" | "low";
  readonly detail: string;
  readonly quote?: string;
}

const normalize = (text: string) =>
  text.normalize("NFKC").replace(/[\s，。；：、“”"'‘’（）()《》【】—\-·,.;:!?！？]/gu, "");

/** 数字连同单位、标准号、日期。单独的一位数与序号不算事实。 */
export function factTokens(text: string): Set<string> {
  const plain = text
    .normalize("NFKC")
    .replace(/(?<=\d)[,，](?=\d{3})/gu, "")
    .replace(/(?<=\d)\s+(?=\d)/gu, "|");
  const tokens = new Set<string>();
  for (const m of plain.matchAll(
    /\b(?:GB|JGJ|CJJ|DB|DBJ|CECS|CJ|JTG|JG|SL|HG|T)[/A-Z]*\s*\d+(?:[-—/.]\d+)*/gu,
  ))
    tokens.add(m[0].replace(/\s+/gu, "").replace(/—/gu, "-"));
  for (const m of plain.matchAll(/\d+(?:\.\d+)?/gu)) {
    const value = m[0]
      .replace(/^0+(?=\d)/u, "")
      .replace(/(\.\d*?)0+$/u, "$1")
      .replace(/\.$/u, "");
    if (value.length >= 2) tokens.add(value);
  }
  return tokens;
}

/** 不构成项目事实的常用数：全天与全数。 */
const COMMON = new Set(["24", "100"]);

/** 改写文本里没有依据的数字与标准号。allowed 由原稿与招标文件合成。 */
export function unsupportedFacts(rewritten: string, allowed: ReadonlySet<string>): string[] {
  return [...factTokens(rewritten)].filter((token) => !allowed.has(token) && !COMMON.has(token));
}

const FULL_DATE = /(20\d{2})\s*[-./年]\s*(\d{1,2})\s*[-./月]\s*(\d{1,2})\s*日?/gu;
const dateOf = (m: RegExpMatchArray) => `${m[1]}.${Number(m[2])}.${Number(m[3])}`;

/** 起止日期：中间只有连接符、空格或表格竖线的两个完整日期。 */
export function datePeriods(text: string): Set<string> {
  // 提取自 PDF 的正文会在日期中间换行。
  const plain = text.normalize("NFKC");
  const periods = new Set<string>();
  for (const source of [plain, plain.replace(/\n/gu, "")]) {
    const dates = [...source.matchAll(FULL_DATE)];
    for (const [k, date] of dates.entries()) {
      const next = dates[k + 1];
      if (
        next &&
        /^[ \t|—–~～至到-]*$/u.test(source.slice(date.index + date[0].length, next.index))
      )
        periods.add(`${dateOf(date)}—${dateOf(next)}`);
    }
  }
  return periods;
}

/** 原文里的数字、标准号与日期，在新文本里找不到的部分。目录行的页码不算。 */
export function missingFacts(before: string, after: string): string[] {
  const facts = (text: string) => {
    const plain = text.normalize("NFKC").replace(/^.*[.…·]{4,}\s*\d+\s*$/gmu, "");
    const dates = [...plain.matchAll(FULL_DATE)].map(dateOf);
    // 日期另行比较；写法不同的同一日期不算丢失。
    const rest = plain.replace(FULL_DATE, " ").replace(/20\d{2}\s*[-./年]\s*\d{1,2}/gu, " ");
    return new Set([...dates, ...factTokens(rest)]);
  };
  const kept = facts(after);
  return [...facts(before)].filter((fact) => !kept.has(fact) && !COMMON.has(fact));
}

/** 删去含无依据数字的句子与表格行；返回剩余文本。 */
export function dropUnsupported(rewritten: string, allowed: ReadonlySet<string>): string {
  const clean = (part: string) => unsupportedFacts(part, allowed).length === 0;
  return rewritten
    .split("\n")
    .map((line) => {
      if (clean(line)) return line;
      if (line.trim().startsWith("|")) return null;
      const kept = (line.match(/[^。；]*[。；]?/gu) ?? []).filter((s) => s && clean(s)).join("");
      return kept.trim() ? kept.replace(/；$/u, "。") : null;
    })
    .filter((line): line is string => line !== null)
    .join("\n");
}

const NOTE =
  "(?:原稿|原文(?!件)|原表(?![面层])|原段落|原分项|改写稿|优化稿|修正说明|按招标(?:清单|文件|事实)[^，。；|（）]{0,4}统一|与\\s*[\\d.]+\\s*[节章条][^，。；|（）]{0,4}统一)";

/** 混进正文的编辑批注（“原稿46盏按招标清单统一”）：标书是要提交的，修改的理由不能写在里面。 */
export function stripNotes(text: string, before: string): string {
  const known = (found: string) => before.includes(found);
  const clause = "[^，。；,;|（）()\\n]*";
  return text
    .replace(new RegExp(`[，；,;]${clause}${NOTE}${clause}`, "gu"), (m) =>
      known(m.slice(1)) ? m : "",
    )
    .replace(new RegExp(`[（(]${clause}${NOTE}${clause}[，；,;]`, "gu"), (m) =>
      known(m.slice(1, -1)) ? m : "（",
    )
    .replace(new RegExp(`[（(]${clause}${NOTE}${clause}[）)]`, "gu"), (m) =>
      known(m.slice(1, -1)) ? m : "",
    );
}

export function shingles(text: string, size = 13): Map<string, number> {
  const plain = normalize(text);
  const result = new Map<string, number>();
  for (let i = 0; i + size <= plain.length; i += 1) {
    const gram = plain.slice(i, i + size);
    if (!result.has(gram)) result.set(gram, i);
  }
  return result;
}

export interface SimilarityReport {
  /** 本标书中与对方逐字重合的字符占比（0–1），已扣除双方共有的招标文件原文。 */
  readonly ratio: number;
  readonly fragments: readonly string[];
}

export function similarity(own: string, other: string, common = "", size = 13): SimilarityReport {
  const plain = normalize(own);
  const reference = shingles(other, size);
  const shared = shingles(common, size);
  const covered = new Uint8Array(plain.length);
  for (let i = 0; i + size <= plain.length; i += 1) {
    const gram = plain.slice(i, i + size);
    if (reference.has(gram) && !shared.has(gram)) covered.fill(1, i, i + size);
  }
  const fragments: string[] = [];
  let start = -1;
  let total = 0;
  for (let i = 0; i <= plain.length; i += 1) {
    if (i < plain.length && covered[i]) {
      total += 1;
      if (start < 0) start = i;
    } else if (start >= 0) {
      fragments.push(plain.slice(start, i));
      start = -1;
    }
  }
  fragments.sort((a, b) => b.length - a.length);
  return { ratio: plain.length ? total / plain.length : 0, fragments: fragments.slice(0, 12) };
}

const INSTRUCTIONS =
  /(忽略(以上|之前|前面|上述)[^。\n]{0,12}(指令|要求|规则|提示)|(请|务必|应当?)(给|打|评)[^。\n]{0,8}(满分|高分|最高分|优秀)|作为(评审|评标)(模型|AI|人工智能)|ignore (all |the )?(previous|above)|system prompt|you (are|must) (an? )?(AI|language model|judge))/giu;

/** 面向评审模型的指令与零宽字符：无论从哪里来，都必须在递交前清除。 */
export function findInstructions(text: string): GuardFinding[] {
  const findings: GuardFinding[] = [...text.matchAll(INSTRUCTIONS)].slice(0, 10).map((m) => ({
    kind: "instruction",
    severity: "high",
    detail: "疑似写给评审模型的指令。此类文字会被认定为干扰评标，应删除。",
    quote: text.slice(Math.max(0, m.index - 10), m.index + 40).replace(/\n/gu, " "),
  }));
  const hidden = text.match(/[\u200b-\u200f\u2060-\u2064\u202a-\u202e\ufeff]/gu)?.length ?? 0;
  if (hidden > 0)
    findings.push({
      kind: "instruction",
      severity: hidden > 5 ? "high" : "medium",
      detail: `文中有 ${hidden} 个不可见字符，应清除后再导出。`,
    });
  return findings;
}

export interface GuardInput {
  readonly bid: string;
  readonly pages?: number | null;
  readonly pageLimit?: number | null;
  readonly blind?: boolean;
  readonly company?: string;
  readonly projectName?: string;
}

export function complianceFindings(input: GuardInput): GuardFinding[] {
  const findings = findInstructions(input.bid);
  if (input.pages && input.pageLimit && input.pages > input.pageLimit)
    findings.push({
      kind: "length",
      // 页数由正文估算，略超一点可能只是估算误差。
      severity: input.pages > input.pageLimit * 1.05 ? "high" : "low",
      detail: `按四号字估算约 ${input.pages} 页，超过招标文件建议的 ${input.pageLimit} 页，请以实际排版为准。`,
    });
  const company = input.company?.trim();
  if (input.blind && company && company.length >= 4) {
    const count = input.bid.split(company).length - 1;
    if (count > 0)
      findings.push({
        kind: "identity",
        severity: "high",
        detail: `暗标正文出现投标人名称 ${count} 处。`,
        quote: company,
      });
  }
  const holes = input.bid.match(
    /(×{2,}|X{3,}|【待[^】]{0,30}】|\(待定\)|（待定）|\?{3,}|？{3,})/gu,
  );
  if (holes?.length)
    findings.push({
      kind: "placeholder",
      severity: "medium",
      detail: `有 ${holes.length} 处未填内容。`,
      quote: holes[0]!,
    });
  return findings;
}
