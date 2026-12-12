// ============================================================
// Instruction file blocks and change announcements
// ============================================================

import { createHash } from "node:crypto";

import {
  CONTEXT_INSTRUCTIONS_CHANGED_PROMPT,
  CONTEXT_INSTRUCTIONS_FILE_PROMPT,
  CONTEXT_INSTRUCTIONS_PREAMBLE_PROMPT,
  CONTEXT_INSTRUCTIONS_REASON_COMPACTION_PROMPT,
  CONTEXT_INSTRUCTIONS_REASON_SESSION_START_PROMPT,
  CONTEXT_INSTRUCTIONS_REMOVED_PROMPT,
  CONTEXT_INSTRUCTIONS_REREAD_PROMPT,
  promptText,
  type PromptDefinition,
} from "@anet-one/shared/prompts";
import type {
  InstructionAnnouncement,
  InstructionFile,
  InstructionRefreshReason,
} from "../types.js";

/** 默认写法的 preamble（不含用户覆盖）；公告正文由 renderInstructionAnnouncement 在构建时读取。 */
export const INSTRUCTIONS_PREAMBLE = CONTEXT_INSTRUCTIONS_PREAMBLE_PROMPT.defaultText;

// 文件类型标签同时是旧公告的解析键（LEGACY_HEADING），不进 registry。

export const INSTRUCTION_TYPE_PROJECT = "project instructions, checked into the codebase";
export const INSTRUCTION_TYPE_USER = "user's private global instructions for all projects";
export const INSTRUCTION_TYPE_AUTO_MEMORY = "user's auto-memory, persists across conversations";

const INSTRUCTION_TYPES = [
  INSTRUCTION_TYPE_PROJECT,
  INSTRUCTION_TYPE_USER,
  INSTRUCTION_TYPE_AUTO_MEMORY,
] as const;

const REFRESH_REASON_TEXT: Record<InstructionRefreshReason, PromptDefinition<never>> = {
  session_start: CONTEXT_INSTRUCTIONS_REASON_SESSION_START_PROMPT,
  compaction: CONTEXT_INSTRUCTIONS_REASON_COMPACTION_PROMPT,
};

export function renderInstructionFile(file: InstructionFile): string {
  return promptText(CONTEXT_INSTRUCTIONS_FILE_PROMPT, {
    path: file.path,
    type: file.type,
    body: file.body,
  });
}

/** 完整公告：preamble 加全部文件块。 */
export function renderInstructionAnnouncement(files: readonly InstructionFile[]): string {
  return `${promptText(CONTEXT_INSTRUCTIONS_PREAMBLE_PROMPT)}\n\n${files.map(renderInstructionFile).join("\n\n")}`;
}

/**
 * 增量公告：变化或新增的文件共用一句说明，再跟完整文件块；每个删除的文件一段。
 * 只有删除时首段只说明已重读。段落之间空一行。
 */
export function renderInstructionDelta(
  changed: readonly InstructionFile[],
  removed: readonly string[],
  reason: InstructionRefreshReason,
): string {
  const reasonText = promptText(REFRESH_REASON_TEXT[reason]);
  const head =
    changed.length > 0
      ? `${promptText(CONTEXT_INSTRUCTIONS_CHANGED_PROMPT, { reason: reasonText })}\n\n${changed.map(renderInstructionFile).join("\n\n")}`
      : promptText(CONTEXT_INSTRUCTIONS_REREAD_PROMPT, { reason: reasonText });
  return [
    head,
    ...removed.map((path) => promptText(CONTEXT_INSTRUCTIONS_REMOVED_PROMPT, { path })),
  ].join("\n\n");
}

/**
 * 构建指令文件：正文去掉首尾空白，hash 在这里算一次。
 * 优化原因：持有的文件只在读取时变化，原来每次请求前都对每个文件重新算 sha256。
 */
export function createInstructionFile(path: string, type: string, body: string): InstructionFile {
  const trimmed = body.trim();
  return { path, type, body: trimmed, hash: createHash("sha256").update(trimmed).digest("hex") };
}

export function instructionFileRecord(
  file: InstructionFile,
): InstructionAnnouncement["files"][number] {
  return { path: file.path, type: file.type, hash: file.hash };
}

export function parseInstructionAnnouncement(value: unknown): InstructionAnnouncement | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { files, removed, reason } = value as Record<string, unknown>;
  if (!Array.isArray(files)) return undefined;
  const parsedFiles: InstructionAnnouncement["files"] = [];
  for (const file of files) {
    if (typeof file !== "object" || file === null) return undefined;
    const { path, type, hash } = file as Record<string, unknown>;
    if (typeof path !== "string" || typeof type !== "string" || typeof hash !== "string")
      return undefined;
    parsedFiles.push({ path, type, hash });
  }
  if (
    removed !== undefined &&
    (!Array.isArray(removed) || !removed.every((path) => typeof path === "string"))
  )
    return undefined;
  if (reason !== undefined && reason !== "session_start" && reason !== "compaction")
    return undefined;
  return {
    files: parsedFiles,
    ...(removed && removed.length > 0 ? { removed: [...(removed as string[])] } : {}),
    ...(reason ? { reason } : {}),
  };
}

const LEGACY_HEADING = new RegExp(
  `^Contents of (.+) \\((${INSTRUCTION_TYPES.map(escapeRegExp).join("|")})\\):$`,
  "gm",
);

/**
 * 没有 metadata 的旧完整公告：按标题行拆出文件。正文到下一个标题行为止，与新记录同样 trim 后取哈希。
 */
export function parseLegacyInstructionFiles(content: string): InstructionAnnouncement["files"] {
  const headings = [...content.matchAll(LEGACY_HEADING)];
  return headings.map((heading, index) => {
    const start = heading.index + heading[0].length;
    const end = headings[index + 1]?.index ?? content.length;
    return instructionFileRecord(
      createInstructionFile(heading[1]!, heading[2]!, content.slice(start, end)),
    );
  });
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
