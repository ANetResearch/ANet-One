/** 评审报告与修改清单（Markdown）。 */
import type { BidPrediction, BidProjectView } from "./types.js";

const prediction = (p: BidPrediction) =>
  [
    `评委指数 ${p.index.toFixed(1)}（单次整篇评分波动较大，只作参考）`,
    p.gap === null
      ? "没有可用的校准，不给出预测分差"
      : `预测距入围线 ${p.gap >= 0 ? "+" : ""}${p.gap.toFixed(1)} 分（误差 ±${(p.margin ?? 0).toFixed(1)}）`,
    `正文 ${p.characters} 字，估算 ${p.pages} 页`,
  ].join("；");

export function bidReportMarkdown(project: BidProjectView): string {
  const lines: string[] = [`# ${project.name} 技术标评审报告`, ""];
  const { review, optimization, profile } = project;
  if (review) lines.push(`- 原稿：${prediction(review.prediction)}`);
  if (optimization) {
    lines.push(`- 优化稿：${prediction(optimization.after)}`);
    lines.push(`- 评委逐节盲比：采纳 ${optimization.changes.length} 节`);
    if (optimization.holdout)
      lines.push(
        `- 旁证评委（未参与优化）盲比：${optimization.holdout.wins} 节更好，${optimization.holdout.losses} 节更差，${optimization.holdout.ties} 节相当`,
      );
  }
  lines.push(
    "",
    "> 预测由影子评委与少量历史样本推算，不等于正式评标结果。所有修改须由投标人核对后采用。",
    "",
  );
  if (profile)
    lines.push("## 评审因素", "", ...profile.items.map((item, i) => `${i + 1}. ${item}`), "");
  if (review) {
    lines.push("## 评委意见", "");
    for (const [judge, report] of Object.entries(review.reports)) {
      lines.push(`### ${judge}（指数 ${report.score.toFixed(1)}）`, "");
      for (const item of report.items)
        lines.push(
          `- **${item.name}**：得分点 ${item.points}，充实 ${item.depth.toFixed(0)}，覆盖 ${item.breadth.toFixed(0)}，针对 ${item.fit.toFixed(0)}`,
          ...item.missing.map((missing) => `  - 待补：${missing}`),
        );
      lines.push("", "硬伤：", "");
      for (const issue of report.issues)
        lines.push(
          `- **${issue.item}**：${issue.problem}`,
          `  - 原文：“${issue.quote}”`,
          `  - 建议：${issue.suggestion}`,
        );
      lines.push("");
    }
  }
  const findings = optimization?.findings ?? review?.findings ?? [];
  if (findings.length)
    lines.push(
      "## 合规与查重",
      "",
      ...findings.map((f) => `- ${f.detail}${f.quote ? `（“${f.quote}”）` : ""}`),
      "",
    );
  if (optimization) {
    const needs = [...new Set(optimization.changes.flatMap((change) => change.needs))];
    if (needs.length)
      lines.push("## 需要投标人补充的真实材料", "", ...needs.map((need) => `- ${need}`), "");
    const checks = optimization.changes.flatMap(({ title, check }) => [
      ...(check?.missing.length
        ? [`- ${title}：原稿有、优化稿没有的数据：${check.missing.join("、")}`]
        : []),
      ...(check?.periods.length
        ? [`- ${title}：与原稿不同的起止日期：${check.periods.join("、")}`]
        : []),
      ...(check?.note ? [`- ${title}：${check.note}`] : []),
      ...(check?.dropped ?? []).map((quote) => `- ${title}：原稿有、优化稿没有的内容：“${quote}”`),
      ...(check?.altered ?? []).map(
        (c) =>
          `- ${title}：原稿“${c.before}”，优化稿“${c.after}”${c.tender ? "（按招标文件）" : ""}`,
      ),
    ]);
    if (checks.length) lines.push("## 请核对的内容", "", ...checks, "");
    lines.push("## 修改清单", "");
    for (const change of optimization.changes)
      lines.push(
        `### ${change.title}（第 ${change.round} 轮）`,
        "",
        ...change.reasons.map((reason) => `- ${reason}`),
        "",
        "修改后：",
        "",
        change.after,
        "",
      );
    if (optimization.rejected.length)
      lines.push(
        "## 未采纳的改写",
        "",
        ...optimization.rejected.map((r) => `- 第 ${r.round} 轮 ${r.title}：${r.reason}`),
        "",
      );
  }
  return lines.join("\n");
}
