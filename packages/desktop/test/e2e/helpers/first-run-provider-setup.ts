import {
  TID_SETTINGS_BACK_BUTTON,
  TID_SETTINGS_PAGE,
  testId,
  TID_SETTINGS_SECTION_NAV,
} from "@anet-one/shared/test-ids";
import {
  clickTestIdByDom,
  waitForDefaultWorkspaceReady,
  waitForTestIdByDom,
} from "./desktop-app.js";

/**
 * 首次启动没有可用模型服务时，Root 在工作区之上打开设置页的“模型服务”分区。
 * 断言该分区已打开，然后返回工作区，供空 provider 冷启动用例继续验证工作区行为。
 */
export async function expectFirstRunProviderSettingsThenReturn(timeout = 30_000): Promise<void> {
  await browser.waitUntil(
    async () => {
      // 职业引导在全新 HOME 下自动展示且整页替换主界面；关闭后设置页才可见。
      if (await $('[data-testid="onboarding-page"]').isDisplayed()) {
        await browser.keys("Escape");
        return false;
      }
      return browser.execute(
        (pageTestId) =>
          document
            .querySelector<HTMLElement>(`[data-testid="${pageTestId}"]`)
            ?.getAttribute("data-active-section") === "modelProvider",
        TID_SETTINGS_PAGE,
      );
    },
    {
      timeout,
      interval: 250,
      timeoutMsg: "空 provider 冷启动后没有打开设置页的模型服务分区",
    },
  );
  await waitForTestIdByDom(testId(TID_SETTINGS_SECTION_NAV, "modelProvider"), {
    timeout: 15_000,
    timeoutMsg: "首次启动设置页缺少模型服务导航项",
  });
  await clickTestIdByDom(TID_SETTINGS_BACK_BUTTON, {
    timeout: 15_000,
    timeoutMsg: "首次启动设置页没有返回工作区的入口",
  });
  await waitForDefaultWorkspaceReady(timeout);
}
