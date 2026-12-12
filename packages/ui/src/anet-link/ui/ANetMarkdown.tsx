import { useCallback } from "react";
import { cn } from "@/components/lib/utils.js";
import { MessageResponse } from "@/components/ai-elements/message.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { DEFAULT_CODE_PREVIEW_SETTINGS } from "@/lib/codePreviewSettings.js";
import { useANetOneStoreWithDefault } from "@/store/StoreProvider.js";
import { isRemoteLinkOpenable } from "@/anet-link/domain/markdown.js";

/**
 * Text that comes from an agent or from another computer, rendered as Markdown with the chat's
 * Streamdown renderer in static mode (specs/anet-inbox-link.md, "Markdown"): requests, results,
 * messages, prompts and transcript entries. The content is untrusted: raw HTML is shown as text,
 * links open only for http(s) and only in the system browser, images are never loaded (their alt
 * text links to the address instead), formulas and Mermaid diagrams stay text, and invisible or
 * direction-changing characters are shown as codes (invisibleSegments in components/ai-elements/message.tsx). Code blocks are
 * highlighted as in the chat.
 *
 * The box clips its content and contains its painting (overflow hidden, paint containment, its own
 * stacking context): whatever the text contains, it cannot draw outside its box, over the risk label,
 * the command, the source or the answer options next to it.
 */
export function ANetMarkdown({
  text,
  className,
  compact = false,
  testId,
}: {
  text: string;
  className?: string;
  /** Smaller text, for secondary lines (subagent work, outcomes). */
  compact?: boolean;
  testId?: string;
}) {
  const theme = useANetOneStoreWithDefault((state) => state.theme, "system");
  const codePreviewSettings = useANetOneStoreWithDefault(
    (state) => state.codePreviewSettings,
    DEFAULT_CODE_PREVIEW_SETTINGS,
  );
  const platform = useOptionalPlatform();
  const openExternal = useCallback(
    (url: string) => {
      if (!isRemoteLinkOpenable(url)) return;
      if (platform) {
        platform.openExternal(url);
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    },
    [platform],
  );
  return (
    <div
      className={cn(
        "relative isolate min-w-0 overflow-hidden break-words [contain:paint]",
        className,
      )}
      data-testid={testId}
      data-markdown=""
    >
      <MessageResponse
        untrusted
        className={cn(
          "h-auto w-full leading-relaxed tracking-normal",
          compact ? "text-ui-sm" : "text-ui-base",
        )}
        theme={theme}
        codePreviewSettings={codePreviewSettings}
        onOpenExternalUrl={openExternal}
      >
        {text}
      </MessageResponse>
    </div>
  );
}
