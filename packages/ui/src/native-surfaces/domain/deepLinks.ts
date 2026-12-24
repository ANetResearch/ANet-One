import { parseNavigationLink, type NavigationLink } from "@anet-one/shared";
import type { NavigationRoute, NavigationRouteContext } from "@/native-surfaces/contract.js";

/**
 * 导航深链的路由（ia-spec 2.12.2）：链接 → 要打开的位置。纯函数；执行在 ui:root/useRootPlatformEffects.ts。
 *
 * 深链只导航：路由结果里没有任何发送、回答或改设置的动作；`new` 只打开新建任务，不预填文字。
 * 不认识的链接给 null，调用方忽略。
 */
/** The ANet page section that opens Pair a device (ia-spec 2.8.3). */
export const ANET_PAIR_SECTION = "pair";

export function routeNavigationLink(
  link: NavigationLink,
  context: NavigationRouteContext = {},
): NavigationRoute {
  switch (link.kind) {
    case "needs-you":
      return { open: "needs-you" };
    case "new-task":
      return { open: "new-task" };
    case "local-task":
      return { open: "local-task", taskId: link.taskId };
    case "remote-task":
      return {
        open: "remote-task",
        computer: link.computer,
        ...(link.session ? { session: link.session } : {}),
        ...(link.task ? { task: link.task } : {}),
      };
    case "request": {
      const taskId = link.computer ? null : (context.localTaskOfRequest?.(link.requestId) ?? null);
      return taskId
        ? { open: "local-task", taskId, requestId: link.requestId }
        : { open: "inbox-request", requestId: link.requestId, inbox: link.computer ?? "" };
    }
    case "anet":
      return { open: "anet", section: link.section };
    case "settings":
      // The page `automations` left Settings; its intent opens the Automations view (2.9.2).
      return link.pageId === "automations"
        ? { open: "automations" }
        : { open: "settings", pageId: link.pageId };
  }
}

/** Parses and routes a link; null for anything that is not a navigation link. */
export function routeNavigationUrl(
  url: string,
  context: NavigationRouteContext = {},
): NavigationRoute | null {
  const link = parseNavigationLink(url);
  return link ? routeNavigationLink(link, context) : null;
}
