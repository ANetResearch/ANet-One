/**
 * 收尾审校：优化稿有没有弄丢或改动原稿的实质内容。
 *
 * 盲比只回答「哪个更好」，看不出少了一条安全措施或放宽了一项承诺；数字与日期的对照又只看数字。
 * 这里由模型逐节找出差别，引文由程序核实（引不出原文的不算），再以局部编辑补回，不重写整节。
 */
import { factTokens, stripNotes } from "./guards.js";
import type { LlmClient, LlmEndpoint } from "./llmClient.js";

export interface AlteredText {
  readonly before: string;
  readonly after: string;
  /** 招标文件写的是新的数值，原稿的数值在招标文件里找不到。 */
  readonly tender?: true;
}

export interface Drift {
  /** 原稿写明而优化稿没有的措施、风险、配置或要求（原稿短句）。 */
  readonly dropped: readonly string[];
  readonly altered: readonly AlteredText[];
}

export const plain = (text: string) =>
  text.normalize("NFKC").replace(/[\s|，。；：、“”"'‘’（）()《》【】\-—,.;:!?！？]/gu, "");

const grams = (text: string) =>
  Array.from({ length: Math.max(0, text.length - 1) }, (_, i) => text.slice(i, i + 2));

/** 短句的字词有多大比例集中出现在文中某一处（0–1）。 */
export function coverage(quote: string, text: string): number {
  const wanted = new Set(grams(plain(quote)));
  const body = plain(text);
  if (wanted.size === 0) return 1;
  const size = Math.max(60, wanted.size * 2);
  let best = 0;
  for (let i = 0; i === 0 || i < body.length; i += Math.ceil(size / 4)) {
    const found = new Set(grams(body.slice(i, i + size)).filter((g) => wanted.has(g)));
    best = Math.max(best, found.size / wanted.size);
  }
  return best;
}

const LOST_SYSTEM = `你是施工技术标的审校人员，核对改写稿有没有弄丢原稿的实质内容。程序已经列出原稿中在改写稿里找不到相同字词的句子，请逐条判断。
算丢失：句子写明了具体的措施、工序要求、风险、设备或材料配置、人员职责、检查验收或送检要求、记录归档、应急处置，而改写稿里没有对应内容。
不算丢失：换了说法、合并进表格或别的句子而要求仍在；口号、目标、套话、说明意义或效果的话；章节引语、目录、表头、页眉页脚；与本项目无关的内容；与招标项目事实冲突而删改的内容。
改写说明只作参考：以“本项目没有”“套用其他项目”“精简重复”为由删去的措施，招标项目事实不能证实的，仍算丢失，安全措施尤其如此。
含有做法、部位、次数、时限或检查要求的句子，拿不准时算丢失。只输出 JSON。`;

const ALTERED_SYSTEM = `你是施工技术标的审校人员，核对改写稿有没有改动原稿的要求。只报同一件事在两稿里要求不同的地方：人员资格或职称、责任人、专职或兼职、频次、数量、规格、标准、工序先后、期限、承诺的宽严。逐段逐表核对，不要遗漏；意思相同、只是更具体、或只是新增的内容不报。
correction：只有原稿此处自相矛盾、计算错误，或与招标项目事实冲突，改写稿据此改正的，才填 true；为了更合理、避免闲置、提高或放宽要求而改的，一律填 false。
before 逐字摘自原稿，after 逐字摘自改写稿，各不超过 40 字，且要带上说的是什么事。没有就输出空数组。只输出 JSON。`;

const REPAIR_SYSTEM = `你是施工技术标的审校人员。改写稿弄丢或改动了原稿的一些内容，请用局部编辑补回，不改动其他文字。
1. 每条编辑把改写稿中的一处文字 find 换成 replace。find 逐字摘自改写稿，在全文只出现一次，不跨行，尽量短。
2. 丢失的内容：放到说同一件事的段落或表格单元格里，用原稿的做法、数值和用词，写得精练；find 取该处的一个短句，replace 是这个短句加上补回的内容。
3. 被改动的内容：改回原稿的要求。
4. 不增加原稿没有的数字和做法，不写说明，不写给评审者的话。
5. 原稿的说法与招标项目事实的明文冲突时，跳过这一条；其余每一条都要补回。
只输出 JSON。`;

const REVIEW_SYSTEM = `你是投标文件的合规复核人员。下面的编辑要把原稿的内容写回标书，请逐条核对写回之后是否正确。
只有写回的内容与招标文件的明文要求冲突时才否决，例如人员资格、职称、期限、数量、规格低于或不同于招标文件；否决时在 tender 中逐字引用招标项目事实或招标文件原文里与之冲突的那句话，不超过 40 字。
招标文件没有提到的不否决；改写说明里的理由不是招标依据，不能单凭它否决。只输出 JSON。`;

export interface ContinuityInput {
  readonly title: string;
  readonly original: string;
  readonly after: string;
  /** 优化稿其余各节：内容挪过去的不算丢失。 */
  readonly elsewhere: string;
  readonly tenderText: string;
  /** 招标项目事实，用来判断改动是不是在改正错误。 */
  readonly facts: string;
  readonly reasons: readonly string[];
}

/** 低于这个比例的原稿句子交给模型判断是否丢失。 */
const SUSPECT = 0.65;
const MAX_SUSPECTS = 160;

/** 原稿中在优化稿里找不到相同字词的句子。由程序列出，模型只做判断，不靠它从头找。 */
export function suspects(original: string, after: string, elsewhere: string): string[] {
  const found = new Set<string>();
  // PDF 提取的正文在句中换行：先接起来，表格行（多处连续空格）单独成句。
  const joined = original.replace(
    /([^\s。；：|])\n[ \t]*(?=[^\s（(0-9一二三四五六七八九十|])/gu,
    "$1",
  );
  for (const part of joined.split(/[。；\n]|\s{3,}/u)) {
    const clause = part.trim();
    const size = plain(clause).length;
    if (size < 8 || /[.…·]{4,}/u.test(clause)) continue;
    if (coverage(clause, after) < SUSPECT && coverage(clause, elsewhere) < SUSPECT)
      found.add(clause.slice(0, 160));
  }
  return [...found].slice(0, MAX_SUSPECTS);
}

const digits = (text: string) => text.replace(/[\d.]/gu, "");

/** 招标文件里有没有一处同时写着这件事和这个数值。 */
function stated(value: string, about: string, tenderLines: readonly string[]): boolean {
  return tenderLines.some(
    (_, i) =>
      factTokens(tenderLines[i]!).has(value) &&
      coverage(digits(about), tenderLines.slice(Math.max(0, i - 2), i + 3).join("")) >= 0.5,
  );
}

function followsTender(before: string, after: string, tenderLines: readonly string[]): boolean {
  const [old, now] = [factTokens(before), factTokens(after)];
  const added = [...now].filter((t) => !old.has(t));
  const removed = [...old].filter((t) => !now.has(t));
  if (added.length === 0) return false;
  const known = factTokens(tenderLines.join("\n"));
  // 旧数值在招标文件里完全没有、新数值有：不必再看是不是同一处。
  if (removed.length && added.every((t) => known.has(t)) && !removed.some((t) => known.has(t)))
    return true;
  return (
    added.every((t) => stated(t, after, tenderLines)) &&
    removed.every((t) => !stated(t, before, tenderLines))
  );
}

interface Finding extends Drift {
  /** 改正原稿错误的改动：列给用户，不自动改回。 */
  readonly declared: readonly AlteredText[];
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const reasonList = (input: ContinuityInput) =>
  input.reasons.map((reason) => `- ${reason}`).join("\n") || "（无）";

const versions = (input: ContinuityInput) => `【章节】${input.title}

【原稿】
<<<
${input.original}
>>>

【改写稿】
<<<
${input.after}
>>>`;

async function findDropped(
  client: LlmClient,
  endpoint: LlmEndpoint,
  input: ContinuityInput,
  signal?: AbortSignal,
): Promise<string[]> {
  const list = suspects(input.original, input.after, input.elsewhere);
  if (list.length === 0) return [];
  const lost = await client.json(
    endpoint,
    {
      system: LOST_SYSTEM,
      user: `【招标项目事实】
${input.facts}

${versions(input)}

【改写说明】
${reasonList(input)}

【待判断的原稿句子】
${list.map((clause, k) => `${k + 1}. ${clause}`).join("\n")}

输出 JSON：{"lost":[丢失的句子编号]}`,
      temperature: 0,
      maxTokens: 24_000,
      signal,
    },
    (value) => {
      const { lost } = value as { lost?: unknown };
      if (!Array.isArray(lost)) throw new Error("The audit has no list");
      return new Set(lost.map(Number));
    },
  );
  return list.filter((_, k) => lost.has(k + 1));
}

async function findAltered(
  client: LlmClient,
  endpoint: LlmEndpoint,
  input: ContinuityInput,
  signal?: AbortSignal,
): Promise<Pick<Finding, "altered" | "declared">> {
  const items = await client.json(
    endpoint,
    {
      system: ALTERED_SYSTEM,
      user: `【招标项目事实】
${input.facts}

${versions(input)}

【改写说明】
${reasonList(input)}

输出 JSON：{"altered":[{"before":"原稿短句","after":"改写稿短句","correction":true 或 false}]}`,
      temperature: 0,
      maxTokens: 24_000,
      signal,
    },
    (value) => {
      const { altered } = value as { altered?: unknown };
      if (!Array.isArray(altered)) throw new Error("The audit has no list");
      return altered as Record<string, unknown>[];
    },
  );
  const [original, after] = [plain(input.original), plain(input.after)];
  const tenderLines = input.tenderText.split("\n");
  const altered: AlteredText[] = [];
  const declared: AlteredText[] = [];
  for (const item of items) {
    const [was, is] = [text(item?.before), text(item?.after)];
    const [a, b] = [plain(was), plain(is)];
    if (a.length < 2 || b.length < 2 || b.includes(a)) continue;
    // 引文必须真的在各自的稿子里；原稿的说法仍在新稿里的不算改动。
    if (!original.includes(a) || !after.includes(b) || after.includes(a)) continue;
    if (followsTender(was, is, tenderLines))
      declared.push({ before: was, after: is, tender: true });
    else (item.correction === true ? declared : altered).push({ before: was, after: is });
  }
  return { altered, declared };
}

/** 找出一节的差别；只保留能在两稿中核实的。 */
export async function auditSection(
  client: LlmClient,
  endpoint: LlmEndpoint,
  input: ContinuityInput,
  signal?: AbortSignal,
): Promise<Finding> {
  const [dropped, changes] = await Promise.all([
    findDropped(client, endpoint, input, signal),
    findAltered(client, endpoint, input, signal),
  ]);
  return { dropped, ...changes };
}

/** 原稿短句所在的几行，供补回时参照。 */
function context(quote: string, original: string): string {
  const lines = original.split("\n");
  const key = plain(quote).slice(0, 10);
  const at = lines.findIndex((_, i) => plain(lines.slice(i, i + 2).join("")).includes(key));
  return at < 0
    ? quote
    : lines
        .slice(Math.max(0, at - 1), at + 4)
        .join("\n")
        .slice(0, 400);
}

/** 已经改正的旧数值：补回别的内容时不得再带进来。 */
export function correctedValues(declared: readonly AlteredText[]): Set<string> {
  const values = new Set<string>();
  for (const { before, after } of declared) {
    const now = factTokens(after);
    for (const token of factTokens(before)) if (!now.has(token)) values.add(token);
  }
  return values;
}

export interface Edit {
  readonly find: string;
  readonly replace: string;
}

/** 招标文件中与这段文字用词最接近的几处。 */
export function tenderExcerpts(about: string, tenderText: string, count = 3): string[] {
  const wanted = new Set(grams(plain(about)));
  const lines = tenderText.split("\n").filter((line) => line.trim());
  const scored: { at: number; score: number }[] = [];
  for (let at = 0; at < lines.length; at += 2) {
    const found = new Set(
      grams(plain(lines.slice(at, at + 4).join(""))).filter((gram) => wanted.has(gram)),
    );
    if (found.size >= 3) scored.push({ at, score: found.size });
  }
  scored.sort((a, b) => b.score - a.score);
  const chosen: number[] = [];
  for (const { at } of scored) {
    if (chosen.length >= count) break;
    if (chosen.every((other) => Math.abs(other - at) >= 4)) chosen.push(at);
  }
  return chosen.map((at) =>
    lines
      .slice(at, at + 4)
      .map((line) => line.trim())
      .join(" ")
      .slice(0, 240),
  );
}

/** 复核补回的编辑：审校只对照原稿，而原稿本身可能就是错的，写回前要对照招标文件。 */
async function reviewEdits(
  client: LlmClient,
  endpoint: LlmEndpoint,
  input: ContinuityInput,
  edits: readonly Edit[],
  signal?: AbortSignal,
): Promise<readonly Edit[]> {
  if (edits.length === 0) return edits;
  const list = edits.map((edit, k) => {
    const excerpts = tenderExcerpts(`${edit.find}${edit.replace}`, input.tenderText);
    return `${k + 1}. 现在：${edit.find}
写回后：${edit.replace}
招标文件相关原文：
${excerpts.map((line) => `- ${line}`).join("\n") || "（没有找到）"}`;
  });
  const rejected = await client.json(
    endpoint,
    {
      system: REVIEW_SYSTEM,
      user: `【章节】${input.title}

【招标项目事实】
${input.facts}

【改写说明】
${reasonList(input)}

【待复核的编辑】
${list.join("\n\n")}

输出 JSON：{"reject":[{"id":编辑编号,"tender":"招标文件原话"}]}，没有则为空数组`,
      temperature: 0,
      maxTokens: 24_000,
      signal,
    },
    (value) => {
      const { reject } = value as { reject?: unknown };
      if (!Array.isArray(reject)) throw new Error("The review has no list");
      return reject as { id?: unknown; tender?: unknown }[];
    },
  );
  // 引不出招标文件原话的否决不算数，否则安全措施会因为一句「本项目没有」而补不回来。
  const source = plain(`${input.facts}\n${input.tenderText}`);
  const refused = new Set(
    rejected
      .filter((item) => {
        const quote = plain(text(item?.tender));
        return quote.length >= 6 && source.includes(quote);
      })
      .map((item) => Number(item.id)),
  );
  return edits.filter((_, k) => !refused.has(k + 1));
}

/** 套用局部编辑；find 找不到、不唯一，或会带回已改正数值的跳过。 */
export function applyEdits(
  after: string,
  edits: readonly Edit[],
  banned: ReadonlySet<string> = new Set(),
): string {
  let result = after;
  for (const { find, replace } of edits) {
    const had = factTokens(find);
    if ([...factTokens(replace)].some((token) => banned.has(token) && !had.has(token))) continue;
    const at = find ? result.indexOf(find) : -1;
    if (at < 0 || result.includes(find, at + 1)) continue;
    // 表格单元格里不能换行，否则会拆散表格。
    const line = result.slice(result.lastIndexOf("\n", at) + 1, at + find.length);
    const value = line.trimStart().startsWith("|") ? replace.replace(/\n+/gu, "；") : replace;
    result = result.slice(0, at) + value + result.slice(at + find.length);
  }
  return result;
}

export async function repairSection(
  client: LlmClient,
  endpoint: LlmEndpoint,
  input: ContinuityInput,
  drift: Drift,
  banned: ReadonlySet<string>,
  signal?: AbortSignal,
): Promise<string> {
  const list = [
    ...drift.dropped.map((q) => `丢失：“${q}”\n原稿上下文：\n${context(q, input.original)}`),
    ...drift.altered.map(
      (c) =>
        `改动：原稿“${c.before}”，改写稿“${c.after}”\n原稿上下文：\n${context(c.before, input.original)}`,
    ),
  ];
  const edits = await client.json(
    endpoint,
    {
      system: REPAIR_SYSTEM,
      user: `【章节】${input.title}

【招标项目事实】
${input.facts}

【改写稿】
<<<
${input.after}
>>>

【需要补回或改回的内容】
${list.map((item, k) => `${k + 1}. ${item}`).join("\n\n")}
${banned.size ? `\n原稿中的这些数值有误，改写稿已改正，不得写回：${[...banned].join("、")}\n` : ""}
输出 JSON：{"edits":[{"find":"改写稿中的短句","replace":"替换后的文字"}]}`,
      temperature: 0,
      maxTokens: 32_000,
      signal,
    },
    (value) => {
      const data = value as { edits?: unknown };
      if (!Array.isArray(data.edits)) throw new Error("The repair has no edits");
      return data.edits
        .map((e: { find?: unknown; replace?: unknown }) => ({
          find: typeof e?.find === "string" ? e.find : "",
          replace: typeof e?.replace === "string" ? e.replace : "",
        }))
        .filter((e) => e.find && e.replace);
    },
  );
  const sound = await reviewEdits(client, endpoint, input, edits, signal);
  return stripNotes(applyEdits(input.after, sound, banned), input.original);
}

export interface Reconciled {
  readonly after: string;
  /** 补不回来的，以及有意的改动：都要给用户核对。 */
  readonly drift: Drift;
  /** 不采用补回后的文本时，应列给用户的差别。 */
  readonly initial: Drift;
}

const PASSES = 2;

/**
 * 审校并补回一节。accept 是守护检查：补回后的文本不合格就保留补回前的，差别照样列出。
 */
export async function reconcileSection(
  client: LlmClient,
  endpoint: LlmEndpoint,
  input: ContinuityInput,
  accept: (after: string) => boolean,
  signal?: AbortSignal,
): Promise<Reconciled> {
  let after = input.after;
  let dropped: readonly string[] = [];
  let initial: Drift = { dropped: [], altered: [] };
  const altered = new Map<string, AlteredText>();
  const corrected: AlteredText[] = [];
  for (let pass = 1; pass <= PASSES; pass += 1) {
    const current = { ...input, after };
    const found = await auditSection(client, endpoint, current, signal);
    // 上一遍补回后不再被指出的，就是补好了。
    dropped = found.dropped;
    if (pass === 1) initial = { dropped, altered: [...found.altered, ...found.declared] };
    corrected.push(...found.declared);
    for (const c of [...found.altered, ...found.declared]) altered.set(plain(c.before), c);
    if (found.dropped.length + found.altered.length === 0) break;
    const banned = correctedValues(corrected);
    const repaired = await repairSection(client, endpoint, current, found, banned, signal);
    if (repaired === after || !accept(repaired)) break;
    after = repaired;
  }
  const body = plain(after);
  return {
    after,
    initial,
    drift: {
      dropped: dropped.filter((quote) => coverage(quote, after) < SUSPECT),
      altered: [...altered.values()].filter(
        (c) => body.includes(plain(c.after)) && !body.includes(plain(c.before)),
      ),
    },
  };
}
