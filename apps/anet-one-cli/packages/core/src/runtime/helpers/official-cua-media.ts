import type { ModelMessageContentBlock } from "../deps.js";
import { containsOfficialCuaImageRefCredentialText } from "@anet-one/anet-one-cua/frame-contract";
import {
  defaultPromptText,
  promptText,
  REMINDER_CUA_RASTER_UNAVAILABLE_PROMPT,
} from "@anet-one/shared/prompts";

/** 默认文字（registry 的 reminder.cua.raster-unavailable）；发送时经 promptText 读取当前文字。 */
export const OFFICIAL_CUA_RASTER_UNAVAILABLE_TEXT = defaultPromptText(
  REMINDER_CUA_RASTER_UNAVAILABLE_PROMPT,
);

export function officialCuaImageRefIndexesForUnavailableMedia(
  content: readonly ModelMessageContentBlock[],
  unavailableMediaIndexes: ReadonlySet<number>,
): Set<number> {
  const imageRefIndexes = new Set<number>();
  for (const mediaIndex of unavailableMediaIndexes) {
    if (content[mediaIndex]?.type !== "image") continue;
    const candidate = content[mediaIndex + 1];
    if (candidate?.type === "text" && containsOfficialCuaImageRefCredentialText(candidate.text)) {
      imageRefIndexes.add(mediaIndex + 1);
    }
  }
  return imageRefIndexes;
}

export function officialCuaRasterUnavailableBlock(): ModelMessageContentBlock {
  return { type: "text", text: promptText(REMINDER_CUA_RASTER_UNAVAILABLE_PROMPT) };
}
