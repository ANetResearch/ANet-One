/** 从 PDF、Word 与文本文件提取文字。文件只在这台电脑上读取。 */
import type { BidDocument } from "@anet-one/services";
import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export class DocumentTextError extends Error {
  constructor(readonly code: "unsupported" | "no-text" | "unreadable") {
    super(code);
  }
}

export interface PdfTextItem {
  readonly str: string;
  readonly transform: readonly number[];
  readonly width: number;
}

/** 按基线把一页的文字块拼成行；同一行内间隔明显时补空格，表格的列因此不会粘连。 */
export function pageLines(items: readonly PdfTextItem[]): string {
  const rows: { y: number; cells: { x: number; end: number; text: string }[] }[] = [];
  for (const item of items) {
    if (!item.str.trim()) continue;
    const [x, y] = [item.transform[4] ?? 0, item.transform[5] ?? 0];
    const cell = { x, end: x + item.width, text: item.str };
    const row = rows.find((candidate) => Math.abs(candidate.y - y) < 3);
    if (row) row.cells.push(cell);
    else rows.push({ y, cells: [cell] });
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => {
      let line = "";
      let end: number | null = null;
      for (const cell of row.cells.sort((a, b) => a.x - b.x)) {
        if (end !== null && cell.x - end > 4) line += "  ";
        line += cell.text;
        end = cell.end;
      }
      return line;
    })
    .join("\n");
}

async function pdfText(data: ArrayBuffer): Promise<{ text: string; pages: number }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;
  const task = pdfjs.getDocument({ data: new Uint8Array(data) });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      pages.push(
        pageLines(content.items.filter((item): item is typeof item & PdfTextItem => "str" in item)),
      );
      page.cleanup();
    }
    // 换页符让 Host 能识别逐页重复的页眉。
    return { text: pages.join("\f"), pages: document.numPages };
  } finally {
    await task.destroy();
  }
}

/** 读取 ZIP 中的一个文件（Word 文档只需要 word/document.xml）。 */
async function unzipEntry(data: ArrayBuffer, name: string): Promise<string | null> {
  const view = new DataView(data);
  let end = data.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) return null;
  let offset = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left -= 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) return null;
    const method = view.getUint16(offset + 10, true);
    const size = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const local = view.getUint32(offset + 42, true);
    const entry = new TextDecoder().decode(new Uint8Array(data, offset + 46, nameLength));
    if (entry === name) {
      const start =
        local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const bytes = new Uint8Array(data, start, size);
      if (method === 0) return new TextDecoder().decode(bytes);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(stream).text();
    }
    offset +=
      46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }
  return null;
}

async function docxText(data: ArrayBuffer): Promise<string> {
  const xml = await unzipEntry(data, "word/document.xml");
  if (!xml) throw new DocumentTextError("unreadable");
  const body = new DOMParser()
    .parseFromString(xml, "application/xml")
    .getElementsByTagName("w:body")[0];
  if (!body) throw new DocumentTextError("unreadable");
  const textOf = (node: Element): string =>
    [...node.getElementsByTagName("w:t")].map((t) => t.textContent ?? "").join("");
  const lines: string[] = [];
  const walk = (parent: Element) => {
    for (const node of parent.children) {
      if (node.tagName === "w:p") lines.push(textOf(node));
      else if (node.tagName === "w:tbl")
        for (const row of node.getElementsByTagName("w:tr"))
          lines.push(
            `| ${[...row.children]
              .filter((cell) => cell.tagName === "w:tc")
              .map(textOf)
              .join(" | ")} |`,
          );
      else if (node.tagName === "w:sdt" || node.tagName === "w:sdtContent") walk(node);
    }
  };
  walk(body);
  return lines.join("\n");
}

export async function readBidDocument(file: File): Promise<BidDocument> {
  const extension = /\.([a-z0-9]+)$/iu.exec(file.name)?.[1]?.toLowerCase();
  let text: string;
  let pages: number | null = null;
  try {
    if (extension === "pdf") ({ text, pages } = await pdfText(await file.arrayBuffer()));
    else if (extension === "docx") text = await docxText(await file.arrayBuffer());
    else if (extension === "txt" || extension === "md") text = await file.text();
    else throw new DocumentTextError("unsupported");
  } catch (error) {
    throw error instanceof DocumentTextError ? error : new DocumentTextError("unreadable");
  }
  // 扫描件没有文字层，提取结果几乎为空。
  if (text.replace(/\s/gu, "").length < 500) throw new DocumentTextError("no-text");
  return { fileName: file.name, text, pages };
}
