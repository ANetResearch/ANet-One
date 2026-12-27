/** 文本处理：清洗、分节、评分标准定位。全部是纯函数。 */

export interface BidSection {
  readonly id: string;
  readonly title: string;
  readonly text: string;
}

/** 去掉目录点线、页码行、逐页重复的页眉，并把 PDF 的折行接回成段。 */
export function cleanBidText(raw: string): string {
  const pages = raw.replace(/\r/gu, "").split("\f");
  const headCount = new Map<string, number>();
  const norm = (line: string) => line.replace(/\s+/gu, "");
  for (const page of pages) {
    const seen = new Set(page.split("\n").map(norm).filter(Boolean).slice(0, 3));
    for (const line of seen) headCount.set(line, (headCount.get(line) ?? 0) + 1);
  }
  const repeated = (line: string) =>
    pages.length >= 8 && (headCount.get(norm(line)) ?? 0) >= pages.length * 0.5;
  const out: string[] = [];
  for (const page of pages) {
    for (const line of page.split("\n")) {
      const text = line.replace(/[ \t\u3000]+/gu, " ").trim();
      if (!text || repeated(line)) continue;
      if (/^[-—\s]*\d{1,3}[-—\s]*$/u.test(text)) continue;
      if (/[.．…·]{6,}\s*\d*\s*$/u.test(text)) continue;
      out.push(text);
    }
  }
  const joined: string[] = [];
  for (const line of out) {
    const previous = joined.at(-1);
    const startsNew =
      HEADING.test(line) || /^[（(]?\d{1,2}[)）.、．]/u.test(line) || /^[①-⑳•●■◆]/u.test(line);
    if (
      previous &&
      !startsNew &&
      !HEADING.test(previous) &&
      previous.length >= 28 &&
      !/[。；：！？]$/u.test(previous)
    )
      joined[joined.length - 1] = previous + line;
    else joined.push(line);
  }
  return joined.join("\n");
}

const HEADING = /^(第[一二三四五六七八九十]+[章节]|[一二三四五六七八九十]{1,3}、)\s*\S/u;
const CHAPTER = /^第[一二三四五六七八九十]+章\s*\S/u;

const SECTION_LIMIT = 6500;
const SUBHEAD =
  /^(第[一二三四五六七八九十]+节|[（(][一二三四五六七八九十]+[)）]|[一二三四五六七八九十]{1,3}、|\d{1,2}(\.\d{1,2}){0,2}[.、\s])\s*\S/u;

/** 过长的一章在小标题处再切，保证一次改写装得下。拼接各部分即得原文。 */
function subdivide(title: string, lines: readonly string[]): { title: string; text: string }[] {
  const total = lines.reduce((n, line) => n + line.length + 1, 0);
  if (total <= SECTION_LIMIT * 1.3) return [{ title, text: lines.join("\n") }];
  const target = total / Math.ceil(total / SECTION_LIMIT);
  const parts: string[][] = [[]];
  let size = 0;
  for (const line of lines) {
    const canCut = SUBHEAD.test(line) && line.length <= 60;
    if (size >= target * 0.75 && (canCut || size >= target * 1.4)) {
      parts.push([]);
      size = 0;
    }
    parts.at(-1)!.push(line);
    size += line.length + 1;
  }
  return parts.map((part, k) => ({
    title: `${title}（${k + 1}/${parts.length}）`,
    text: part.join("\n"),
  }));
}

/** 按章切分；没有「第X章」时按「一、」切分；仍切不开时按长度切。 */
export function splitSections(text: string): BidSection[] {
  const lines = text.split("\n");
  const number = (parts: readonly { title: string; text: string }[]): BidSection[] =>
    parts.filter((p) => p.text.trim()).map((p, k) => ({ id: `s${k + 1}`, ...p }));
  for (const pattern of [CHAPTER, /^[一二三四五六七八九十]{1,3}、\s*\S/u]) {
    const starts = lines.flatMap((line, index) =>
      pattern.test(line) && line.length <= 60 ? [index] : [],
    );
    if (starts.length < 3) continue;
    return number([
      ...subdivide("前言", lines.slice(0, starts[0])),
      ...starts.flatMap((start, k) =>
        subdivide(lines[start]!.trim(), lines.slice(start, starts[k + 1])),
      ),
    ]);
  }
  return number(subdivide("正文", lines));
}

/** 在招标文件里定位技术标评分标准：以「优秀得…」档位说明为锚点取上下文。 */
export function locateRubric(tender: string): string | null {
  const flat = tender
    .replace(/\f/gu, "\n")
    .replace(/[ \t\u3000]+/gu, " ")
    .replace(/\n\s*\n+/gu, "\n");
  const anchors = [...flat.matchAll(/(优\s*秀|良\s*好)\s*得/gu)].map((m) => m.index);
  if (anchors.length === 0) return null;
  const score = (at: number) => {
    const window = flat.slice(Math.max(0, at - 900), at + 900);
    return [
      "施工组织设",
      "针对性",
      "可行性",
      "语言精",
      "工程概况",
      "技术组织措施",
      "篇幅",
      "页边距",
      "类人",
    ].filter((word) => window.includes(word)).length;
  };
  const best = anchors.reduce((a, b) => (score(b) > score(a) ? b : a));
  return flat.slice(Math.max(0, best - 900), best + 1100).trim();
}
