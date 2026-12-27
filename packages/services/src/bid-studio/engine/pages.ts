/**
 * 篇幅估算：正文按四号宋体、固定行距 22 磅、上边距 2.5 厘米其余 2.0 厘米；表格按五号。
 * 改写时用它守住页数上限，不靠缩小正文字号换篇幅。表格列宽与导出的 Word 用同一套算法。
 */
const LINES_PER_PAGE = 32;
const CHARS_PER_LINE = 34;
/** 五号字一行 46 字；每列左右留白约占 1 字。 */
const TABLE_CHARS_PER_LINE = 46;
/** 表格五号字单倍行距约 14 磅，正文 22 磅。 */
const TABLE_LINE = 14 / 22;
/** 总平面图、进度图等图件不在文字里，由投标人放回，为它们留出的页数。 */
export const DRAWING_PAGES = 3;

const isTableLine = (line: string): boolean => /^\|.*\|$/u.test(line.trim());

export type TextBlock =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "table"; readonly rows: readonly (readonly string[])[] };

/** 把正文拆成段落与表格；连续的 | 列 | 行合成一张表，各行补齐到同样的列数。 */
export function textBlocks(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let rows: string[][] = [];
  const flush = () => {
    if (rows.length) {
      const columns = Math.max(...rows.map((row) => row.length));
      blocks.push({
        kind: "table",
        rows: rows.map((row) => Array.from({ length: columns }, (_, k) => row[k] ?? "")),
      });
    }
    rows = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (!isTableLine(line)) {
      flush();
      blocks.push({ kind: "text", text: line });
    } else if (!/^\|[\s:|-]+\|$/u.test(line)) {
      rows.push(
        line
          .slice(1, -1)
          .split("|")
          .map((cell) => cell.trim()),
      );
    }
  }
  flush();
  return blocks;
}

/** 各列占版心的比例：按内容多少分配，取平方根使长文字列不至于挤没短列。 */
export function columnShares(rows: readonly (readonly string[])[]): number[] {
  const weights = rows[0]!.map((head, k) => {
    const average = rows.reduce((sum, row) => sum + row[k]!.length, 0) / rows.length;
    return Math.sqrt(Math.max(average, head.length, 2));
  });
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((weight) => weight / total);
}

/** 按四号字版面估算的正文行数；比较两个版本占用的版面时用它，比整页数精细。 */
export function estimateLines(text: string): number {
  let lines = 0;
  for (const block of textBlocks(text)) {
    if (block.kind === "text") {
      lines += Math.ceil((block.text.length + 2) / CHARS_PER_LINE);
      continue;
    }
    const widths = columnShares(block.rows).map((share) =>
      Math.max(1, share * TABLE_CHARS_PER_LINE - 1),
    );
    for (const row of block.rows)
      lines +=
        Math.max(...row.map((cell, k) => Math.ceil(cell.length / widths[k]!), 1)) * TABLE_LINE;
    // 表格后的空段。
    lines += 1;
  }
  return lines;
}

export function estimatePages(text: string): number {
  return Math.ceil(estimateLines(text) / LINES_PER_PAGE);
}
