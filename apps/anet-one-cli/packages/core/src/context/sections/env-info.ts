// ============================================================
// Environment Info Section Builder
// ============================================================

import type { ContextSection, EnvInfo } from "../types.js";
import { WINDOWS_CMD_SHELL_DISPLAY_NAME, type Model } from "@anet-one/contracts";
import {
  CONTEXT_DESKTOP_LEFT_PROMPT,
  CONTEXT_ENVIRONMENT_CMD_SHELL_PROMPT,
  CONTEXT_ENVIRONMENT_PROMPT,
  CONTEXT_GIT_BRANCH_PROMPT,
  CONTEXT_GIT_MAIN_BRANCH_PROMPT,
  CONTEXT_GIT_STATUS_PROMPT,
  CONTEXT_GIT_USER_PROMPT,
  CONTEXT_MODEL_PROMPT,
  promptText,
} from "@anet-one/shared/prompts";
import { estimateTokens } from "../utils.js";
import { buildDesktopContextContent } from "./desktop.js";

// 完整环境块、cmd.exe 规则（含其修复原因）、git 快照与模型身份的文字见 registry 的 context.* 条目；
// 下面的标签只用于逐行的环境更新与完整块里可选的行。
const ENVIRONMENT_UPDATE_HEADING = "# Environment update";
const WORKING_DIRECTORY_LABEL = "Primary working directory";
const ADDITIONAL_DIRECTORIES_LABEL = "Additional working directories";
const ADDITIONAL_DIRECTORIES_ADDED_LABEL = "Additional working directories added";
const ADDITIONAL_DIRECTORIES_REMOVED_LABEL = "Additional working directories removed";
const VISUALIZATION_DIRECTORY_LABEL = "Visualization directory for this session";
const IS_GIT_REPOSITORY_LABEL = "Is a git repository";
const SHELL_LABEL = "Shell";
// const NODE_VERSION_LABEL = "Node version";
// const OPERATING_SYSTEM_LABEL = "Operating system";
const CLEAN_GIT_STATUS = "(clean)";
const DIRTY_GIT_STATUS = "(dirty)";
const UNKNOWN_GIT_STATUS = "(unknown)";

export type EnvironmentSnapshot = Pick<EnvInfo, "cwd" | "platform" | "shell" | "osVersion"> & {
  isGitRepository: boolean;
  /** 本次运行的附加目录（运行配置，不来自 Context Source）。 */
  additionalWorkingDirectories: readonly string[];
  /** 会话的 Gen UI 输出目录；只在 Desktop 段声明支持 Gen UI 时有。旧元数据没有这个字段。 */
  visualizationDirectory?: string;
  /** 本次运行在 ANet One Desktop 呈现面时为 true，环境块带 Desktop 段。旧元数据没有这个字段，算不在。 */
  desktopContext?: boolean;
};

export interface EnvironmentAnnouncement {
  snapshot: EnvironmentSnapshot;
  full: boolean;
}

// 专用 agent 正文与环境上下文分开组装，避免走 custom system 分支时漏掉环境或复制另一套文案。
export function buildEnvironmentSections(
  envInfo: EnvInfo,
  model?: Model,
  additionalDirectories: readonly string[] = [],
): ContextSection[] {
  const sections = [buildEnvInfoSection(envInfo, additionalDirectories)];
  const modelSection = buildModelSection(model);
  if (modelSection) sections.push(modelSection);
  return sections;
}

export function environmentSnapshot(
  info: EnvInfo,
  additionalDirectories: readonly string[] = [],
): EnvironmentSnapshot {
  return {
    cwd: info.cwd,
    platform: info.platform,
    shell: info.shell,
    osVersion: info.osVersion,
    isGitRepository: isEnvInfoGitRepository(info),
    additionalWorkingDirectories: [...additionalDirectories],
  };
}

export function parseEnvironmentAnnouncement(value: unknown): EnvironmentAnnouncement | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { full, snapshot } = value as Record<string, unknown>;
  if (typeof full !== "boolean" || typeof snapshot !== "object" || snapshot === null)
    return undefined;
  const {
    cwd,
    platform,
    shell,
    osVersion,
    isGitRepository,
    additionalWorkingDirectories,
    visualizationDirectory,
    desktopContext,
  } = snapshot as Record<string, unknown>;
  if (
    typeof cwd !== "string" ||
    typeof platform !== "string" ||
    typeof shell !== "string" ||
    typeof osVersion !== "string" ||
    typeof isGitRepository !== "boolean"
  )
    return undefined;
  if (
    !Array.isArray(additionalWorkingDirectories) ||
    !additionalWorkingDirectories.every((path) => typeof path === "string")
  )
    return undefined;
  if (visualizationDirectory !== undefined && typeof visualizationDirectory !== "string")
    return undefined;
  if (desktopContext !== undefined && typeof desktopContext !== "boolean") return undefined;
  return {
    full,
    snapshot: {
      cwd,
      platform,
      shell,
      osVersion,
      isGitRepository,
      additionalWorkingDirectories: [...additionalWorkingDirectories],
      ...(visualizationDirectory === undefined ? {} : { visualizationDirectory }),
      ...(desktopContext === undefined ? {} : { desktopContext }),
    },
  };
}

