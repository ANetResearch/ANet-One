import { describe, expect, it } from "vitest";
import {
  DESKTOP_APP_SETTINGS_ITEM,
  DESKTOP_GO_MENU,
  DESKTOP_HELP_MENU_COMMANDS,
  DESKTOP_VIEW_MENU_COMMANDS,
  formatDesktopMenuMessage,
  isDesktopMenuCommand,
  resolveDesktopMenuItemAccelerator,
  type DesktopMenuCommandItemSpec,
  type DesktopMenuItemSpec,
} from "@anet-one/shared";
import { extractNavigationLink } from "../src/main/desktopDeepLinkUrl.js";
import { buildDesktopTrayMenuItems, buildDockMenuItems } from "../src/main/desktopTraySupport.js";
import {
  BADGE_CIRCLE_COLOR,
  getNeedsYouCount,
  onNeedsYouCountChanged,
  renderTaskbarBadgePixels,
  setNeedsYouCount,
} from "../src/main/unreadBadge.js";

/* Native menus, tray, Dock and badge (ia-spec 2.12.2, 2.14). */

function commandItems(specs: readonly DesktopMenuItemSpec[]): DesktopMenuCommandItemSpec[] {
  return specs.filter((spec): spec is DesktopMenuCommandItemSpec => "command" in spec);
}

function find(specs: readonly DesktopMenuItemSpec[], labelId: string): DesktopMenuCommandItemSpec {
  const item = commandItems(specs).find((spec) => spec.labelId === labelId);
  if (!item) throw new Error(`missing ${labelId}`);
  return item;
}

describe("Go menu", () => {
  it("lists the destinations in the order of the spec", () => {
    expect(commandItems(DESKTOP_GO_MENU).map((item) => item.labelId)).toEqual([
      "titleBar.menu.go.newTask",
      "titleBar.menu.go.search",
      "titleBar.menu.go.needsYou",
      "titleBar.menu.go.automations",
      "titleBar.menu.go.anet",
      "titleBar.menu.go.previousTask",
      "titleBar.menu.go.nextTask",
      "titleBar.menu.go.back",
      "titleBar.menu.go.forward",
    ]);
    for (const item of commandItems([
      ...DESKTOP_GO_MENU,
      ...DESKTOP_VIEW_MENU_COMMANDS,
      ...DESKTOP_HELP_MENU_COMMANDS,
      DESKTOP_APP_SETTINGS_ITEM,
    ])) {
      expect(item.command === "newTask" || isDesktopMenuCommand(item.command), item.labelId).toBe(
        true,
      );
    }
  });

  it("shows the keys of the shortcut table and registers them on macOS", () => {
    const mac = { platform: "darwin" };
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.needsYou"), mac),
    ).toEqual({
      accelerator: "CmdOrCtrl+Shift+t",
    });
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.anet"), mac),
    ).toEqual({
      accelerator: "CmdOrCtrl+Shift+a",
    });
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.automations"), mac),
    ).toEqual({});
    // ia-spec 2.14: Back, Forward, Toggle coding tools and Show introduction show their keys too.
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.back"), mac),
    ).toEqual({ accelerator: "CmdOrCtrl+[" });
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.forward"), mac),
    ).toEqual({ accelerator: "CmdOrCtrl+]" });
    expect(
      resolveDesktopMenuItemAccelerator(
        find(DESKTOP_VIEW_MENU_COMMANDS, "titleBar.menu.view.toggleCodingTools"),
        mac,
      ),
    ).toEqual({ accelerator: "CmdOrCtrl+Shift+u" });
    expect(
      resolveDesktopMenuItemAccelerator(
        find(DESKTOP_HELP_MENU_COMMANDS, "titleBar.menu.help.introduction"),
        mac,
      ),
    ).toEqual({ accelerator: "CmdOrCtrl+Shift+o" });
    expect(
      resolveDesktopMenuItemAccelerator(DESKTOP_APP_SETTINGS_ITEM, mac).accelerator,
    ).toBeTruthy();
  });

  it("only shows window keys on Windows and Linux, so the window handles them", () => {
    const win = { platform: "win32" };
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.anet"), win),
    ).toEqual({
      accelerator: "CmdOrCtrl+Shift+a",
      registerAccelerator: false,
    });
    // New task is registered once, by the File menu.
    expect(
      resolveDesktopMenuItemAccelerator(find(DESKTOP_GO_MENU, "titleBar.menu.go.newTask"), win)
        .registerAccelerator,
    ).toBe(false);
  });

  it("follows custom bindings, including those stored under the old id", () => {
    const item = find(DESKTOP_GO_MENU, "titleBar.menu.go.needsYou");
    expect(
      resolveDesktopMenuItemAccelerator(item, {
        platform: "darwin",
        shortcutBindings: { openTasks: ["CmdOrCtrl+Shift+y"] },
      }),
    ).toEqual({ accelerator: "CmdOrCtrl+Shift+y" });
    expect(
      resolveDesktopMenuItemAccelerator(item, {
        platform: "darwin",
        shortcutBindings: { openNeedsYou: [] },
      }),
    ).toEqual({});
    expect(
      resolveDesktopMenuItemAccelerator(item, {
        platform: "darwin",
        disableShortcutAccelerators: true,
      }),
    ).toEqual({});
  });
});

