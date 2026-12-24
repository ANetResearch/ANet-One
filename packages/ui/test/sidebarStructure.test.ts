import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TID_AUTOMATIONS_OPEN, TID_TASK_SETTINGS_BUTTON } from "@anet-one/shared/test-ids";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import {
  ProjectSidebarDestinations,
  ProjectSidebarNavigation,
} from "@/project-sidebar/ProjectSidebarNavigation.js";
import { NeedsYouContext } from "@/task-list/app/useNeedsYou.js";
import { WorkspaceSidebarFooter } from "@/WorkspaceSidebarFooter.js";
import {
  EMPTY_NEEDS_YOU,
  NeedsYouView,
  SidebarNeedsYou,
  type NeedsYouLocalSource,
  type NeedsYouRow,
  type NeedsYouState,
} from "@/task-list/index.js";

/**
 * The structure of the sidebar (ia-spec 2.2) by test id: New task and Search on one row, Needs you
 * with its rows, the task list, then Automations, ANet and the footer. The entries this release
 * removes (Tasks, Plugin Marketplace in the navigation, the Unread view) are absent. Needs you
 * without an Inbox shows the local requests.
 */

// The shortcut labels read the settings service; the structure does not depend on them.
vi.mock("@/shortcuts/useShortcutBindings.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shortcuts/useShortcutBindings.js")>()),
  useShortcutCommandLabel: () => "Ctrl+N",
}));

// The footer's Help menu reads the update and report services; a marker stands for it here.
vi.mock("@/WorkspaceHelpMenuButton.js", () => ({
  WorkspaceHelpMenuButton: () => createElement("button", { "data-testid": "sidebar-help" }, "Help"),
}));
vi.mock("@/hooks/usePlatform.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/usePlatform.js")>()),
  usePlatform: () => ({}),
}));
vi.mock("@/store/StoreProvider.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/store/StoreProvider.js")>()),
  useANetOneStore: (select: (state: unknown) => unknown) =>
    select({ interfaceMode: "standard", setInterfaceMode: () => {} }),
}));

const render = (element: ReactElement, needsYou: NeedsYouState = EMPTY_NEEDS_YOU) =>
  renderToStaticMarkup(
    createElement(ANetOneIntlProvider, {
      initialLocale: "en-US",
      children: createElement(TooltipProvider, {
        children: createElement(NeedsYouContext.Provider, { value: needsYou, children: element }),
      }),
    }),
  );

const localRow = (index: number): NeedsYouRow => ({
  type: "local",
  key: `local-${index}`,
  title: `Task ${index}`,
  project: "anet-one",
  kind: "approval",
  count: 1,
  toolName: "Bash",
  at: 1_000 + index,
});

const needsYouOf = (rows: readonly NeedsYouRow[]): NeedsYouState => ({
  count: rows.reduce((sum, row) => sum + row.count, 0),
  localCount: rows.length,
  inboxCount: 0,
  rows,
  localByKey: new Map(),
});

const navigation = (needsYou: NeedsYouState) =>
  render(
    createElement(ProjectSidebarNavigation, {
      props: {
        onOpenCommandCenter: () => {},
        onOpenNeedsYou: () => {},
        needsYouActive: false,
        onOpenNeedsYouRow: () => {},
      },
      onCreate: () => {},
    }),
    needsYou,
  );

