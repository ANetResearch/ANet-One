import type { UiLocale, SupportedLocale } from "@anet-one/contracts";
import { enUS } from "./locales/en-US.js";
import { zhCN } from "./locales/zh-CN.js";
import {
  DEFAULT_LOCALE,
  detectLocale,
  isSupportedLocale,
  isUiLocale,
  resolveLocale,
  SUPPORTED_LOCALES,
} from "./locale.js";
import type { ANetOneCopy } from "./types.js";

export {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  detectLocale,
  isSupportedLocale,
  isUiLocale,
  resolveLocale,
};
export type { LocaleDetectionInput } from "./locale.js";
export type { CliCopy, TuiCopy, UiLocale, SupportedLocale, ANetOneCopy } from "./types.js";

const CATALOGS: Record<SupportedLocale, ANetOneCopy> = {
  "en-US": enUS,
  "zh-CN": zhCN,
};

export function getANetOneCopy(locale?: UiLocale | string, detected?: string | null): ANetOneCopy {
  return CATALOGS[resolveLocale(locale, detected)];
}
