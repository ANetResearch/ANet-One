import { describe, expect, it } from "vitest";
import { createSettingsPageConfig } from "@/settings/settingsPageConfig.js";

describe("Settings > Shares", () => {
  it("is hidden when the distribution configures no share service", () => {
    const { settingsSections } = createSettingsPageConfig({ isDesktop: true });
    expect(settingsSections.map((section) => section.id)).not.toContain("shares");
  });

  it("is listed when a share service is configured", () => {
    const { settingsSections } = createSettingsPageConfig({
      isDesktop: true,
      conversationShareAvailable: true,
    });
    expect(settingsSections.map((section) => section.id)).toContain("shares");
  });
});
