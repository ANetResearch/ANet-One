import {
  ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB,
  ANET_INBOX_LOG_STORE_LIMIT_CHOICES_MB,
  logStoreLimitMbOf,
} from "@anet-one/services";

/**
 * The setting "Conversation log storage" (pure functions; specs/anet-inbox-link.md, "Conversation
 * log store"): the limit in MB as the settings hold it, the choices offered, and sizes as text.
 */

export { ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB };

const MB = 1024 * 1024;

/** The limit in MB from the settings; the default (100) when it is absent or not valid. */
export function logStoreLimitOf(value: number | undefined): number {
  return logStoreLimitMbOf(value ?? ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB);
}

/** The choices of the limit: the standard ones and, when it differs, the value in the settings. */
export function logStoreLimitChoicesOf(current: number): readonly number[] {
  const choices = new Set<number>(ANET_INBOX_LOG_STORE_LIMIT_CHOICES_MB);
  choices.add(current);
  return [...choices].sort((a, b) => a - b);
}

export function megabytesToBytes(mb: number): number {
  return mb * MB;
}

/** A size in bytes as megabytes (or gigabytes from 1 GB), in the locale's unit format. */
export function logStoreSizeText(bytes: number, locale: string): string {
  if (bytes >= 1024 * MB) {
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "gigabyte",
      maximumFractionDigits: 1,
    }).format(bytes / (1024 * MB));
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "megabyte",
    maximumFractionDigits: bytes >= 10 * MB ? 0 : 1,
  }).format(bytes / MB);
}