describe("tray and Dock", () => {
  const labels = {
    needsYou: formatDesktopMenuMessage("en-US", "tray.needsYou", { n: 3 }),
    newTask: formatDesktopMenuMessage("en-US", "tray.newTask"),
    show: formatDesktopMenuMessage("en-US", "tray.menu.openANetOne"),
    quit: formatDesktopMenuMessage("en-US", "tray.menu.quit"),
  };

  it("puts Needs you first in the tray", () => {
    expect(buildDesktopTrayMenuItems(labels)).toEqual([
      { action: "needsYou", label: "Needs you (3)" },
      { action: "newTask", label: "New task" },
      { action: "show", label: "Show ANet One" },
      { separator: true },
      { action: "quit", label: expect.any(String) },
    ]);
    expect(formatDesktopMenuMessage("zh-CN", "tray.needsYou", { n: 0 })).toBe("需要你（0）");
  });

  it("offers Needs you and New task in the Dock", () => {
    expect(
      buildDockMenuItems(labels).map((item) => ("action" in item ? item.action : null)),
    ).toEqual(["needsYou", "newTask"]);
  });

  it("reports the Needs you count to its listeners", () => {
    const seen: number[] = [];
    const dispose = onNeedsYouCountChanged((count) => seen.push(count));
    setNeedsYouCount(2);
    setNeedsYouCount(2);
    setNeedsYouCount(0);
    dispose();
    setNeedsYouCount(5);
    expect(seen).toEqual([2, 0]);
    expect(getNeedsYouCount()).toBe(5);
    setNeedsYouCount(0);
  });
});

describe("taskbar badge", () => {
  it("draws a neutral circle, never the brand red", () => {
    expect(BADGE_CIRCLE_COLOR).toEqual({ red: 0x3d, green: 0x41, blue: 0x46 });
    const pixels = renderTaskbarBadgePixels("", 1);
    // The pixel at the centre is the circle's colour (BGRA).
    const offset = (8 * 16 + 8) * 4;
    expect(Array.from(pixels.slice(offset, offset + 4))).toEqual([0x46, 0x41, 0x3d, 255]);
  });

  it("writes the count in white", () => {
    const pixels = renderTaskbarBadgePixels("8", 2);
    expect(pixels).toHaveLength(32 * 32 * 4);
    let white = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index] === 255 && pixels[index + 1] === 255 && pixels[index + 2] === 255)
        white += 1;
    }
    expect(white).toBeGreaterThan(20);
  });
});

describe("navigation links in the main process", () => {
  it("passes navigation links on and drops malformed ones", () => {
    expect(extractNavigationLink(new URL("anet-one://needs-you"))).toBe("anet-one://needs-you");
    expect(extractNavigationLink(new URL("anet-one://anet/pair"))).toBe("anet-one://anet/pair");
    expect(extractNavigationLink(new URL("anet-one://task"))).toBeNull();
    expect(extractNavigationLink(new URL("anet-one://callback?code=1"))).toBeNull();
  });
});
