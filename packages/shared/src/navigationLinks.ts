/**
 * 导航深链（ia-spec 2.12.2）：anet-one://needs-you、task、request、anet、settings、new。
 *
 * 纯函数，main（校验与投递）与 renderer（路由，ui:native-surfaces/domain/deepLinks.ts）共用同一解析。
 * 深链只导航：从不发送、回答或改变设置；链接里的文本从不预填（`new` 忽略全部参数）。
 * 不认识的链接返回 null，由调用方忽略。工作区打开、支付回调与分享导入等既有链接不在此列。
 */

export const NAVIGATION_LINK_SCHEME = "anet-one";

export type NavigationLink =
  | { readonly kind: "needs-you" }
  | { readonly kind: "local-task"; readonly taskId: string }
  | {
      readonly kind: "remote-task";
      /** The other computer's agent id. */
      readonly computer: string;
      readonly session?: string;
      readonly task?: string;
    }
  | {
      readonly kind: "request";
      readonly requestId: string;
      /** The agent id of the computer that holds the request, when the link names it. */
      readonly computer: string | null;
    }
  | { readonly kind: "anet"; readonly section: string | null }
  | { readonly kind: "settings"; readonly pageId: string }
  | { readonly kind: "new-task" };

export type NavigationLinkKind = NavigationLink["kind"];

const NAVIGATION_HOSTS = new Set(["needs-you", "task", "request", "anet", "settings", "new"]);

/** Ids of tasks, sessions, requests and computers: no spaces, no path separators, at most 200 characters. */
const ID_PATTERN = /^[A-Za-z0-9._:~@+=-]{1,200}$/u;
/** ANet page sections (today's ids and "pair"). */
const SECTION_PATTERN = /^[a-z][a-z0-9-]{0,40}$/u;
/** Settings page ids (ia-spec 2.9.2): camelCase. */
const PAGE_ID_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,40}$/u;

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Host and path segments for both `anet-one://host/a` and `anet-one:/host/a` or `anet-one:host`. */
function hostAndSegments(url: URL): { host: string; segments: string[] } {
  const segments = url.pathname
    .split("/")
    .map((segment) => segment.trim())
    .filter((segment) => segment !== "");
  if (url.hostname) return { host: url.hostname.toLowerCase(), segments };
  const [host = "", ...rest] = segments;
  return { host: host.toLowerCase(), segments: rest };
}

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function idParam(url: URL, name: string): string | null {
  const value = url.searchParams.get(name)?.trim();
  return value && ID_PATTERN.test(value) ? value : null;
}

/** Whether the URL uses a host of the navigation links (used by main before routing). */
export function isNavigationLinkHost(url: URL): boolean {
  if (url.protocol !== `${NAVIGATION_LINK_SCHEME}:`) return false;
  return NAVIGATION_HOSTS.has(hostAndSegments(url).host);
}

/** Parses a navigation link; anything else, or a malformed link of a known host, gives null. */
export function parseNavigationLink(value: string | URL): NavigationLink | null {
  const url = typeof value === "string" ? parseUrl(value.trim()) : value;
  if (!url || url.protocol !== `${NAVIGATION_LINK_SCHEME}:`) return null;
  const { host, segments } = hostAndSegments(url);
  switch (host) {
    case "needs-you":
      return segments.length === 0 ? { kind: "needs-you" } : null;
    case "new":
      return segments.length === 0 ? { kind: "new-task" } : null;
    case "task": {
      if (segments.length > 0) return null;
      const computer = idParam(url, "computer");
      if (computer) {
        const session = idParam(url, "session");
        const task = idParam(url, "task");
        if (session) return { kind: "remote-task", computer, session };
        if (task) return { kind: "remote-task", computer, task };
        return null;
      }
      const taskId = idParam(url, "id");
      return taskId ? { kind: "local-task", taskId } : null;
    }
    case "request": {
      if (segments.length > 0) return null;
      const requestId = idParam(url, "id");
      if (!requestId) return null;
      return { kind: "request", requestId, computer: idParam(url, "computer") };
    }
    case "anet": {
      if (segments.length === 0) return { kind: "anet", section: null };
      if (segments.length > 1) return null;
      const section = decodeSegment(segments[0]!)?.toLowerCase() ?? "";
      return SECTION_PATTERN.test(section) ? { kind: "anet", section } : null;
    }
    case "settings": {
      if (segments.length !== 1) return null;
      const pageId = decodeSegment(segments[0]!) ?? "";
      return PAGE_ID_PATTERN.test(pageId) ? { kind: "settings", pageId } : null;
    }
    default:
      return null;
  }
}

/** The canonical text of a link: what main sends to the window, and what tests compare. */
export function formatNavigationLink(link: NavigationLink): string {
  const base = `${NAVIGATION_LINK_SCHEME}://`;
  const query = (values: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(values)) {
      if (value !== undefined) params.set(name, value);
    }
    return params.toString();
  };
  switch (link.kind) {
    case "needs-you":
      return `${base}needs-you`;
    case "new-task":
      return `${base}new`;
    case "local-task":
      return `${base}task?${query({ id: link.taskId })}`;
    case "remote-task":
      return `${base}task?${query({ computer: link.computer, session: link.session, task: link.task })}`;
    case "request":
      return `${base}request?${query({ id: link.requestId, computer: link.computer ?? undefined })}`;
    case "anet":
      return link.section ? `${base}anet/${link.section}` : `${base}anet`;
    case "settings":
      return `${base}settings/${link.pageId}`;
  }
}
