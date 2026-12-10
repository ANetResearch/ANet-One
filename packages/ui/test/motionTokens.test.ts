import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MOTION_DISTANCE_BASE_PX,
  MOTION_DURATION_FAST_MS,
  MOTION_DURATION_QUICK_MS,
  MOTION_EASE_SMOOTH_OUT,
} from "@/lib/motionTokens.js";

/*
 * 动效令牌（anet-motion.css 与 lib/motionTokens.ts）：两处数值一致，时长只有 150 与 250 毫秒；
 * 界面代码不再写临时的 Tailwind 时长与曲线（duration-100、ease-[...] 等），只用令牌工具类。
 */

const REPO_ROOT = path.resolve(__dirname, "../../..");
const MOTION_CSS = path.join(REPO_ROOT, "packages/ui/src/anet-motion.css");

// 临时取值的例外：倒计时进度条按秒线性推进，时长与曲线描述的是计时本身，不是视图过渡。
const AD_HOC_ALLOW = new Set(["packages/ui/src/BotsDialog/ProviderSettingsCard.tsx"]);

function rootTokens(): Map<string, string> {
  const css = fs.readFileSync(MOTION_CSS, "utf8");
  const block = /html:root\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
  const tokens = new Map<string, string>();
  for (const match of block.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens.set(match[1]!, match[2]!.trim());
  }
  return tokens;
}

function listSources(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!/^(node_modules|dist|test|tests|__tests__|fixtures?)$/.test(entry.name)) {
        listSources(full, out);
      }
    } else if (/\.(tsx?|mts)$/.test(entry.name) && !/\.(test|spec|d)\./.test(entry.name)) {
      out.push(path.relative(REPO_ROOT, full).split(path.sep).join("/"));
    }
  }
  return out;
}

describe("Motion tokens", () => {
  it("defines the transitions.dev tokens once with the brand values", () => {
    const tokens = rootTokens();
    expect(tokens.get("--duration-quick")).toBe(`${MOTION_DURATION_QUICK_MS}ms`);
    expect(tokens.get("--duration-fast")).toBe(`${MOTION_DURATION_FAST_MS}ms`);
    expect(tokens.get("--ease-smooth-out")).toBe(
      `cubic-bezier(${MOTION_EASE_SMOOTH_OUT.join(", ")})`,
    );
    expect(tokens.get("--distance-base")).toBe(`${MOTION_DISTANCE_BASE_PX}px`);
    expect([MOTION_DURATION_QUICK_MS, MOTION_DURATION_FAST_MS]).toEqual([150, 250]);
    expect(MOTION_EASE_SMOOTH_OUT).toEqual([0.22, 1, 0.36, 1]);
    expect(MOTION_DISTANCE_BASE_PX).toBe(8);
  });

  it("keeps every literal duration in the motion stylesheet at 150 or 250 ms", () => {
    const css = fs.readFileSync(MOTION_CSS, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const literals = [...css.matchAll(/\b(\d+(?:\.\d+)?)(ms|s)\b/g)].map(([, value, unit]) =>
      unit === "s" ? Number(value) * 1000 : Number(value),
    );
    expect(literals.every((ms) => ms === 150 || ms === 250)).toBe(true);
  });

  it("does not move the motion tokens back into the brand stylesheet", () => {
    const brand = fs.readFileSync(path.join(REPO_ROOT, "packages/ui/src/anet-brand.css"), "utf8");
    expect(brand).not.toMatch(/--(anet-motion|duration|ease-smooth-out|default-transition)/);
  });

  it("uses token utilities instead of ad hoc Tailwind durations and easings", () => {
    const findings: string[] = [];
    for (const root of ["packages/ui/src", "packages/web/src"]) {
      for (const file of listSources(path.join(REPO_ROOT, root))) {
        if (AD_HOC_ALLOW.has(file)) continue;
        const text = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
        text.split("\n").forEach((line, index) => {
          const match =
            /(?<![\w-])(duration-(?:\d+|\[[^\]]+\])|ease-\[[^\]]+\]|ease-in-out|ease-linear)(?![\w-])/.exec(
              line,
            );
          if (match && !/^\s*(\/\/|\*|\/\*)/.test(line)) {
            findings.push(`${file}:${index + 1} ${match[1]}`);
          }
        });
      }
    }
    expect(findings).toEqual([]);
  });
});
