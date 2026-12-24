import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import {
  TID_SETTINGS_BACK_BUTTON,
  TID_SETTINGS_PAGE,
  TID_SETTINGS_SECTION_NAV,
  TID_SIDE_PANE_TOGGLE,
  TID_TASK_SETTINGS_BUTTON,
  TID_TERMINAL_TOGGLE,
  testId,
} from "@anet-one/shared/test-ids";
import { clearAppData, clickTestIdByDom, pinE2ELocale } from "#e2e/helpers/desktop-app";
import { prepareV4ConversationE2E } from "#e2e/helpers/v4-conversation";

// MODE-01/02/03: only the application's interface and a local PTY; no model request.
describe("Coding tools (Advanced features) M1", () => {
  before(async () => {
    await prepareV4ConversationE2E({ skipProvider: true });
    // 用例按中文可见文案操作，不能依赖上一个 worker 或系统的默认语言。
    await pinE2ELocale("zh-CN");
    await switchMode("coding");
  });

  after(async () => {
    await browser.electron.restoreAllMocks();
    await clearAppData();
  });

  it("MODE-01 Coding tools: the Settings switch and ⇧⌘U write one stored value, kept on reload", async () => {
    // ia-spec 2.10: Settings > Advanced features > Coding tools replaces the interface mode.
    await switchMode("office");
    await switchMode("coding");
    await switchMode("coding");
    await browser.refresh();
    await $(`[data-testid="${TID_TASK_SETTINGS_BUTTON}"]`).waitForDisplayed({ timeout: 30000 });
    await waitForMode("coding");
    expect(await $(`[data-testid="${TID_TERMINAL_TOGGLE}"]`).isExisting()).toBe(true);

    const openIntroduction = async () => {
      await browser.keys([process.platform === "darwin" ? "Meta" : "Control", "Shift", "o"]);
      await $('[data-testid="onboarding-page"]').waitForDisplayed();
    };
    // Closing the introduction without Continue keeps the switches.
    await openIntroduction();
    await browser.keys("Escape");
    await $('[data-testid="onboarding-page"]').waitForExist({ reverse: true });
    await waitForMode("coding");

    const toggleByShortcut = () =>
      browser.keys([process.platform === "darwin" ? "Meta" : "Control", "Shift", "u"]);
    // ⇧⌘U (menu "Toggle coding tools") flips Coding tools outside the introduction.
    await toggleByShortcut();
    await waitForMode("office");
    await toggleByShortcut();
    await waitForMode("coding");
  });

  it("MODE-02/03 隐藏新建入口，保留已打开审查、终端和 PTY", async () => {
    await switchMode("office");
    await clickTestIdByDom(TID_SIDE_PANE_TOGGLE);
    await $('[data-side-pane-open-tab-item="browser"]').waitForDisplayed();
    expect(await $('[data-side-pane-open-tab-item="review"]').isExisting()).toBe(false);
    expect(await $('[data-side-pane-open-tab-item="terminal"]').isExisting()).toBe(false);
    expect(await $(`[data-testid="${TID_TERMINAL_TOGGLE}"]`).isExisting()).toBe(false);

    await switchMode("coding");
    await $('[data-side-pane-open-tab-item="review"]').click();
    await $('[data-side-pane-tab-id="git"]').waitForDisplayed();
    await $("[data-side-pane-add-tab-trigger]").click();
    await $('[data-state="active"] [data-side-pane-open-tab-item="terminal"]').click();
    await $('[data-side-pane-tab-id^="terminal:"]').waitForDisplayed();
    await clickTestIdByDom(TID_TERMINAL_TOGGLE);
    await browser.waitUntil(async () => (await terminalHeight()) > 50);
    const before = await readTabs();
    const terminalId = before.find((tab) => tab.id.startsWith("terminal:"))!.id;

    await switchMode("office");
    expect(await readTabs()).toEqual(before);
    expect(await terminalHeight()).toBeGreaterThan(50);
    expect(await $(`[data-testid="${TID_TERMINAL_TOGGLE}"]`).isExisting()).toBe(false);
    expect(await $('button[aria-label="新建终端"]').isExisting()).toBe(false);
    await $("[data-side-pane-add-tab-trigger]").click();
    expect(
      await $('[data-state="active"] [data-side-pane-open-tab-item="terminal"]').isExisting(),
    ).toBe(false);
    expect(await visibleTexts('[role="menuitem"]')).not.toContain("审查");
    await $(`[data-side-pane-tab-id="${terminalId}"]`).click();

    const terminalInput = $("[data-workspace-side-frame] .xterm-helper-textarea");
    await terminalInput.waitForExist();
    // 冷启动时 textarea 先于 terminal.create 完成出现；等 shell 提示符后再输入，避免命令被丢弃。
    await browser.waitUntil(async () =>
      browser.execute(() =>
        [...document.querySelectorAll("[data-workspace-side-frame] .xterm-rows > div")].some(
          (row) => /[%$#>]\s*$/.test(row.textContent ?? ""),
        ),
      ),
    );
    // xterm 的输入 textarea 位于负 z-index，不能作为真实点击目标；点击可见终端后校验焦点。
    await $("[data-workspace-side-frame] .xterm-screen").click();
    await browser.waitUntil(async () => terminalInput.isFocused());
    await browser.keys("printf 'MODE_%s\\n' PTY_ALIVE");
    await browser.keys("Enter");
    try {
      await browser.waitUntil(async () =>
        browser.execute(() =>
          [...document.querySelectorAll("[data-workspace-side-frame] .xterm-rows > div")].some(
            (row) => row.textContent?.trim() === "MODE_PTY_ALIVE",
          ),
        ),
      );
    } finally {
      const artifactDir = join(process.cwd(), ".e2e-artifacts", "general-coding-mode");
      await mkdir(artifactDir, { recursive: true });
      await browser.saveScreenshot(join(artifactDir, "general-mode-pty.png"));
    }

    await browser.execute(() =>
      document.querySelector<HTMLElement>('[data-side-pane-tab-id="git"]')!.click(),
    );
    await browser.waitUntil(
      async () => (await readTabs()).find((tab) => tab.id === "git")?.active === true,
    );
    await switchMode("coding");
    await switchMode("office");
    expect((await readTabs()).find((tab) => tab.id === "git")?.active).toBe(true);
    expect((await readTabs()).map((tab) => tab.id)).toContain(terminalId);

    await browser.execute((id) => {
      const tab = [...document.querySelectorAll<HTMLElement>("[data-side-pane-tab-id]")].find(
        (item) => item.dataset.sidePaneTabId === id,
      );
      tab?.querySelector<HTMLButtonElement>("button")?.click();
    }, terminalId);
    await browser.waitUntil(async () => !(await readTabs()).some((tab) => tab.id === terminalId));
    expect((await readTabs()).find((tab) => tab.id === "git")?.active).toBe(true);
  });
});

/** Sets Coding tools in Settings > Advanced features ("office": off, "coding": on). */
async function switchMode(mode: "office" | "coding") {
  await clickTestIdByDom(TID_TASK_SETTINGS_BUTTON);
  await $(`[data-testid="${TID_SETTINGS_PAGE}"]`).waitForDisplayed();
  await clickTestIdByDom(testId(TID_SETTINGS_SECTION_NAV, "advancedFeatures"));
  const codingTools = $('[data-testid="advanced-features-switch-codingTools"]');
  await codingTools.waitForDisplayed();
  await browser.waitUntil(async () => (await codingTools.getAttribute("disabled")) === null);
  const on = (await codingTools.getAttribute("aria-checked")) === "true";
  if (on !== (mode === "coding")) await codingTools.click();
  await waitForMode(mode);
  await clickTestIdByDom(TID_SETTINGS_BACK_BUTTON);
  await $(`[data-testid="${TID_SETTINGS_PAGE}"]`).waitForExist({ reverse: true });
}

/**
 * Coding tools as the window copies the stored switches into local storage
 * (`anet-one-advanced-features`); the old interface-mode key is removed once they are stored.
 */
async function waitForMode(mode: "office" | "coding") {
  await browser.waitUntil(async () =>
    browser.execute((expected) => {
      try {
        const copy = JSON.parse(localStorage.getItem("anet-one-advanced-features") ?? "null");
        return copy?.codingTools === expected;
      } catch {
        return false;
      }
    }, mode === "coding"),
  );
}

async function readTabs() {
  return browser.execute(() =>
    [...document.querySelectorAll<HTMLElement>("[data-side-pane-tab-id]")].map((tab) => ({
      id: tab.dataset.sidePaneTabId!,
      active: tab.dataset.state === "active",
    })),
  );
}

async function terminalHeight() {
  return browser.execute(
    () =>
      document.querySelector("[data-workspace-terminal-frame]")?.getBoundingClientRect().height ??
      0,
  );
}

async function visibleTexts(selector: string) {
  return browser.execute(
    (query) =>
      [...document.querySelectorAll<HTMLElement>(query)]
        .filter((item) => item.getBoundingClientRect().width > 0)
        .map((item) => item.textContent?.trim()),
    selector,
  );
}
