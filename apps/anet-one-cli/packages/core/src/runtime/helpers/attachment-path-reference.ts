import {
  promptText,
  REMINDER_ATTACHMENT_PATH_REASON_CLIPBOARD_PROMPT,
  REMINDER_ATTACHMENT_PATH_REASON_IMAGE_PROMPT,
  REMINDER_ATTACHMENT_PATH_REASON_PDF_PROMPT,
  REMINDER_ATTACHMENT_PATH_REASON_TEXT_PROMPT,
  REMINDER_ATTACHMENT_PATH_REASON_TOPIC_HISTORY_PROMPT,
  REMINDER_ATTACHMENT_PATH_REASON_UNKNOWN_PROMPT,
  REMINDER_ATTACHMENT_PATH_REASON_VIDEO_PROMPT,
  REMINDER_ATTACHMENT_PATH_REFERENCE_PROMPT,
} from "@anet-one/shared/prompts";
import { basename } from "../deps.js";
import type { FilePartSource, TurnAttachment } from "../deps.js";
import type { ResolvedTurnAttachment } from "../types.js";
import { safeAttachmentOriginalRef } from "./attachment-artifacts.js";
import { inferVideoMimeFromPath } from "./attachment-video.js";

type PathReferenceReason =
  | "binary_file"
  | "deferred_clipboard_text"
  | "deferred_topic_history"
  | "image_too_large"
  | "pdf_too_large"
  | "text_too_large"
  | "video_too_large";

export function resolvedInlineTextAttachment(
  attachment: TurnAttachment,
  index: number,
): ResolvedTurnAttachment {
  const content = attachment.content ?? "";
  const placeholder = attachment.path ?? `attachment-${index + 1}`;
  return {
    contentBlock: { type: "text", text: content },
    filename: attachment.path ? basename(attachment.path) : undefined,
    metadata: {
      originalUrl: safeAttachmentOriginalRef(attachment),
      preview: {
        text: content,
        truncated: false,
        originalBytes: Buffer.byteLength(content, "utf8"),
      },
      recoverability: "provider_ready",
      sizeBytes: Buffer.byteLength(content, "utf8"),
      storageKind: "inline",
    },
    mime: "text/plain",
    url: placeholder,
  };
}

export function resolvedPathReferenceAttachment(
  attachment: TurnAttachment,
  placeholder: string,
  options: {
    filename?: string;
    mime?: string;
    reason: PathReferenceReason;
    sizeBytes?: number;
    source?: FilePartSource;
  },
): ResolvedTurnAttachment {
  const mime =
    options.mime ?? (attachment.type === "image" ? "image/*" : "application/octet-stream");
  const content = promptText(REMINDER_ATTACHMENT_PATH_REFERENCE_PROMPT, {
    mime,
    path: placeholder,
    reason: formatPathReferenceReason(options.reason),
  });
  return {
    contentBlock: { type: "text", text: content },
    filename: options.filename,
    metadata: {
      originalUrl: safeAttachmentOriginalRef(attachment),
      recoverability: "metadata_only",
      sizeBytes: options.sizeBytes,
      storageKind: "local_ref",
      // 原说明只存在于 contentBlock 时，冷恢复会丢失降级原因和读取提示，改变模型历史前缀。
      pathReferenceText: content,
    },
    mime,
    source: options.source,
    url: attachment.path ?? attachment.content ?? "",
  };
}

export function isDataOrArtifactUrl(content: string): boolean {
  return content.startsWith("data:") || content.startsWith("anet-one-artifact://");
}

export function isTextLikePath(path: string): boolean {
  return /\.(cjs|conf|cpp|cs|css|csv|go|h|hpp|html|ini|java|js|json|jsx|log|md|mjs|py|rs|sh|sql|toml|ts|tsx|txt|xml|yaml|yml)$/iu.test(
    path,
  );
}

export function inferAttachmentMimeFromPath(path: string): string {
  const extension = path.split(".").pop()?.toLocaleLowerCase() ?? "";
  if (extension === "pdf") return "application/pdf";
  if (extension === "json") return "application/json";
  if (extension === "csv") return "text/csv";
  if (extension === "md") return "text/markdown";
  // video 扩展名映射复用 attachment-video 的唯一事实源，避免两处维护同一张表。
  const videoMime = inferVideoMimeFromPath(path);
  if (videoMime) return videoMime;
  return isTextLikePath(path) ? "text/plain" : "application/octet-stream";
}

function formatPathReferenceReason(reason: PathReferenceReason): string {
  if (reason === "deferred_topic_history") {
    return promptText(REMINDER_ATTACHMENT_PATH_REASON_TOPIC_HISTORY_PROMPT);
  }
  if (reason === "deferred_clipboard_text") {
    return promptText(REMINDER_ATTACHMENT_PATH_REASON_CLIPBOARD_PROMPT);
  }
  if (reason === "image_too_large") return promptText(REMINDER_ATTACHMENT_PATH_REASON_IMAGE_PROMPT);
  if (reason === "pdf_too_large") return promptText(REMINDER_ATTACHMENT_PATH_REASON_PDF_PROMPT);
  if (reason === "text_too_large") return promptText(REMINDER_ATTACHMENT_PATH_REASON_TEXT_PROMPT);
  if (reason === "video_too_large") return promptText(REMINDER_ATTACHMENT_PATH_REASON_VIDEO_PROMPT);
  return promptText(REMINDER_ATTACHMENT_PATH_REASON_UNKNOWN_PROMPT);
}
