// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  WEB_REMOTE_CONTROL_DEFAULT_THEME,
  resolveWebRemoteControlInitialTheme,
  seedWebRemoteControlThemePreference,
} from "../src/web-remote-control/adapters/webRemoteControlThemeSeed";

/*
 * Web 远控、分享页和首屏脚本读取的主题可能来自 4.2.0 / 4.3.0：本机存储里的旧标识，或旧版本
 * 桌面端带来的主题种子。读取时映射到当前标识；未知值按原有默认值兜底。
 */

const STORAGE_KEY = "anet-one-theme";
const LEGACY_LIGHT = "zai-light";
const LEGACY_DARK = "zai-dark";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("data-anet-one-bootstrap-theme");
});

describe("web theme seed", () => {
  it("maps a legacy identifier stored on this device", () => {
    expect(resolveWebRemoteControlInitialTheme({ storedTheme: LEGACY_LIGHT })).toBe("anet-light");
    expect(resolveWebRemoteControlInitialTheme({ storedTheme: LEGACY_DARK })).toBe("anet-dark");
  });

  it("maps a legacy identifier received from another installation", () => {
    expect(resolveWebRemoteControlInitialTheme({ storedTheme: null, qrTheme: LEGACY_LIGHT })).toBe(
      "anet-light",
    );
  });

  it("falls back to the page default for an unknown identifier, as before", () => {
    expect(resolveWebRemoteControlInitialTheme({ storedTheme: "solarized" })).toBe(
      WEB_REMOTE_CONTROL_DEFAULT_THEME,
    );
    expect(
      resolveWebRemoteControlInitialTheme({ storedTheme: "solarized", defaultTheme: "anet-light" }),
    ).toBe("anet-light");
    expect(WEB_REMOTE_CONTROL_DEFAULT_THEME).toBe("anet-dark");
  });

  it("writes the current identifier when it seeds the preference", () => {
    seedWebRemoteControlThemePreference(LEGACY_LIGHT);
    expect(localStorage.getItem(STORAGE_KEY)).toBe("anet-light");
  });
});

describe("first-paint script in index.html", () => {
  const html = readFileSync(resolve(__dirname, "../index.html"), "utf8");
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "";

  function runFirstPaintScript() {
    // jsdom 没有 matchMedia；这里只覆盖非 system 的存储值。
    new Function(script)();
    return document.documentElement.getAttribute("data-anet-one-bootstrap-theme");
  }

  it("treats legacy and current dark identifiers as dark", () => {
    expect(script).toContain(STORAGE_KEY);
    for (const value of [LEGACY_DARK, "anet-dark", "dark"]) {
      document.documentElement.className = "";
      localStorage.setItem(STORAGE_KEY, value);
      expect(runFirstPaintScript()).toBe("dark");
      expect(document.documentElement.classList.contains("dark")).toBe(true);
    }
  });

  it("treats legacy and current light identifiers and unknown values as light", () => {
    for (const value of [LEGACY_LIGHT, "anet-light", "light", "solarized"]) {
      document.documentElement.className = "";
      localStorage.setItem(STORAGE_KEY, value);
      expect(runFirstPaintScript()).toBe("light");
      expect(document.documentElement.classList.contains("dark")).toBe(false);
    }
  });

  it("uses the dark built-in theme when nothing is stored", () => {
    expect(runFirstPaintScript()).toBe("dark");
  });
});
