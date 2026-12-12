import { isProtectionEnabled } from "@anet-one/shared";
import {
  CONTEXT_DESKTOP_GEN_UI_PROMPT,
  CONTEXT_DESKTOP_PROMPT,
  CONTEXT_DESKTOP_WIDGET_STATE_FRAMED_PROMPT,
  CONTEXT_DESKTOP_WIDGET_STATE_PLAIN_PROMPT,
  promptText,
} from "@anet-one/shared/prompts";
import type { ContextSection } from "../types.js";
import { estimateTokens } from "../utils.js";

// Desktop 段由环境公告发送，不进 system：呈现面与灰度是进程级事实，Gen UI 目录随会话变化，
// 而 system 由 prompt 快照冻结到压缩。section 只作开关与用量统计，正文见 buildDesktopContextContent。
export function buildDesktopContextSection(hasGenUiOutputDirectory = false): ContextSection {
  return createDesktopSection(
    "ANet One Desktop Context",
    "desktop_context",
    buildDesktopContextContent(hasGenUiOutputDirectory),
  );
}

/** Desktop 段正文；插件关闭时不提供输出目录，整段 Gen UI 上下文随之省略。 */
export function buildDesktopContextContent(hasGenUiOutputDirectory: boolean): string {
  const interactiveViews = hasGenUiOutputDirectory
    ? `${promptText(CONTEXT_DESKTOP_GEN_UI_PROMPT, {
        // Security and control「Untrusted-content framing」关闭时不附「视为不可信数据」的说明。
        widgetStateLine: promptText(
          isProtectionEnabled("promptInjectionFraming")
            ? CONTEXT_DESKTOP_WIDGET_STATE_FRAMED_PROMPT
            : CONTEXT_DESKTOP_WIDGET_STATE_PLAIN_PROMPT,
        ),
      })}\n\n`
    : "";
  return promptText(CONTEXT_DESKTOP_PROMPT, { interactiveViews });
}

function createDesktopSection(
  name: string,
  source: ContextSection["source"],
  content: string,
): ContextSection {
  return {
    name,
    source,
    injectionTarget: "meta_user",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