export function buildEnvironmentAnnouncement(
  next: EnvironmentSnapshot,
  previous: EnvironmentSnapshot | undefined,
  hasFullBlock: boolean,
): { content: string; environment: EnvironmentAnnouncement } | null {
  // shell 跟随最新设置，新 runtime（冷恢复）可能读到另一个 shell；与目录一样只追加变化行，不整块重发。
  const full =
    !previous ||
    !hasFullBlock ||
    previous.platform !== next.platform ||
    previous.osVersion !== next.osVersion;
  if (full) {
    // 修复原因：重发完整块（系统版本变化、compact 后没有完整块）时原来不看上一次的 shell，从 cmd.exe
    // 换走的会话只看到新 Shell，历史里的 CMD 规则像仍然有效。离开 cmd.exe 时 Shell 行带上 was。
    const leftCmd =
      previous?.shell === WINDOWS_CMD_SHELL_DISPLAY_NAME &&
      next.shell !== WINDOWS_CMD_SHELL_DISPLAY_NAME;
    return {
      content: buildEnvInfoContent(next, leftCmd ? previous.shell : undefined),
      environment: { full, snapshot: next },
    };
  }
  const lines = [ENVIRONMENT_UPDATE_HEADING];
  if (previous.cwd !== next.cwd) {
    lines.push(` - ${WORKING_DIRECTORY_LABEL}: ${next.cwd} (was ${previous.cwd})`);
  }
  if (previous.isGitRepository !== next.isGitRepository) {
    lines.push(
      ` - ${IS_GIT_REPOSITORY_LABEL}: ${next.isGitRepository} (was ${previous.isGitRepository})`,
    );
  }
  const before = new Set(previous.additionalWorkingDirectories);
  const after = new Set(next.additionalWorkingDirectories);
  const added = next.additionalWorkingDirectories.filter((path) => !before.has(path));
  const removed = previous.additionalWorkingDirectories.filter((path) => !after.has(path));
  if (added.length > 0) {
    lines.push(` - ${ADDITIONAL_DIRECTORIES_ADDED_LABEL}:`, ...pathLines(added));
  }
  if (removed.length > 0) {
    lines.push(` - ${ADDITIONAL_DIRECTORIES_REMOVED_LABEL}:`, ...pathLines(removed));
  }
  if (previous.visualizationDirectory !== next.visualizationDirectory) {
    const was = previous.visualizationDirectory ? ` (was ${previous.visualizationDirectory})` : "";
    lines.push(
      ` - ${VISUALIZATION_DIRECTORY_LABEL}: ${next.visualizationDirectory ?? "none"}${was}`,
    );
  }
  if (previous.shell !== next.shell) {
    // 旧 Windows 会话的 Shell 可能为空，没有可写的旧值。
    lines.push(shellLine(next.shell, previous.shell));
  }
  const parts = lines.length === 1 ? [] : [lines.join("\n")];
  // Desktop 段按写法比较：换了写法追加整段新写法，离开 Desktop 追加一句不再适用。
  const previousDesktop = desktopContextText(previous);
  const nextDesktop = desktopContextText(next);
  if (previousDesktop !== nextDesktop) {
    parts.push(nextDesktop ?? promptText(CONTEXT_DESKTOP_LEFT_PROMPT));
  }
  return parts.length === 0
    ? null
    : { content: parts.join("\n\n"), environment: { full, snapshot: next } };
}

/** 环境块里的 Desktop 段：不在 Desktop 时没有；在 Desktop 时按是否有 Gen UI 目录取写法。 */
function desktopContextText(snapshot: EnvironmentSnapshot): string | undefined {
  return snapshot.desktopContext
    ? buildDesktopContextContent(Boolean(snapshot.visualizationDirectory))
    : undefined;
}

