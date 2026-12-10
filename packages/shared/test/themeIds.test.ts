import { describe, expect, it } from "vitest";
import { ANET_DARK_THEME_ID, ANET_LIGHT_THEME_ID, migrateLegacyThemeId } from "../src/theme-ids";

/* 4.2.0 与 4.3.0 保存的内置主题标识在读取时映射到当前标识，其他值原样交还调用方。 */

describe("migrateLegacyThemeId", () => {
  it("maps the identifiers stored by 4.2.0 and 4.3.0 to the current identifiers", () => {
    expect(migrateLegacyThemeId("zai-light")).toBe(ANET_LIGHT_THEME_ID);
    expect(migrateLegacyThemeId("zai-dark")).toBe(ANET_DARK_THEME_ID);
    expect(ANET_LIGHT_THEME_ID).toBe("anet-light");
    expect(ANET_DARK_THEME_ID).toBe("anet-dark");
  });

  it("returns current identifiers and the plain preferences unchanged", () => {
    for (const value of ["anet-light", "anet-dark", "light", "dark", "system"]) {
      expect(migrateLegacyThemeId(value)).toBe(value);
    }
  });

  it("returns unknown values unchanged so that each reader keeps its own fallback", () => {
    for (const value of ["", "solarized", "ZAI-DARK", " zai-dark", "constructor", "__proto__"]) {
      expect(migrateLegacyThemeId(value)).toBe(value);
    }
    expect(migrateLegacyThemeId(null)).toBeNull();
    expect(migrateLegacyThemeId(undefined)).toBeUndefined();
  });
});
