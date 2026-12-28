/** 招标文件画像：评分标准、评审因素、编制要求与可引用的项目事实。 */
import type { LlmClient, LlmEndpoint } from "./llmClient.js";
import { locateRubric } from "./text.js";

export interface TenderProfile {
  readonly projectName: string;
  readonly rubric: string;
  readonly items: readonly string[];
  readonly pageLimit: number | null;
  readonly blind: boolean;
  /** 直接摘自招标文件的项目事实，每条一句。 */
  readonly facts: readonly string[];
  /** 与技术标直接相关的硬性要求（工期、质量、文明施工、人员等）。 */
  readonly requirements: readonly string[];
}

const SYSTEM = `你是资深投标经理，负责从招标文件中提取编制技术标所需的信息。只摘录原文写明的内容，不推断、不补充。只输出 JSON。`;

const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .filter((v): v is string => typeof v === "string" && v.trim() !== "")
        .map((v) => v.trim())
    : [];

export async function profileTender(
  client: LlmClient,
  endpoint: LlmEndpoint,
  tender: string,
  signal?: AbortSignal,
): Promise<TenderProfile> {
  const rubric = locateRubric(tender);
  const text = tender
    .replace(/[ \t\u3000]+/gu, " ")
    .replace(/\n\s*\n+/gu, "\n")
    .slice(0, 400_000);
  return client.json(
    endpoint,
    {
      system: SYSTEM,
      signal,
      maxTokens: 16_000,
      user: `【招标文件】\n${text}\n\n输出 JSON：
{"projectName":"招标项目名称",
"rubric":"技术文件（施工组织设计）评分标准的完整原文，含分档、评审因素、编制要求；找不到则为空字符串",
"items":["评分标准列出的每个评审因素"],
"pageLimit":施工组织设计页数上限（数字，没有写 null）,
"blind":技术标是否采用暗标或禁止出现投标人信息（true/false）,
"facts":["建设地点、规模、工程内容、分项工程量、道路与管线尺寸、现场条件、周边环境、水文地质、特殊工艺等项目事实，每条一句并保留数字与单位，尽量多，30 至 80 条"],
"staff":["项目负责人、技术负责人、施工员、质量员、安全员、劳资专管员等每个岗位的人数、职称、专业、证书与兼任限制，逐岗位一条，要写出岗位名称；常在“资格审查条件”或“最低要求”表里，表格会被拆成多行，请拼完整"],
"requirements":["工期、质量标准、安全文明施工、扬尘、农民工工资、人员到岗、验收、保修等对施工组织有约束的要求，每条一句"]}`,
    },
    (value) => {
      const data = value as Record<string, unknown>;
      const items = strings(data.items);
      if (items.length === 0) throw new Error("No scoring items were found in the tender document");
      const quoted = typeof data.rubric === "string" ? data.rubric.trim() : "";
      return {
        projectName: typeof data.projectName === "string" ? data.projectName.trim() : "",
        // 正则定位的是原文，优先使用；定位不到时才用模型摘录。
        rubric: rubric ?? quoted,
        items,
        pageLimit: typeof data.pageLimit === "number" && data.pageLimit > 0 ? data.pageLimit : null,
        blind: data.blind === true,
        facts: strings(data.facts),
        // 单独成项：混在其他要求里时，人员资格常被漏掉。
        requirements: [...new Set([...strings(data.staff), ...strings(data.requirements)])],
      };
    },
  );
}

export const tenderFactsText = (profile: TenderProfile): string =>
  [
    `项目名称：${profile.projectName}`,
    ...profile.facts.map((fact) => `- ${fact}`),
    ...(profile.requirements.length
      ? ["硬性要求：", ...profile.requirements.map((r) => `- ${r}`)]
      : []),
  ].join("\n");