export function buildEnvInfoSection(
  envInfo: EnvInfo,
  additionalDirectories: readonly string[] = [],
): ContextSection {
  const content = buildEnvInfoContent(environmentSnapshot(envInfo, additionalDirectories));

  return {
    name: "Environment Info",
    source: "env_info",
    injectionTarget: "meta_user",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}

export function buildGitSystemContextSection(envInfo: EnvInfo): ContextSection | null {
  if (!isEnvInfoGitRepository(envInfo)) {
    return null;
  }

  const content = buildGitSystemContextContent(envInfo);

  return {
    name: "Session Context",
    source: "session_context",
    injectionTarget: "meta_user",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}

function buildEnvInfoContent(info: EnvironmentSnapshot, previousShell?: string): string {
  const directories = info.additionalWorkingDirectories;
  // 可选行（附加目录、可视化目录）接在 git 行之后，每行自带前导换行。
  const extraLines = [
    // 附加目录此前只进入能力发现，模型看不到目录范围；这里只投影本次运行已解析的路径。
    ...(directories.length > 0
      ? [` - ${ADDITIONAL_DIRECTORIES_LABEL}:`, ...pathLines(directories)]
      : []),
    ...(info.visualizationDirectory
      ? [` - ${VISUALIZATION_DIRECTORY_LABEL}: ${info.visualizationDirectory}`]
      : []),
  ]
    .map((line) => `\n${line}`)
    .join("");
  const block = promptText(CONTEXT_ENVIRONMENT_PROMPT, {
    cwd: info.cwd,
    isGitRepository: String(info.isGitRepository),
    extraLines,
    platform: info.platform,
    shell: shellValue(info.shell, previousShell),
    osVersion: info.osVersion,
  });
  const desktop = desktopContextText(info);
  return desktop ? `${block}\n\n${desktop}` : block;
}

/** Shell 行：括号里依次放 was 旧值与 CMD 规则，两者都没有时不带括号。 */
function shellLine(shell: string, previousShell?: string): string {
  return ` - ${SHELL_LABEL}: ${shellValue(shell, previousShell)}`;
}

function shellValue(shell: string, previousShell?: string): string {
  const notes = [
    ...(previousShell ? [`was ${previousShell}`] : []),
    ...(shell === WINDOWS_CMD_SHELL_DISPLAY_NAME
      ? [promptText(CONTEXT_ENVIRONMENT_CMD_SHELL_PROMPT)]
      : []),
  ];
  return `${shell}${notes.length > 0 ? ` (${notes.join("; ")})` : ""}`;
}

function pathLines(paths: readonly string[]): string[] {
  return paths.map((path) => `  - ${path}`);
}

function buildGitSystemContextContent(info: EnvInfo): string {
  const details: string[] = [];
  if (info.gitBranch) {
    details.push(promptText(CONTEXT_GIT_BRANCH_PROMPT, { branch: info.gitBranch }));
  }
  if (info.gitMainBranch) {
    details.push(promptText(CONTEXT_GIT_MAIN_BRANCH_PROMPT, { branch: info.gitMainBranch }));
  }
  if (info.gitUser) {
    details.push(promptText(CONTEXT_GIT_USER_PROMPT, { user: info.gitUser }));
  }

  return promptText(CONTEXT_GIT_STATUS_PROMPT, {
    details: details.map((line) => `\n\n${line}`).join(""),
    status: formatGitStatus(info),
    recentCommits: formatRecentCommits(info),
  });
}

export function isEnvInfoGitRepository(
  info: Pick<EnvInfo, "isGitRepository" | "gitStatus" | "gitBranch">,
): boolean {
  return (
    info.isGitRepository ??
    (info.gitStatus !== undefined ? info.gitStatus !== "not_repo" : Boolean(info.gitBranch))
  );
}

function formatGitStatus(info: EnvInfo): string {
  if (info.gitStatusLines && info.gitStatusLines.length > 0) {
    return info.gitStatusLines.join("\n");
  }
  if (info.gitStatus === "dirty") {
    return DIRTY_GIT_STATUS;
  }
  if (info.gitStatus === "clean") {
    return CLEAN_GIT_STATUS;
  }
  return UNKNOWN_GIT_STATUS;
}

function formatRecentCommits(info: EnvInfo): string {
  if (info.recentCommits && info.recentCommits.length > 0) {
    return info.recentCommits.join("\n");
  }
  return "";
}

export function buildModelSection(model: Model | undefined): ContextSection | null {
  if (!model) return null;
  // 模型身份只来自当前执行句柄，不从会话选择或环境快照推断。
  const content = promptText(CONTEXT_MODEL_PROMPT, {
    model: `${model.providerId}/${model.modelId}`,
  });
  return {
    name: "Model Identity",
    source: "model",
    injectionTarget: "meta_user",
    cacheHint: "dynamic",
    content,
    chars: content.length,
    tokens: estimateTokens(content),
    preview: content.slice(0, 100),
  };
}
