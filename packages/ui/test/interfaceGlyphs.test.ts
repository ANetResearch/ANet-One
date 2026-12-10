import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/*
 * 界面不用表情符号，也不把符号字符当图标或状态标记（DESIGN.md「ANet One brand」）：图标用 Lucide
 * 组件，状态用图标或文字。本测试扫描界面源码里的字符串字面量、模板字符串与 JSX 文本（注释、
 * 正则字面量与日志调用不扫），以及样式表里 `content:` 生成的文字；例外逐条写在下面的允许清单里，
 * 每条写明理由。用户或模型的内容、终端输出与测试夹具不在扫描范围内。
 */

const REPO_ROOT = path.resolve(__dirname, "../../..");

const SCAN_ROOTS = [
  "packages/ui/src",
  "packages/web/src",
  "packages/web-share/src",
  "packages/share-ui/src",
  "packages/desktop/src/main",
  "packages/desktop/src/renderer",
];

const SKIP_DIR = /(^|\/)(node_modules|dist|out|build|test|tests|__tests__|fixtures?|e2e)(\/|$)/;
const SKIP_FILE = /\.(test|spec|stories|d)\.[cm]?[jt]sx?$/;

// 表情符号（不含 © ® ™ 这类排版符号）、国旗、箭头、技术符号、带圈数字、制表符与几何图形、
// 杂项符号与装饰符号、项目符号、乘号与信息符号。
const GLYPH =
  /(?![©®™])[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}←-⇿⌀-⏿①-⓿─-➿⟰-⟿⤀-⥿⬀-⯿•‣⁃∙×ℹ️]/u;
const GLYPHS = new RegExp(GLYPH.source, "gu");

type AllowEntry = {
  /** 相对仓库根的路径（精确匹配）或路径正则。 */
  file: string | RegExp;
  /** 允许的字符。 */
  chars: string;
  /** 只在字面量本身也匹配时允许（用于把语言包里的例外限定在快捷键说明里）。 */
  when?: RegExp;
  reason: string;
};

const ALLOW: AllowEntry[] = [
  {
    file: "packages/ui/src/lib/keyboardShortcuts.ts",
    chars: "⌘⌃⌥⇧",
    reason: "平台自己的快捷键记法（macOS 修饰键符号）",
  },
  {
    file: "packages/ui/src/shortcuts/label.ts",
    chars: "⌘⌃⌥⇧",
    reason: "平台自己的快捷键记法（macOS 修饰键符号）",
  },
  {
    file: "packages/ui/src/ToolCallBlocks/renderers/cuaActionDetail.ts",
    chars: "⌘⌃⌥⇧",
    reason: "电脑操作工具卡复述按键组合，用平台的修饰键记法",
  },
  {
    file: "packages/ui/src/v4/composer/followupModeSettings.ts",
    chars: "⌘",
    reason: "快捷键说明（⌘ + Enter）",
  },
  {
    file: "packages/ui/src/components/ui/code-viewer.tsx",
    chars: "↵",
    reason: "快捷键说明（回车键）",
  },
  {
    file: "packages/ui/src/GitActionMenu.tsx",
    chars: "⏎",
    reason: "快捷键说明（回车键）",
  },
  {
    file: "packages/ui/src/AlertDialogHost.tsx",
    chars: "⏎",
    reason: "确认按钮上的回车键提示",
  },
  {
    file: "packages/ui/src/ConfirmDialog.tsx",
    chars: "⏎",
    reason: "确认按钮上的回车键提示",
  },
  {
    file: /^packages\/ui\/src\/i18n\/locales\/[a-z]{2}-[A-Z]{2}\.ts$/,
    chars: "↵↑↓",
    when: /Shift|Tab/,
    reason: "快捷键说明里的按键（Shift + 回车、方向键）",
  },
  {
    file: "packages/ui/src/ToolCallBlocks/renderers/CuaScreenshotSection.tsx",
    chars: "×",
    reason: "尺寸记法中的乘号（宽 × 高）",
  },
  {
    file: "packages/ui/src/ToolCallBlocks/renderers/cuaListDetails.tsx",
    chars: "×",
    reason: "尺寸记法中的乘号（宽 × 高）",
  },
  {
    file: "packages/ui/src/browser-use/BrowserViewportToolbar.tsx",
    chars: "×",
    reason: "宽、高两个输入框之间的乘号",
  },
  {
    file: "packages/ui/src/components/ai-elements/environment-variables.tsx",
    chars: "•",
    reason: "隐藏密值时的掩码",
  },
  {
    file: "packages/ui/src/data-sync/domain/providers.ts",
    chars: "•",
    reason: "隐藏密钥时的掩码",
  },
  {
    file: "packages/ui/src/project-sidebar/useArchiveManagement.ts",
    chars: "•",
    reason: "纯文本确认框正文里的列表项标记",
  },
  {
    file: "packages/ui/src/presentation/presentationPdfPrintExport.ts",
    chars: "◆▶▥✦★☻♪",
    reason: "导出 PDF 前检测字体覆盖的样本文字，不显示",
  },
  {
    file: "packages/desktop/src/main/browserView/electronBrowserWebmRecorder.ts",
    chars: "→",
    reason: "注入页面的脚本源码（其中的注释），不是界面文字",
  },
];

