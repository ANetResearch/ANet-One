// ============================================================
// dwf ask 的质量尾注
// ============================================================
//
// 独立成文件：workflow-driver.ts 早已超过 max-lines，而这段是纯文案 + 一个 schema 探测，
// 与 driver 的状态机无关。
//
// 尾注曾按 persona 的工具档位分支——零工具的子代理读到「every finding
// cites what you read or ran」后去找它没有的工具，发出 `escalate("placeholder")`。
// 工具档位整个退场，每个子代理
// 都有完整工作工具集，尾注回到一份文本。

import {
  PLATFORM_WORKFLOW_ASK_QUALITY_CONFIDENCE_PROMPT,
  PLATFORM_WORKFLOW_ASK_QUALITY_EVIDENCE_PROMPT,
  PLATFORM_WORKFLOW_ASK_QUALITY_PROMPT,
  promptText,
} from "@anet-one/shared/prompts";

/**
 * 每个 ask 的质量尾注：结果的内容标准——证据、
 * 「跑过」与「相信」的区分、做不到的部分照实说、堵住时 escalate。typed / untyped 都加；typed
 * 时 schema 尾注紧随其后。schema 顶层 properties 含 `evidence` / `confidence` 时按名点出这两个
 * 字段，没有就不提。
 * 格式（本注释即契约）：两个空行 + 分隔线 + 标题行 + 要点列表。
 */
export function qualityEpilogue(schema: unknown): string {
  const fields = topLevelSchemaProperties(schema);
  // 措辞读自提示词注册表（workflow.ask.quality-standard）；为什么这样写见那里的注释。
  // 分隔线骨架留在代码里：格式是契约，GUI 的尾注折叠按边界索引而不是文本。
  const schemaFieldNotes = [
    ...(fields.has("evidence") ? [promptText(PLATFORM_WORKFLOW_ASK_QUALITY_EVIDENCE_PROMPT)] : []),
    ...(fields.has("confidence")
      ? [promptText(PLATFORM_WORKFLOW_ASK_QUALITY_CONFIDENCE_PROMPT)]
      : []),
  ]
    .map((line) => `\n${line}`)
    .join("");
  return [
    "",
    "",
    "---",
    promptText(PLATFORM_WORKFLOW_ASK_QUALITY_PROMPT, { schemaFieldNotes }),
  ].join("\n");
}

/** schema 顶层 `properties` 的键集合；非对象 schema 或缺席时为空集。 */
function topLevelSchemaProperties(schema: unknown): Set<string> {
  if (typeof schema !== "object" || schema === null) return new Set();
  const properties = (schema as { properties?: unknown }).properties;
  if (typeof properties !== "object" || properties === null) return new Set();
  return new Set(Object.keys(properties as Record<string, unknown>));
}
