import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHAT_LOADING_NODES, ChatLoadingIndicator } from "@/components/ai-elements/chat-loading.js";

/*
 * 4.3.0 的“工作中”指示由点阵球体变形为上游产品的字母标志。指示现为中性 3×3 节点网格；
 * 下面的扫描防止上游标志的路径数据或块状字重新进入界面源文件与资源。
 */
const ROOT = resolve(import.meta.dirname, "../../..");

describe("Working indicator", () => {
  it("draws a neutral 3×3 node grid that lights up along the diagonals", () => {
    expect(CHAT_LOADING_NODES).toHaveLength(9);
    expect(new Set(CHAT_LOADING_NODES.map((node) => node.diagonal))).toEqual(
      new Set([0, 1, 2, 3, 4]),
    );
    const markup = renderToStaticMarkup(createElement(ChatLoadingIndicator));
    expect(markup.match(/<rect /g)).toHaveLength(9);
    expect(markup).not.toMatch(/<circle|<path/);
    expect(markup).toContain('data-chat-loading-indicator="node-grid"');
  });
});

// 上游标志的路径片段（字母与其斜笔）与命令行界面曾用的块状字首行。
const UPSTREAM_MARK_SIGNATURES = [
  "102.4 217.73",
  "102.401 217.732",
  "147.576 319.5",
  "███████╗ ██████╗ ██████╗ ██████╗ ███████╗",
];
const SCANNED_ROOTS = [
  "packages/ui/src",
  "packages/desktop/src",
  "packages/desktop/resources",
  "packages/web/index.html",
  "packages/web/src",
  "packages/web/public",
  "packages/web-share/src",
  "packages/share-ui/src",
  "packages/android/app/src/main/res",
  "apps/anet-one-cli/packages/tui/src",
  "public",
];
const TEXT_EXTENSIONS = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".mjs",
  ".svg",
  ".ts",
  ".tsx",
  ".xml",
]);

function* walk(path: string): Generator<string> {
  let stats;
  try {
    stats = statSync(path);
  } catch {
    return;
  }
  if (stats.isFile()) {
    if (TEXT_EXTENSIONS.has(extname(path))) yield path;
    return;
  }
  for (const entry of readdirSync(path)) {
    if (entry === "node_modules" || entry === "dist") continue;
    yield* walk(join(path, entry));
  }
}

describe("Upstream mark", () => {
  it("does not appear in interface sources or assets", () => {
    const hits: string[] = [];
    for (const root of SCANNED_ROOTS) {
      for (const file of walk(join(ROOT, root))) {
        const text = readFileSync(file, "utf8");
        for (const signature of UPSTREAM_MARK_SIGNATURES) {
          if (text.includes(signature)) hits.push(`${relative(ROOT, file)}: ${signature}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
