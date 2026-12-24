import { join } from "node:path";
import { TID_AUTOMATIONS_OPEN, TID_TASK_NEW_BUTTON } from "@anet-one/shared/test-ids";
import { prepareV4ConversationE2E } from "#e2e/helpers/v4-conversation";

describe("桌面侧栏主导航", () => {
  before(async () => {
    await prepareV4ConversationE2E({ skipProvider: true });
  });

  it("SNAV01：桌面保留自动化和插件市场入口及导航", async () => {
    for (const theme of ["anet-light", "anet-dark"]) {
      for (const locale of ["zh-CN", "en-US"]) {
        await browser.execute(
          (theme, locale) => {
            const actions = (
              window as typeof window & {
                __testActions?: {
                  setTheme(value: string): void;
                  setLocale(value: string): void;
                };
              }
            ).__testActions;
            if (!actions) throw new Error("缺少界面测试入口");
            actions.setTheme(theme);
            actions.setLocale(locale);
          },
          theme,
          locale,
        );
        const navigation = $('[data-testid="sidebar-primary-navigation"]');
        await navigation.waitForDisplayed();
        // ia-spec 2.2: Automations sits with ANet below the task list; the plugin store has no
        // sidebar entry (Settings > Plugins > Browse plugins).
        const destinations = $('[data-testid="sidebar-destinations"]');
        const automation = destinations.$(`[data-testid="${TID_AUTOMATIONS_OPEN}"]`);
        await automation.waitForDisplayed();
        expect(await $('[data-testid="plugin-store-sidebar-open"]').isExisting()).toBe(false);
        expect(await navigation.$(`[data-testid="${TID_TASK_NEW_BUTTON}"]`).isDisplayed()).toBe(
          true,
        );
        // The first round opens Automations; later rounds find it open already.
        if ((await automation.getAttribute("aria-pressed")) !== "true") await automation.click();
        await browser.waitUntil(
          async () => (await automation.getAttribute("aria-pressed")) === "true",
        );
        await browser.saveScreenshot(
          join(process.env.ANET_ONE_E2E_ARTIFACT_DIR!, `sidebar-navigation-${theme}-${locale}.png`),
        );
      }
    }
  });
});