describe("the top of the sidebar", () => {
  it("shows New task, Search and Needs you, and no Tasks or Plugin Marketplace entry", () => {
    const html = navigation(EMPTY_NEEDS_YOU);
    expect(html).toContain('data-testid="sidebar-primary-navigation"');
    expect(html).toContain(">New task<");
    expect(html).toContain('data-testid="sidebar-search-open"');
    expect(html).toContain('data-testid="sidebar-needs-you-open"');
    expect(html).not.toContain("sidebar-needs-you-badge");
    expect(html).not.toContain("anet-tasks-sidebar-open");
    expect(html).not.toContain("plugin-store");
    expect(html.indexOf("sidebar-search-open")).toBeLessThan(
      html.indexOf("sidebar-needs-you-open"),
    );
  });

  it("shows the count and at most five rows, then all requests", () => {
    const three = navigation(needsYouOf([localRow(1), localRow(2), localRow(3)]));
    expect(three).toMatch(/data-testid="sidebar-needs-you-badge"><span aria-hidden="true">3</);
    // Assistive technology reads the count as "{n} requests".
    expect(three).toContain('<span class="sr-only">3 requests</span>');
    expect(three.match(/data-testid="sidebar-needs-you-row"/g)).toHaveLength(3);
    expect(three).not.toContain("sidebar-needs-you-all");
    const seven = navigation(needsYouOf(Array.from({ length: 7 }, (_, index) => localRow(index))));
    expect(seven.match(/data-testid="sidebar-needs-you-row"/g)).toHaveLength(5);
    expect(seven).toContain("All requests (7)");
  });

  it('caps the badge at "99+"', () => {
    const many: NeedsYouState = { ...needsYouOf([localRow(1)]), count: 120 };
    const html = render(
      createElement(SidebarNeedsYou, {
        count: many.count,
        rows: many.rows,
        active: true,
        onOpenView: () => {},
        onOpenRow: () => {},
      }),
    );
    expect(html).toMatch(/data-testid="sidebar-needs-you-badge"><span aria-hidden="true">99\+</);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="sidebar-needs-you-open"/);
  });
});

describe("the destinations below the list", () => {
  it("shows Automations and ANet, with the state of ANet when it is not set up", () => {
    const html = render(
      createElement(ProjectSidebarDestinations, {
        props: {
          onOpenAutomations: () => {},
          automationsActive: false,
          onOpenANet: () => {},
          anetActive: false,
          workspacePath: "/work",
        },
      }),
    );
    expect(html).toContain(`data-testid="${TID_AUTOMATIONS_OPEN}"`);
    expect(html).toContain('data-testid="anet-sidebar-open"');
    expect(html).toMatch(/data-testid="anet-sidebar-status"[^>]*>Not set up</);
    expect(html.indexOf(TID_AUTOMATIONS_OPEN)).toBeLessThan(html.indexOf("anet-sidebar-open"));
    expect(html).not.toContain(TID_TASK_SETTINGS_BUTTON);
  });
});

describe("the footer of the sidebar", () => {
  it("holds Settings with its shortcut, then Help (2.2, item 7)", () => {
    const html = render(
      createElement(WorkspaceSidebarFooter, {
        variant: "sidebar",
        theme: "system",
        localeMenuValue: "system",
        onLocaleChange: () => {},
        onThemeChange: () => {},
        onSettingsButtonClick: () => {},
      }),
    );
    expect(html).toContain('data-testid="sidebar-footer"');
    const settings = html.indexOf(`data-testid="${TID_TASK_SETTINGS_BUTTON}"`);
    const help = html.indexOf('data-testid="sidebar-help"');
    expect(settings).toBeGreaterThan(-1);
    expect(help).toBeGreaterThan(settings);
    expect(html).toContain(">Settings<");
    expect(html).toContain(">Ctrl+N<");
  });
});

describe("the Needs you view", () => {
  it("says that nothing needs the owner", () => {
    const html = render(
      createElement(NeedsYouView, {
        count: 0,
        rows: [],
        local: new Map(),
        showPlace: false,
        nowMs: 10_000,
        renderInboxRequest: () => null,
        onOpenLocalTask: () => {},
        onOpenRemote: () => {},
      }),
    );
    expect(html).toContain('data-testid="needs-you-empty"');
    expect(html).toContain("Nothing needs you.");
  });

  it("shows the local requests without an Inbox", () => {
    const row = localRow(1);
    const local = new Map<string, NeedsYouLocalSource>([
      [
        row.key,
        {
          task: {
            taskId: "t-1",
            title: "Task 1",
            workspacePath: "/work",
            updatedAt: 1_001,
          } as never,
          project: "anet-one",
        },
      ],
    ]);
    const html = render(
      createElement(NeedsYouView, {
        count: 1,
        rows: [row],
        local,
        showPlace: false,
        nowMs: 10_000,
        renderInboxRequest: () => null,
        onOpenLocalTask: () => {},
        onOpenRemote: () => {},
      }),
    );
    expect(html.match(/data-testid="needs-you-card"/g)).toHaveLength(1);
    expect(html).toContain('data-testid="needs-you-open-task"');
    expect(html).toContain("Task 1");
    expect(html).not.toContain("needs-you-empty");
  });
});
