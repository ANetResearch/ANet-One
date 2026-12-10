import { describe, expect, it } from "vitest";
import { resolveModelProviderDetailView } from "@/settings/model-provider-section/detailView.js";

/* 首次启动没有任何供应商时，设置页曾把“未选中供应商”当作加载中，转圈不止（4.3.0）。 */
describe("Settings > Model providers > detail pane", () => {
  const base = {
    viewReady: true,
    providerCount: 0,
    templatePickerOpen: false,
    hasSelectedProvider: false,
  };

  it("lists presets and the custom entry once local configuration is read and no provider exists", () => {
    expect(resolveModelProviderDetailView(base)).toBe("first-run-picker");
  });

  it("shows loading only while local configuration is being read", () => {
    expect(resolveModelProviderDetailView({ ...base, viewReady: false })).toBe("loading");
  });

  it("shows the selected provider when providers exist", () => {
    expect(
      resolveModelProviderDetailView({ ...base, providerCount: 2, hasSelectedProvider: true }),
    ).toBe("provider");
    // 选中项在下一次渲染才落定；这一帧短暂显示加载。
    expect(resolveModelProviderDetailView({ ...base, providerCount: 2 })).toBe("loading");
  });

  it("shows the template picker when the user adds a provider", () => {
    expect(
      resolveModelProviderDetailView({
        ...base,
        providerCount: 1,
        hasSelectedProvider: true,
        templatePickerOpen: true,
      }),
    ).toBe("template-picker");
    expect(resolveModelProviderDetailView({ ...base, templatePickerOpen: true })).toBe(
      "template-picker",
    );
  });
});
