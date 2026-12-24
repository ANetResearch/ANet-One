import { afterEach, describe, expect, it, vi } from "vitest";

/* Tray and Dock menus follow the Needs you count (ia-spec 2.14): both are rebuilt when it changes. */

const electron = vi.hoisted(() => {
  const trayMenus: unknown[] = [];
  const dockMenus: unknown[] = [];
  const badges: number[] = [];
  class FakeTray {
    setToolTip() {}
    setContextMenu(menu: unknown) {
      trayMenus.push(menu);
    }
    on() {}
  }
  return {
    trayMenus,
    dockMenus,
    badges,
    module: {
      app: {
        isPackaged: false,
        getPath: () => "/tmp",
        getVersion: () => "0.0.0",
        getName: () => "ANet One",
        on: () => undefined,
        dock: { setMenu: (menu: unknown) => dockMenus.push(menu) },
        setBadgeCount: (count: number) => {
          badges.push(count);
          return true;
        },
      },
      Tray: FakeTray,
      Menu: { buildFromTemplate: (template: unknown) => template },
      BrowserWindow: { getFocusedWindow: () => null, getAllWindows: () => [] },
      nativeImage: { createFromBuffer: () => ({}), createEmpty: () => ({}) },
    },
  };
});

vi.mock("electron", () => ({ ...electron.module, default: electron.module }));
vi.mock("electron-updater", () => {
  class Stub {}
  return {
    default: { autoUpdater: { on: () => undefined } },
    CancellationToken: Stub,
    Provider: Stub,
    AppImageUpdater: Stub,
    DebUpdater: Stub,
    RpmUpdater: Stub,
    PacmanUpdater: Stub,
    MacUpdater: Stub,
    NsisUpdater: Stub,
  };
});

type Template = readonly { label?: string; type?: string }[];

function labelsOf(menu: unknown): (string | undefined)[] {
  return (menu as Template).map((item) => item.label ?? item.type);
}

afterEach(async () => {
  const { setNeedsYouCount } = await import("../src/main/unreadBadge.js");
  setNeedsYouCount(0);
});

describe("tray and Dock rebuild", () => {
  it("rebuilds the tray menu when the Needs you count changes", async () => {
    const { createDesktopTray } = await import("../src/main/desktopTray.js");
    const { setNeedsYouCount } = await import("../src/main/unreadBadge.js");
    const tray = createDesktopTray({
      platform: "win32",
      getLocale: () => "en-US",
      showCurrentWindow: () => undefined,
      executeDesktopCommand: async () => undefined,
      quitApp: () => undefined,
      logger: { warn: () => undefined },
    });
    expect(tray).not.toBeNull();
    expect(labelsOf(electron.trayMenus.at(-1))).toEqual([
      "Needs you (0)",
      "New task",
      "Show ANet One",
      "separator",
      expect.any(String),
    ]);
    setNeedsYouCount(4);
    expect(labelsOf(electron.trayMenus.at(-1))[0]).toBe("Needs you (4)");
  });

  it("rebuilds the Dock menu when the Needs you count changes", async () => {
    const platform = Object.getOwnPropertyDescriptor(process, "platform");
    Object.defineProperty(process, "platform", { value: "darwin" });
    try {
      const { configureDockMenu } = await import("../src/main/desktopWindowLifecycle.js");
      const { setNeedsYouCount } = await import("../src/main/unreadBadge.js");
      configureDockMenu({ getLocale: () => "en-US", openNeedsYou: vi.fn(), newTask: vi.fn() });
      expect(labelsOf(electron.dockMenus.at(-1))).toEqual(["Needs you (0)", "New task"]);
      setNeedsYouCount(2);
      expect(labelsOf(electron.dockMenus.at(-1))).toEqual(["Needs you (2)", "New task"]);
    } finally {
      if (platform) Object.defineProperty(process, "platform", platform);
    }
  });

  it("keeps the menu count while Show notifications zeroes only the badge", async () => {
    const { handleWindowUnreadCountSync, forgetWindowUnreadCounts } =
      await import("../src/main/desktopWindowLifecycle.js");
    const { getNeedsYouCount, parseWindowNeedsYouReport } =
      await import("../src/main/unreadBadge.js");
    expect(parseWindowNeedsYouReport(3)).toEqual({ count: 3, badge: 3 });
    expect(parseWindowNeedsYouReport({ count: 2, badge: 0 })).toEqual({ count: 2, badge: 0 });
    expect(parseWindowNeedsYouReport({ count: "2" })).toBeNull();
    const badgeMap = new Map<number, number>();
    const win = { id: 7 } as never;
    handleWindowUnreadCountSync(win, { count: 2, badge: 0 }, badgeMap, { warn: vi.fn() });
    expect(getNeedsYouCount()).toBe(2);
    expect(badgeMap.has(7)).toBe(false);
    expect(forgetWindowUnreadCounts(7, badgeMap)).toBe(true);
  });
});
