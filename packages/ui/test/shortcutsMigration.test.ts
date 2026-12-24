import { describe, expect, it, vi } from "vitest";
import {
  SHORTCUT_COMMANDS,
  migrateShortcutOverrides,
  resolveCommandMenuAccelerator,
} from "@anet-one/shared";
import { resolveEffectiveShortcutBindings } from "@/shortcuts/bindings.js";
import {
  buildShortcutOverridesAfterAppend,
  checkShortcutBindingConflict,
} from "@/shortcuts/conflicts.js";
import {
  resolveAppKeydown,
  runAppMenuCommand,
  type AppKeydownEvent,
} from "@/hooks/useAppKeyboard.js";

/* Keyboard shortcuts (ia-spec 2.13): openTasks became openNeedsYou (⇧⌘T); openANet (⇧⌘A) is new.
   A binding stored under the old id is read as the new one and written back under it. */

const mac = { platform: "MacIntel", userAgent: "Macintosh" };

describe("renamed and new commands", () => {
  it("lists Needs you and Open ANet with their default keys", () => {
    const byId = new Map(SHORTCUT_COMMANDS.map((entry) => [entry.id as string, entry]));
    expect(byId.has("openTasks")).toBe(false);
    expect(byId.get("openNeedsYou")?.defaultBindings).toEqual(["CmdOrCtrl+Shift+t"]);
    expect(byId.get("openANet")?.defaultBindings).toEqual(["CmdOrCtrl+Shift+a"]);
    expect(byId.get("openANet")?.channel).toBe("window");
  });

  it("gives ⇧⌘A to no other command", () => {
    const key = "CmdOrCtrl+Shift+a";
    const owners = SHORTCUT_COMMANDS.filter((entry) => entry.defaultBindings.includes(key));
    expect(owners.map((entry) => entry.id)).toEqual(["openANet"]);
    expect(
      checkShortcutBindingConflict("openANet", key, undefined, { platformInfo: mac }),
    ).toBeNull();
  });
});

describe("migrating stored bindings", () => {
  it("reads a binding stored under openTasks as openNeedsYou", () => {
    const stored = { openTasks: ["CmdOrCtrl+Shift+y"] };
    expect(migrateShortcutOverrides(stored)).toEqual({ openNeedsYou: ["CmdOrCtrl+Shift+y"] });
    expect(resolveEffectiveShortcutBindings(stored, mac).openNeedsYou).toEqual([
      "CmdOrCtrl+Shift+y",
    ]);
    expect(resolveCommandMenuAccelerator("openNeedsYou", stored)).toBe("CmdOrCtrl+Shift+y");
  });

  it("keeps an unassigned command unassigned after the rename", () => {
    expect(resolveEffectiveShortcutBindings({ openTasks: [] }, mac).openNeedsYou).toEqual([]);
    expect(resolveCommandMenuAccelerator("openNeedsYou", { openTasks: [] })).toBeUndefined();
  });

  it("prefers the new id when both are stored, and leaves other bindings alone", () => {
    expect(
      migrateShortcutOverrides({
        openTasks: ["CmdOrCtrl+Shift+y"],
        openNeedsYou: ["CmdOrCtrl+Shift+u"],
        toggleSidebar: ["CmdOrCtrl+e"],
      }),
    ).toEqual({ openNeedsYou: ["CmdOrCtrl+Shift+u"], toggleSidebar: ["CmdOrCtrl+e"] });
    const unchanged = { toggleSidebar: ["CmdOrCtrl+e"] };
    expect(migrateShortcutOverrides(unchanged)).toBe(unchanged);
    expect(migrateShortcutOverrides(undefined)).toBeUndefined();
  });

  it("lets the default of Open ANet yield to a binding the owner gave another command", () => {
    const stored = { switchTheme: ["CmdOrCtrl+Shift+a"] };
    expect(resolveEffectiveShortcutBindings(stored, mac).openANet).toEqual([]);
    expect(resolveCommandMenuAccelerator("openANet", stored)).toBeUndefined();
    expect(resolveCommandMenuAccelerator("openANet", undefined)).toBe("CmdOrCtrl+Shift+a");
  });
});

