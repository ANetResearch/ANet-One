import { describe, expect, it } from "vitest";
import type {
  ANetComponentActionResult,
  ANetComponentStatus,
  ANetComponentsActivity,
} from "@anet-one/services";
import {
  availabilityMessageOf,
  componentRowOf,
  resultViewOf,
  stepViewOf,
} from "@/anet-components/domain/components.js";
import {
  ANET_COMPONENTS_NOTICE_RECENT_MS,
  noticePlanOf,
  shouldAnnounceFinished,
} from "@/anet-components/domain/notice.js";
import enUS from "@/i18n/locales/en-US.js";
import esES from "@/i18n/locales/es-ES.js";
import hiIN from "@/i18n/locales/hi-IN.js";
import idID from "@/i18n/locales/id-ID.js";
import jaJP from "@/i18n/locales/ja-JP.js";
import koKR from "@/i18n/locales/ko-KR.js";
import ptBR from "@/i18n/locales/pt-BR.js";
import ruRU from "@/i18n/locales/ru-RU.js";
import trTR from "@/i18n/locales/tr-TR.js";
import zhCN from "@/i18n/locales/zh-CN.js";

/* 「组件」分区与首次启动提示的界面逻辑（specs/anet-components.md）：每行的状态、形状与操作，
   操作结果，提示的轮询与内容，以及十种界面语言的文案齐全。 */

function status(overrides: Partial<ANetComponentStatus> = {}): ANetComponentStatus {
  return {
    id: "anet",
    kind: "binary",
    supported: true,
    carriedVersion: "0.3.9",
    location: "/home/owner/.local/bin/anet",
    installed: true,
    installedVersion: "0.3.9",
    comparison: "same",
    matchesCarried: true,
    running: true,
    heldBack: false,
    ...overrides,
  };
}

describe("component rows", () => {
  it("maps each state to a shape, words and the actions that make sense", () => {
    expect(componentRowOf(status())).toMatchObject({
      state: "up-to-date",
      shape: "current",
      primary: null,
      repair: true,
      uninstall: true,
    });
    expect(
      componentRowOf(status({ installed: false, installedVersion: null, comparison: null })),
    ).toMatchObject({
      state: "not-installed",
      shape: "absent",
      primary: { action: "install", label: "install" },
      repair: false,
      uninstall: false,
    });
    expect(
      componentRowOf(status({ installedVersion: "0.3.8", comparison: "older" })),
    ).toMatchObject({ state: "update-available", primary: { label: "update" }, uninstall: true });
    expect(
      componentRowOf(status({ installedVersion: "0.4.0", comparison: "newer" })),
    ).toMatchObject({ state: "newer-installed", primary: null, repair: false, uninstall: true });
    expect(componentRowOf(status({ comparison: "unknown", installedVersion: null }))).toMatchObject(
      {
        state: "version-unknown",
        repair: true,
      },
    );
    expect(componentRowOf(status({ matchesCarried: false }))).toMatchObject({
      state: "files-differ",
      shape: "attention",
      repair: true,
    });
    expect(
      componentRowOf(status({ carriedVersion: null, comparison: null, matchesCarried: null })),
    ).toMatchObject({ state: "installed", primary: null, repair: false, uninstall: true });
    expect(
      componentRowOf(
        status({
          carriedVersion: null,
          installed: false,
          installedVersion: null,
          comparison: null,
        }),
      ),
    ).toMatchObject({ state: "not-carried", primary: null, uninstall: false });
    expect(
      componentRowOf(status({ id: "anet-local", kind: "app", supported: false, location: null })),
    ).toMatchObject({ state: "unsupported", name: "ANet Local", primary: null, uninstall: false });
  });

  it("explains a build without components", () => {
    expect(availabilityMessageOf("available")).toBeNull();
    expect(availabilityMessageOf("not-included")).toBe("notIncluded");
    expect(availabilityMessageOf("unsupported")).toBe("unsupported");
    expect(availabilityMessageOf("invalid")).toBe("invalid");
  });

  it("summarises results by the step that decided them", () => {
    const failed: ANetComponentActionResult = {
      id: "anet",
      action: "install",
      outcome: "failed",
      steps: [
        { step: "check", outcome: "done", code: "older-version", detail: "0.3.8" },
        { step: "prepare-target", outcome: "failed", code: "not-writable", detail: "/x" },
      ],
    };
    expect(resultViewOf(failed)).toMatchObject({
      messageKey: "anetComponents.result.failed",
      tone: "failure",
      keyStep: { step: "prepare-target", codeKey: "anetComponents.code.not-writable" },
    });
    expect(
      resultViewOf({
        ...failed,
        outcome: "unchanged",
        steps: [{ step: "check", outcome: "skipped", code: "newer-version", detail: "0.4.0" }],
      }),
    ).toMatchObject({ messageKey: "anetComponents.result.unchanged", keyStep: { step: "check" } });
    expect(resultViewOf({ ...failed, action: "uninstall", outcome: "done" }).messageKey).toBe(
      "anetComponents.result.uninstalled",
    );
    expect(resultViewOf({ ...failed, outcome: "busy", steps: [] }).messageKey).toBe(
      "anetComponents.result.busy",
    );
    expect(
      stepViewOf({ step: "replace", outcome: "failed", code: "EXDEV", detail: null }),
    ).toMatchObject({ codeKey: null, rawCode: "EXDEV" });
  });
});

