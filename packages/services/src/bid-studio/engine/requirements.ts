/**
 * 硬性要求对照：标书与招标文件明文冲突的地方（人员资格、期限、数量、标准）。
 *
 * 评委通读全文时会漏掉这类单点错误，而它可能直接影响评审；这里只拿要求去对照，两边的引文都由程序核实。
 */
import { plain } from "./continuity.js";
import type { GuardFinding } from "./guards.js";
import type { JudgeIssue } from "./judge.js";
import type { LlmClient, LlmEndpoint } from "./llmClient.js";

const SYSTEM = `你是投标文件的合规复核人员。请拿招标项目事实与硬性要求逐条对照施工组织设计全文，找出明文冲突的地方。
冲突指：标书写的人员资格、职称、人数、工期、期限、数量、规格、标准、份数低于或不同于招标要求。两处说的必须是同一个对象、同一个范围：不同的构件、分项与总量、不同村组或路段的数量不能相比。标书没有提到、写得更严、或只是措辞不同的不算。
同一冲突在标书多处出现的，每一处都要列出。quote 逐字摘自标书，tender 逐字摘自招标项目事实，各不超过 50 字，且要带上说的是什么事。没有就输出空数组。只输出 JSON。`;

const QUANTITY =
  /\d[\d,.]*\s*(?:平方米|立方米|公里|米|㎡|m²|m³|m2|m3|m(?![a-z])|盏|套|株|棵|座|台|处|个|根|块|组|亩|t(?![a-z])|吨)/giu;
const GENERIC = /混凝土|预制|安装|新建|建设|打造|方面|工程|面积|总量|合计|数量|左右|约|共|计|为/gu;

/** 数量前面的几个字：它说的是什么东西。 */
function subjects(text: string): Set<string>[] {
  return [...text.normalize("NFKC").matchAll(QUANTITY)].map((m) => {
    const before = plain(text.normalize("NFKC").slice(Math.max(0, m.index - 16), m.index))
      .replace(/[\d.a-z²³㎡]/giu, "")
      .replace(GENERIC, "")
      .slice(-8);
    return new Set(
      Array.from({ length: Math.max(0, before.length - 1) }, (_, i) => before.slice(i, i + 2)),
    );
  });
}

/** 两边都是带单位的数量时，说的必须是同一样东西；否则会把一个分项的数量改成另一个分项的。 */
export function sameSubject(quote: string, tender: string): boolean {
  const [ours, theirs] = [subjects(quote), subjects(tender)];
  if (ours.length === 0 || theirs.length === 0) return true;
  return ours.some((a) => theirs.some((b) => [...a].some((gram) => b.has(gram))));
}

export interface Conflict extends JudgeIssue {
  /** 招标文件的原话。 */
  readonly tender: string;
  /**
   * 数量不一致只报告，不交给改写：标书的分项数量多出自工程量清单，比招标公告的概述更准，自动改会改错。
   */
  readonly quantity: boolean;
}

export async function findConflicts(
  client: LlmClient,
  endpoint: LlmEndpoint,
  facts: string,
  bid: string,
  signal?: AbortSignal,
): Promise<Conflict[]> {
  const items = await client.json(
    endpoint,
    {
      system: SYSTEM,
      user: `【施工组织设计全文】
<<<
${bid}
>>>

【招标项目事实与硬性要求】
${facts}

输出 JSON：{"conflicts":[{"item":"涉及的事项","quote":"标书原话","tender":"招标原话"}]}`,
      temperature: 0,
      maxTokens: 32_000,
      signal,
    },
    (value) => {
      const { conflicts } = value as { conflicts?: unknown };
      if (!Array.isArray(conflicts)) throw new Error("The check has no list");
      return conflicts as Record<string, unknown>[];
    },
  );
  const [body, source] = [plain(bid), plain(facts)];
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const seen = new Set<string>();
  return items.flatMap((raw): Conflict[] => {
    const [quote, tender] = [text(raw?.quote), text(raw?.tender)];
    const [a, b] = [plain(quote), plain(tender)];
    if (a.length < 4 || b.length < 4 || a === b || seen.has(a)) return [];
    if (!body.includes(a) || !source.includes(b) || !sameSubject(quote, tender)) return [];
    seen.add(a);
    return [
      {
        item: text(raw?.item),
        severity: "high",
        quote,
        tender,
        quantity: subjects(quote).length > 0 && subjects(tender).length > 0,
        problem: `与招标文件不符，招标文件为“${tender}”`,
        suggestion: "按招标文件改正，正文直接写正确的内容",
      },
    ];
  });
}

/** 给用户看的合规发现；同一条要求涉及的几处合为一条。 */
export function conflictFindings(conflicts: readonly Conflict[]): GuardFinding[] {
  const groups = new Map<string, Conflict[]>();
  for (const conflict of conflicts) {
    const key = plain(conflict.tender);
    groups.set(key, [...(groups.get(key) ?? []), conflict]);
  }
  return [...groups.values()].map((group) => {
    const { tender, quantity } = group[0]!;
    const quotes = group.slice(0, 3).map((c) => c.quote.replace(/\s+/gu, " "));
    return {
      kind: "requirement",
      severity: "medium",
      detail: `${group.length > 1 ? `有 ${group.length} 处` : ""}可能与招标文件不符，招标文件写的是“${tender}”。${
        quantity ? "数量没有自动修改，请按工程量清单核对。" : ""
      }`,
      quote: quotes.join("”“"),
    };
  });
}
