import { DEFAULT_ANET_ONE_ENDPOINT_ORIGIN } from "./anetOneEndpoint.js";

export const ANET_ONE_SOURCE_HEADERS = {
  "User-Agent": "ANetOne/unknown",
  "HTTP-Referer": DEFAULT_ANET_ONE_ENDPOINT_ORIGIN,
  "X-Title": "Z Code@electron",
} as const;

export interface BuildANetOneSourceHeadersFromContextOptions {
  appVersion?: string;
  arch?: string;
  clientLanguage?: string;
  clientTimezone?: string;
  deviceMid?: string;
  endpointOrigin?: string;
  osVersion?: string;
  platform?: string;
  releaseChannel?: string;
  sourceTitle?: string;
}

export function normalizeANetOneSourceHeaderValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !/^[\x20-\x7e]+$/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function buildANetOneSourceHeadersFromContext(
  options: BuildANetOneSourceHeadersFromContextOptions = {},
): Record<string, string> {
  const appVersion = normalizeANetOneSourceHeaderValue(options.appVersion);
  const arch = normalizeANetOneSourceHeaderValue(options.arch);
  const clientLanguage = normalizeANetOneSourceHeaderValue(options.clientLanguage) ?? "unknown";
  const clientTimezone = normalizeANetOneSourceHeaderValue(options.clientTimezone) ?? "unknown";
  const deviceMid = normalizeANetOneSourceHeaderValue(options.deviceMid);
  const endpointOrigin =
    normalizeANetOneSourceHeaderValue(options.endpointOrigin) ?? DEFAULT_ANET_ONE_ENDPOINT_ORIGIN;
  const osVersion = normalizeANetOneSourceHeaderValue(options.osVersion);
  const platform = normalizeANetOneSourceHeaderValue(options.platform);
  const releaseChannel = normalizeANetOneSourceHeaderValue(options.releaseChannel);
  const sourceTitle = normalizeANetOneSourceHeaderValue(options.sourceTitle) ?? "electron";

  return {
    ...ANET_ONE_SOURCE_HEADERS,
    "HTTP-Referer": endpointOrigin,
    "User-Agent": `ANetOne/${appVersion ?? "unknown"}`,
    ...(appVersion ? { "X-ANet-One-App-Version": appVersion } : {}),
    "X-Title": `Z Code@${sourceTitle}`,
    ...(platform && arch ? { "X-Platform": `${platform}-${arch}` } : {}),
    ...(releaseChannel ? { "X-Release-Channel": releaseChannel } : {}),
    "X-Client-Language": clientLanguage,
    "X-Client-Timezone": clientTimezone,
    ...(platform ? { "X-Os-Category": normalizeOsCategory(platform) } : {}),
    ...(osVersion ? { "X-Os-Version": osVersion } : {}),
    ...(deviceMid ? { "X-Device-Mid": deviceMid } : {}),
  };
}

function normalizeOsCategory(platform: string): string {
  switch (platform) {
    case "darwin":
      return "macos";
    case "win32":
      return "windows";
    default:
      return "linux";
  }
}
