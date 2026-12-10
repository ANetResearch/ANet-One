import { getANetOneCopy, type SupportedLocale, type UiLocale } from "@anet-one/i18n";

export function formatCliHelp(
  version: string,
  locale?: UiLocale,
  detectedLocale?: SupportedLocale,
): string {
  return getANetOneCopy(locale, detectedLocale).cli.help(version);
}