type Finding = { file: string; line: number; char: string; text: string };

function listFiles(dir: string, extension: RegExp, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(REPO_ROOT, full).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (!SKIP_DIR.test(`${rel}/`)) listFiles(full, extension, out);
    } else if (extension.test(entry.name) && !SKIP_FILE.test(entry.name)) {
      out.push(rel);
    }
  }
  return out;
}

function isLogCall(node: ts.Node): boolean {
  for (let current: ts.Node | undefined = node.parent; current; current = current.parent) {
    if (ts.isCallExpression(current)) {
      const callee = current.expression;
      if (
        ts.isPropertyAccessExpression(callee) &&
        /^(console|logger|log|.*Logger)$/i.test(callee.expression.getText())
      ) {
        return true;
      }
      return false;
    }
    if (ts.isBlock(current) || ts.isSourceFile(current)) return false;
  }
  return false;
}

function literalsOf(file: string, text: string): Array<{ line: number; value: string }> {
  const kind = file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const out: Array<{ line: number; value: string }> = [];
  const visit = (node: ts.Node) => {
    let value: string | undefined;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) value = node.text;
    else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      value = node.text;
    } else if (ts.isJsxText(node)) value = node.text;
    if (value !== undefined && GLYPH.test(value) && !isLogCall(node)) {
      out.push({ line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, value });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return out;
}

function cssContentValues(text: string): Array<{ line: number; value: string }> {
  const out: Array<{ line: number; value: string }> = [];
  text.split("\n").forEach((line, index) => {
    for (const match of line.matchAll(/content:\s*(["'])(.*?)\1/g)) {
      if (GLYPH.test(match[2])) out.push({ line: index + 1, value: match[2] });
    }
  });
  return out;
}

function allowed(file: string, char: string, value: string): boolean {
  return ALLOW.some(
    (entry) =>
      (typeof entry.file === "string" ? entry.file === file : entry.file.test(file)) &&
      entry.chars.includes(char) &&
      (!entry.when || entry.when.test(value)),
  );
}

function scan(): Finding[] {
  const findings: Finding[] = [];
  for (const root of SCAN_ROOTS) {
    const base = path.join(REPO_ROOT, root);
    for (const file of listFiles(base, /\.(tsx?|mts|cts)$/)) {
      const text = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
      for (const { line, value } of literalsOf(file, text)) {
        for (const char of new Set(value.match(GLYPHS) ?? [])) {
          if (!allowed(file, char, value)) {
            findings.push({ file, line, char, text: value.trim().slice(0, 80) });
          }
        }
      }
    }
    for (const file of listFiles(base, /\.css$/)) {
      const text = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
      for (const { line, value } of cssContentValues(text)) {
        for (const char of new Set(value.match(GLYPHS) ?? [])) {
          if (!allowed(file, char, value)) findings.push({ file, line, char, text: value });
        }
      }
    }
  }
  return findings;
}

describe("Interface glyphs", () => {
  it("uses Lucide icons or words instead of emoji and symbol glyphs", () => {
    const findings = scan().map(
      ({ file, line, char, text }) =>
        `${file}:${line} U+${char.codePointAt(0)!.toString(16).toUpperCase()} ${char} ${JSON.stringify(text)}`,
    );
    expect(findings).toEqual([]);
  });

  it("keeps every allowlist entry in use", () => {
    const unused = ALLOW.filter((entry) => {
      const files =
        typeof entry.file === "string"
          ? [entry.file]
          : SCAN_ROOTS.flatMap((root) =>
              listFiles(path.join(REPO_ROOT, root), /\.(tsx?|mts|cts)$/),
            ).filter((file) => (entry.file as RegExp).test(file));
      return !files.some((file) => {
        const full = path.join(REPO_ROOT, file);
        if (!fs.existsSync(full)) return false;
        return literalsOf(file, fs.readFileSync(full, "utf8")).some(
          ({ value }) =>
            [...entry.chars].some((char) => value.includes(char)) &&
            (!entry.when || entry.when.test(value)),
        );
      });
    });
    expect(unused.map((entry) => `${String(entry.file)} ${entry.chars}`)).toEqual([]);
  });

  it("detects glyphs in literals and ignores comments", () => {
    const sample = [
      "// 注释里的 ✓ 不算",
      'const a = "✓ done";',
      "const b = <span>▶</span>;",
      "const c = `${x} → ${y}`;",
      'const d = "🇺🇸";',
      "const e = /×/u;",
    ].join("\n");
    const values = literalsOf("sample.tsx", sample).map(({ value }) => value.trim());
    expect(values).toEqual(["✓ done", "▶", "→", "🇺🇸"]);
  });
});