describe("saving bindings after the rename", () => {
  // ShortcutSettingsSection reads the stored overrides through migrateShortcutOverrides and builds
  // every save from that result, so a save writes the binding under the new id only.
  it("writes a binding stored under openTasks back under openNeedsYou", () => {
    const stored = { openTasks: ["CmdOrCtrl+Shift+y"], toggleSidebar: ["CmdOrCtrl+e"] };
    const afterOtherEdit = buildShortcutOverridesAfterAppend(
      migrateShortcutOverrides(stored),
      "toggleSidebar",
      "CmdOrCtrl+Shift+e",
    );
    expect(afterOtherEdit).toEqual({
      openNeedsYou: ["CmdOrCtrl+Shift+y"],
      toggleSidebar: ["CmdOrCtrl+e", "CmdOrCtrl+Shift+e"],
    });
    const afterOwnEdit = buildShortcutOverridesAfterAppend(
      migrateShortcutOverrides(stored),
      "openNeedsYou",
      "CmdOrCtrl+Shift+n",
    );
    expect(afterOwnEdit.openTasks).toBeUndefined();
    expect(afterOwnEdit.openNeedsYou).toEqual(["CmdOrCtrl+Shift+y", "CmdOrCtrl+Shift+n"]);
  });
});

describe("window keys and menu commands", () => {
  const effective = resolveEffectiveShortcutBindings(undefined, mac);
  function keydown(overrides: Partial<AppKeydownEvent>): AppKeydownEvent {
    return {
      key: "t",
      code: "KeyT",
      metaKey: true,
      ctrlKey: false,
      shiftKey: true,
      altKey: false,
      target: null,
      ...overrides,
    };
  }

  it("runs Needs you and Open ANet from their keys", () => {
    const openNeedsYou = vi.fn();
    const openANet = vi.fn();
    const handlers = { openNeedsYou, openANet };
    const needsYou = resolveAppKeydown(keydown({}), handlers, effective, mac);
    expect(needsYou.prevent).toBe(true);
    needsYou.run?.();
    expect(openNeedsYou).toHaveBeenCalledTimes(1);
    resolveAppKeydown(keydown({ key: "a", code: "KeyA" }), handlers, effective, mac).run?.();
    expect(openANet).toHaveBeenCalledTimes(1);
  });

  it("takes a held key without running it again, so the menu does not run it either", () => {
    const toggleSidebar = vi.fn();
    const held = resolveAppKeydown(
      keydown({ key: "b", code: "KeyB", shiftKey: false, repeat: true }),
      { toggleSidebar },
      effective,
      mac,
    );
    expect(held).toEqual({ prevent: true, run: null });
    const composing = resolveAppKeydown(
      keydown({ key: "k", code: "KeyK", shiftKey: false, isComposing: true }),
      { openCommandCenter: vi.fn() },
      effective,
      mac,
    );
    expect(composing).toEqual({ prevent: true, run: null });
    // Keys of the input method itself (no modifier) are left alone.
    expect(
      resolveAppKeydown(
        keydown({
          key: "Process",
          code: "KeyK",
          metaKey: false,
          shiftKey: false,
          isComposing: true,
        }),
        { openCommandCenter: vi.fn() },
        effective,
        mac,
      ),
    ).toEqual({ prevent: false, run: null });
    expect(toggleSidebar).not.toHaveBeenCalled();
  });

  it("leaves a key alone when its command is not available", () => {
    expect(
      resolveAppKeydown(
        keydown({ key: "[", code: "BracketLeft", shiftKey: false }),
        { navigateBack: null },
        effective,
        mac,
      ),
    ).toEqual({ prevent: false, run: null });
  });

  it("runs menu, tray and Dock commands with the same handlers", () => {
    const openNeedsYou = vi.fn();
    const openAutomations = vi.fn();
    expect(runAppMenuCommand("openNeedsYou", { openNeedsYou })).toBe(true);
    expect(runAppMenuCommand("openAutomations", { openAutomations })).toBe(true);
    expect(runAppMenuCommand("navigateBack", { navigateBack: null })).toBe(false);
    expect(runAppMenuCommand("deleteEverything", { openNeedsYou })).toBe(false);
    expect(openNeedsYou).toHaveBeenCalledTimes(1);
    expect(openAutomations).toHaveBeenCalledTimes(1);
  });
});
