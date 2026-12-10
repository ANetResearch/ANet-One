// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { BroadcastMessage, IBroadcastService } from "@anet-one/services";
import { createANetOneStore } from "@/store/index.js";
import {
  applyTheme,
  normalizeThemePreference,
  resolveTheme,
  useTheme,
  type Theme,
} from "@/useTheme.js";

/*
 * 4.2.0 与 4.3.0 把内置主题写成早期标识。读取本地存储、跨窗口广播时要映射到 anet-light /
 * anet-dark，下一次普通写入写回新标识；未知值保持原有兜底。
 */

const STORAGE_KEY = "anet-one-theme";
const LEGACY_LIGHT = "zai-light";
const LEGACY_DARK = "zai-dark";

function createBroadcastStub() {
  const listeners: Array<(message: BroadcastMessage) => void> = [];
  const sent: BroadcastMessage[] = [];
  const service = {
    send: async (message: BroadcastMessage) => {
      sent.push(message);
    },
    onMessage: (listener: (message: BroadcastMessage) => void) => {
      listeners.push(listener);
      return { dispose: () => {} };
    },
  } as unknown as IBroadcastService;
  return {
    service,
    sent,
    deliver(message: BroadcastMessage) {
      for (const listener of listeners) listener(message);
    },
  };
}

function rootClasses(): string[] {
  return [...document.documentElement.classList].sort();
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});

describe("theme preference normalization", () => {
  it("maps legacy identifiers to the current built-in themes", () => {
    expect(normalizeThemePreference(LEGACY_LIGHT as Theme)).toBe("anet-light");
    expect(normalizeThemePreference(LEGACY_DARK as Theme)).toBe("anet-dark");
    expect(normalizeThemePreference("light")).toBe("anet-light");
    expect(normalizeThemePreference("dark")).toBe("anet-dark");
    expect(normalizeThemePreference("system")).toBe("system");
  });

  it("resolves legacy identifiers to the same appearance as before", () => {
    expect(resolveTheme(LEGACY_DARK as Theme)).toBe("dark");
    expect(resolveTheme(LEGACY_LIGHT as Theme)).toBe("light");
    expect(resolveTheme("anet-dark")).toBe("dark");
    expect(resolveTheme("anet-light")).toBe("light");
  });

  it("applies the current theme class for a legacy identifier", () => {
    applyTheme(LEGACY_DARK as Theme);
    expect(rootClasses()).toEqual(["dark", "theme-anet-dark"]);
    applyTheme(LEGACY_LIGHT as Theme);
    expect(rootClasses()).toEqual(["theme-anet-light"]);
  });

  it("passes unknown identifiers through unchanged, as before", () => {
    expect(normalizeThemePreference("solarized" as Theme)).toBe("solarized");
    expect(resolveTheme("solarized" as Theme)).toBe("light");
  });
});

describe("application store", () => {
  it("reads a legacy identifier from local storage as the current theme", () => {
    localStorage.setItem(STORAGE_KEY, LEGACY_DARK);
    const store = createANetOneStore(createBroadcastStub().service);
    expect(store.getState().theme).toBe("anet-dark");
    expect(rootClasses()).toContain("theme-anet-dark");
    expect(rootClasses()).toContain("dark");
  });

  it("writes the current identifier at the next ordinary write", () => {
    localStorage.setItem(STORAGE_KEY, LEGACY_LIGHT);
    const store = createANetOneStore(createBroadcastStub().service);
    expect(store.getState().theme).toBe("anet-light");
    expect(localStorage.getItem(STORAGE_KEY)).toBe(LEGACY_LIGHT);

    store.getState().setTheme(store.getState().theme);
    expect(localStorage.getItem(STORAGE_KEY)).toBe("anet-light");

    store.getState().setTheme(LEGACY_DARK as Theme);
    expect(store.getState().theme).toBe("anet-dark");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("anet-dark");
  });

  it("maps a legacy identifier broadcast by another window", () => {
    localStorage.setItem(STORAGE_KEY, "anet-dark");
    const broadcast = createBroadcastStub();
    const store = createANetOneStore(broadcast.service);

    broadcast.deliver({ channel: "state:theme", payload: LEGACY_LIGHT });
    expect(store.getState().theme).toBe("anet-light");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("anet-light");
    expect(rootClasses()).toContain("theme-anet-light");
    expect(rootClasses()).not.toContain("dark");
  });

  it("broadcasts only current identifiers", async () => {
    localStorage.setItem(STORAGE_KEY, LEGACY_DARK);
    const broadcast = createBroadcastStub();
    const store = createANetOneStore(broadcast.service);

    store.getState().setTheme(LEGACY_LIGHT as Theme);
    await Promise.resolve();
    const themeMessages = broadcast.sent.filter((message) => message.channel === "state:theme");
    expect(themeMessages.map((message) => message.payload)).toEqual(["anet-light"]);
  });

  it("keeps the default when nothing is stored", () => {
    const store = createANetOneStore(createBroadcastStub().service);
    expect(store.getState().theme).toBe("anet-dark");
  });
});

describe("useTheme hook", () => {
  let container: HTMLDivElement;
  let root: Root;
  let current: ReturnType<typeof useTheme> | null = null;

  function Probe() {
    current = useTheme();
    return null;
  }

  function render() {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() => {
      root.render(createElement(Probe));
    });
  }

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    current = null;
  });

  it("reads a legacy identifier and writes the current one on the next change", () => {
    localStorage.setItem(STORAGE_KEY, LEGACY_LIGHT);
    render();
    expect(current?.theme).toBe("anet-light");
    expect(rootClasses()).toEqual(["theme-anet-light"]);

    act(() => current?.setTheme("anet-dark"));
    expect(localStorage.getItem(STORAGE_KEY)).toBe("anet-dark");
    expect(rootClasses()).toEqual(["dark", "theme-anet-dark"]);
  });

  it("falls back to the dark built-in theme for an unknown identifier, as before", () => {
    localStorage.setItem(STORAGE_KEY, "solarized");
    render();
    expect(current?.theme).toBe("anet-dark");
  });
});
