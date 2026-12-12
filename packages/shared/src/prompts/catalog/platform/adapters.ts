// Platform region: texts the model adapters insert into requests and tool results — placeholders
// for empty or removed content, notices about media that cannot be delivered, and the git status
// truncation note of the environment context.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built. Comments that explain why a text is
// worded as it is moved here with the text.
import { definePrompt } from "../../registry.js";

const REASONING_HISTORY =
  "apps/anet-one-cli/packages/adapters/src/model/reasoning-history-normalization.ts";
const TRANSFORM = "apps/anet-one-cli/packages/adapters/src/model/transform.ts";
const MEDIA_PROJECTION =
  "apps/anet-one-cli/packages/adapters/src/model/tool-result-media-projection.ts";

export const PLATFORM_ADAPTER_THINKING_REMOVED_PROMPT = definePrompt({
  id: "adapter.assistant.thinking-removed",
  title: "Removed thinking placeholder",
  component: "context",
  usedIn: [REASONING_HISTORY],
  description:
    "Text block added to an earlier assistant reply whose thinking the provider rejected, when only unsigned reasoning remains in it.",
  defaultText: "[Thinking removed]",
});

/**
 * A non-final reply without tool calls whose content is empty or blank is filled rather than
 * deleted: deleting it in the adapter would put the system message the runtime placed directly
 * before a user message. Requests projected by the runtime rarely reach this; messages composed by
 * callers (MCP Apps sampling) do.
 */
export const PLATFORM_ADAPTER_EMPTY_ASSISTANT_CONTENT_PROMPT = definePrompt({
  id: "adapter.assistant.empty-content",
  title: "Empty assistant reply placeholder",
  component: "context",
  usedIn: [REASONING_HISTORY],
  description:
    "Content given to an earlier assistant reply that has no tool calls and whose content is empty or blank.",
  defaultText: "(no content)",
});

/**
 * A query with attachments only can leave an empty user message once the prompt attachment is
 * split off, and a blank placeholder may be trimmed by the provider and treated as a missing
 * prompt. The fallback is applied only at the wire boundary, so that the session record, the
 * visible query and the title seed stay unchanged.
 */
export const PLATFORM_ADAPTER_EMPTY_USER_CONTENT_PROMPT = definePrompt({
  id: "adapter.user.empty-content",
  title: "Empty user message placeholder",
  component: "context",
  usedIn: [TRANSFORM],
  description: "Content sent in place of a user message that is empty on the wire.",
  defaultText: "(no content)",
});

export const PLATFORM_ADAPTER_IMAGE_UNREADABLE_PROMPT = definePrompt({
  id: "adapter.media.image-unreadable",
  title: "Unreadable image notice",
  component: "context",
  usedIn: [TRANSFORM],
  description:
    "Text sent in place of an image in a user message or tool result when its data is empty or malformed.",
  defaultText: "ERROR: Image file is empty or corrupted. Inform the user.",
});

export const PLATFORM_ADAPTER_VIDEO_UNREADABLE_PROMPT = definePrompt({
  id: "adapter.media.video-unreadable",
  title: "Unreadable video notice",
  component: "context",
  usedIn: [TRANSFORM],
  description:
    "Text sent in place of a video in a user message when its data is empty or malformed.",
  defaultText: "ERROR: Video file is empty or corrupted. Inform the user.",
});

export const PLATFORM_ADAPTER_TOOL_RESULT_MEDIA_INTRO_PROMPT = definePrompt({
  id: "adapter.media.tool-result-intro",
  title: "Tool result media introduction",
  component: "context",
  usedIn: [MEDIA_PROJECTION],
  description:
    "First text of the user message that carries a tool result's images or video for providers that cannot take media inside tool results.",
  placeholders: ["toolName"],
  defaultText: "Tool result media from {{toolName}}:",
});

/**
 * Fail-closed guard: a structured tool result that carries a coordinate frame reference (such as
 * the exact image_ref JSON of a computer-use observation) whose raster cannot be delivered becomes
 * an error as a whole. Replacing only the media with a placeholder would leave an actionable
 * reference and invite actions on coordinates of a picture the model never saw.
 */
export const PLATFORM_ADAPTER_FRAME_REFERENCE_UNAVAILABLE_PROMPT = definePrompt({
  id: "adapter.media.frame-reference-unavailable",
  title: "Frame reference without a raster",
  component: "tools",
  usedIn: [MEDIA_PROJECTION],
  description:
    "Error result that replaces a tool result containing a coordinate frame reference when the matching image cannot be delivered to the model.",
  defaultText:
    "This tool returned a coordinate frame reference without a deliverable raster. No image_ref or raster was exposed; do not use frame-bound coordinates. Switch to an image-capable model and capture a new raster first.",
});

export const PLATFORM_ADAPTER_BASH_OUTPUT_LOST_SPACE_PROMPT = definePrompt({
  id: "adapter.bash.output-lost-disk-full",
  title: "Bash output lost: disk full",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/adapters/src/exec/bash-file-output.ts"],
  description:
    "Bash result text when a failed command left no output because the temp filesystem holding the output file has almost no free space.",
  placeholders: ["outputDirectory", "availableMegabytes"],
  defaultText:
    "Command output was lost: the temp filesystem at {{outputDirectory}} is full ({{availableMegabytes}}MB free). The child process's stdout/stderr writes failed with ENOSPC. Free up space on this filesystem.",
});

export const PLATFORM_ADAPTER_BASH_OUTPUT_LOST_INODES_PROMPT = definePrompt({
  id: "adapter.bash.output-lost-inodes",
  title: "Bash output lost: no inodes",
  component: "tools",
  usedIn: ["apps/anet-one-cli/packages/adapters/src/exec/bash-file-output.ts"],
  description:
    "Bash result text when a failed command left no output because the temp filesystem holding the output file has run out of inodes.",
  placeholders: ["outputDirectory", "freeInodes"],
  defaultText:
    "Command output was lost: the temp filesystem at {{outputDirectory}} is out of inodes ({{freeInodes}} free). The child process's stdout/stderr writes failed with ENOSPC. Free up space on this filesystem.",
});

/**
 * As in the upstream CLI, git status is cut at 2000 characters only, never by number of entries,
 * so that the provider-visible prompt keeps its shape.
 */
export const PLATFORM_CONTEXT_GIT_STATUS_TRUNCATED_PROMPT = definePrompt({
  id: "context.git-status.truncated",
  title: "Git status truncation note",
  component: "context",
  usedIn: ["apps/anet-one-cli/packages/adapters/src/context/git-snapshot.ts"],
  description:
    "Line added after the first 2000 characters of git status in the environment context when the status is longer; toolName is Bash or PowerShell.",
  placeholders: ["toolName"],
  defaultText:
    '... (truncated because it exceeds 2k characters. If you need more information, run "git status" using {{toolName}})',
});
