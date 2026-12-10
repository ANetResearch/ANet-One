const ANET_ONE_PROCESS_PREFIX = "anet-one";
const MAX_PROCESS_NAME_SEGMENT_LENGTH = 24;

function sanitizeProcessNameSegment(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, MAX_PROCESS_NAME_SEGMENT_LENGTH);
}

function joinANetOneProcessName(...segments: Array<string | null | undefined>): string {
  const sanitizedSegments = segments
    .map((segment) => sanitizeProcessNameSegment(segment))
    .filter((segment): segment is string => Boolean(segment));
  return [ANET_ONE_PROCESS_PREFIX, ...sanitizedSegments].join("-");
}

function pickWorkspaceTag(workspacePath: string | null | undefined): string | undefined {
  const trimmedPath = workspacePath?.trim();
  if (!trimmedPath) {
    return undefined;
  }

  const parts = trimmedPath.split(/[\\/]+/).filter(Boolean);
  return parts.at(-1) ?? trimmedPath;
}

export function formatANetOneMainProcessName(): string {
  return joinANetOneProcessName("main");
}

export function formatANetOneGpuProcessName(): string {
  return joinANetOneProcessName("gpu");
}

export function formatANetOneHostProcessName(label?: string): string {
  return joinANetOneProcessName("host", label);
}

export function formatANetOneRendererProcessName(windowTitle?: string): string {
  const normalizedTitle = windowTitle?.trim();
  if (!normalizedTitle || normalizedTitle === "ANet One") {
    return joinANetOneProcessName("renderer", "main");
  }

  if (normalizedTitle === "Resource Manager") {
    return joinANetOneProcessName("renderer", "resource-manager");
  }

  const remoteWindowPrefix = "ANet One - ";
  if (normalizedTitle.startsWith(remoteWindowPrefix)) {
    return joinANetOneProcessName(
      "renderer",
      "remote",
      normalizedTitle.slice(remoteWindowPrefix.length),
    );
  }

  return joinANetOneProcessName("renderer", normalizedTitle);
}

export function formatANetOneAgentProcessName(provider: string, workspacePath?: string): string {
  return joinANetOneProcessName("agent", provider, pickWorkspaceTag(workspacePath));
}

export function formatANetOneUtilityProcessName(name?: string, type = "utility"): string {
  return joinANetOneProcessName(type, name);
}