describe("first launch notice", () => {
  const activity = (overrides: Partial<ANetComponentsActivity> = {}): ANetComponentsActivity => ({
    trigger: "automatic",
    state: "running",
    startedAt: 1_000,
    finishedAt: null,
    items: [
      { id: "anet", action: "install", fromVersion: null, toVersion: "0.3.9", state: "done" },
      {
        id: "anet-local",
        action: "install",
        fromVersion: null,
        toVersion: "0.5.0",
        state: "running",
      },
      {
        id: "anet-inbox",
        action: "install",
        fromVersion: null,
        toVersion: "0.1.0",
        state: "pending",
      },
    ],
    ...overrides,
  });

  it("polls while the automatic run is pending or running, and only then", () => {
    expect(noticePlanOf({ pending: true, activity: null })).toEqual({ poll: true, view: null });
    expect(noticePlanOf({ pending: false, activity: null })).toEqual({ poll: false, view: null });
    expect(
      noticePlanOf({ pending: false, activity: activity({ trigger: "owner" }) }).view,
    ).toBeNull();
    expect(noticePlanOf({ pending: false, activity: activity() })).toEqual({
      poll: true,
      view: {
        phase: "running",
        items: ["anet 0.3.9", "ANet Local 0.5.0", "ANet Inbox 0.1.0"],
        finished: 1,
        total: 3,
        failed: 0,
        startedAt: 1_000,
        finishedAt: null,
      },
    });
  });

  it("announces a finished run once, if it was seen running or ended recently", () => {
    const finished = noticePlanOf({
      pending: false,
      activity: activity({
        state: "finished",
        finishedAt: 50_000,
        items: activity().items.map((item, index) => ({
          ...item,
          state: index === 2 ? "failed" : "done",
        })),
      }),
    });
    expect(finished.poll).toBe(false);
    expect(finished.view).toMatchObject({ phase: "finished", finished: 3, failed: 1 });
    const view = finished.view!;
    expect(shouldAnnounceFinished(view, true, 10_000_000)).toBe(true);
    expect(shouldAnnounceFinished(view, false, 50_000 + ANET_COMPONENTS_NOTICE_RECENT_MS)).toBe(
      true,
    );
    expect(shouldAnnounceFinished(view, false, 50_001 + ANET_COMPONENTS_NOTICE_RECENT_MS)).toBe(
      false,
    );
  });
});

describe("component copy", () => {
  it("has every string in all ten interface languages, with the same placeholders", () => {
    const keys = Object.keys(enUS).filter((key) => key.startsWith("anetComponents."));
    expect(keys.length).toBeGreaterThan(90);
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [name, messages] of Object.entries({
      esES,
      hiIN,
      idID,
      jaJP,
      koKR,
      ptBR,
      ruRU,
      trTR,
      zhCN,
    })) {
      const own = Object.keys(messages).filter((key) => key.startsWith("anetComponents."));
      expect(own.sort(), name).toEqual([...keys].sort());
      for (const key of keys) {
        expect(placeholders(messages[key]!), `${name} ${key}`).toEqual(placeholders(enUS[key]!));
        expect(messages[key], `${name} ${key}`).not.toMatch(/!/);
      }
    }
    for (const key of keys) expect(enUS[key], key).not.toMatch(/!/);
  });
});
