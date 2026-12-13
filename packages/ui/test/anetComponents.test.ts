import { describe, expect, it } from "vitest";
import type {
  ANetComponentActionResult,
  ANetComponentStatus,
  ANetComponentsActivity,
  ANetCoreStatus,
} from "@anet-one/services";
import {
  availabilityMessageOf,
  componentRowOf,
  coreResultViewOf,
  coreViewOf,
  resultViewOf,
  stepViewOf,
  uninstallMessageKeyOf,
} from "@/anet-components/domain/components.js";
import {
  ANET_COMPONENTS_NOTICE_RECENT_MS,
  noticeMessagesOf,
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
      componentRowOf(status({ id: "anet-inbox", kind: "app", supported: false, location: null })),
    ).toMatchObject({ state: "unsupported", name: "ANet Inbox", primary: null, uninstall: false });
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
    // anet 0.4.0 converts its data: the space check and the note have their own words.
    expect(
      stepViewOf({
        step: "check-space",
        outcome: "failed",
        code: "insufficient-space",
        detail: null,
      }),
    ).toMatchObject({ codeKey: "anetComponents.code.insufficient-space" });
    expect(
      stepViewOf({ step: "check-space", outcome: "done", code: "converts-data", detail: null }),
    ).toMatchObject({ codeKey: "anetComponents.code.converts-data" });
  });

  it("describes the uninstallation of anet on Windows with its own folders", () => {
    const windows = status({
      id: "anet",
      location: "C:\\Users\\owner\\AppData\\Local\\Programs\\anet\\anet.exe",
    });
    expect(uninstallMessageKeyOf(windows)).toBe("anetComponents.uninstall.anet.windows");
    expect(
      uninstallMessageKeyOf(status({ id: "anet", location: "/home/owner/.local/bin/anet" })),
    ).toBe("anetComponents.uninstall.anet");
    expect(
      uninstallMessageKeyOf(
        status({ id: "anet-inbox", location: "/home/owner/.local/bin/anet-inbox" }),
      ),
    ).toBe("anetComponents.uninstall.anet-inbox");
    expect(enUS["anetComponents.uninstall.anet.windows"]).not.toMatch(/ANet Inbox|local core/);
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
        action: "setup",
        fromVersion: "0.2.3",
        toVersion: "0.3.0",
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
        // 本机核心的设置不作为一个应用列出。
        items: ["anet 0.3.9", "ANet Inbox 0.1.0"],
        core: "running",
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

describe("local core", () => {
  const core = (overrides: Partial<ANetCoreStatus> = {}): ANetCoreStatus => ({
    state: "running",
    version: "0.3.0",
    carriedVersion: "0.3.0",
    location: "/Applications/ANet One.app/Contents/Resources/anet-components/ANet Local.app",
    mode: "background",
    keepRunning: true,
    standalone: null,
    permissions: [],
    failure: null,
    lastRun: null,
    backup: null,
    restored: false,
    ...overrides,
  });

  it("offers only the actions that make sense in each state", () => {
    const views = (
      [
        "running",
        "needs-permission",
        "starting",
        "failed",
        "stopped",
        "not-included",
        "unsupported",
      ] as const
    ).map((state) => {
      const view = coreViewOf(core({ state }));
      return [state, view.shape, view.stateKey, view.actions, view.keepRunningEditable];
    });
    expect(views).toEqual([
      ["running", "current", "anetComponents.core.state.running", ["stop", "restart"], true],
      [
        "needs-permission",
        "attention",
        "anetComponents.core.state.needs-permission",
        ["stop", "restart"],
        true,
      ],
      ["starting", "busy", "anetComponents.core.state.starting", [], true],
      ["failed", "attention", "anetComponents.core.state.failed", ["start"], true],
      ["stopped", "absent", "anetComponents.core.state.stopped", ["start"], true],
      ["not-included", "absent", "anetComponents.core.state.not-included", [], false],
      ["unsupported", "absent", "anetComponents.core.state.unsupported", [], false],
    ]);
    expect(coreViewOf(core({ state: "stopped", restored: true })).stateKey).toBe(
      "anetComponents.core.state.restored",
    );
  });

  it("explains failures and offers restore only while the earlier version is kept", () => {
    expect(
      coreViewOf(core({ state: "failed", failure: { code: "not-signed", detail: "adhoc" } }))
        .failure,
    ).toEqual({ key: "anetComponents.code.not-signed", raw: null, detail: "adhoc" });
    expect(
      coreViewOf(core({ state: "failed", failure: { code: "EACCES", detail: null } })).failure,
    ).toEqual({ key: null, raw: "EACCES", detail: null });
    const backup = { movedAt: 1, version: "0.2.3", secrets: true, keepUntil: 2 };
    expect(coreViewOf(core({ backup })).canRestore).toBe(true);
    expect(coreViewOf(core({ backup, restored: true })).canRestore).toBe(false);
    expect(
      coreViewOf(core({ backup, standalone: "/Applications/ANet Local.app" })).canRestore,
    ).toBe(false);
    expect(coreViewOf(core({ backup, state: "unsupported" })).canRestore).toBe(false);
  });

  it("summarises core actions by the step that decided them", () => {
    const steps = [
      { step: "verify-core" as const, outcome: "done" as const, code: null, detail: "0.3.0" },
      { step: "start-core" as const, outcome: "failed" as const, code: "no-answer", detail: null },
    ];
    expect(coreResultViewOf({ action: "start", outcome: "failed", steps, core: core() })).toEqual({
      messageKey: "anetComponents.core.result.failed",
      keyStep: {
        step: "start-core",
        outcome: "failed",
        codeKey: "anetComponents.code.no-answer",
        rawCode: null,
        detail: null,
      },
      tone: "failure",
    });
    expect(
      coreResultViewOf({ action: "restore", outcome: "done", steps: [], core: core() }).messageKey,
    ).toBe("anetComponents.core.result.restore");
  });

  it("says that ANet One set up its local services without naming another application", () => {
    const view = (
      core: "running" | "done" | "failed" | null,
      failed = 0,
      items = ["anet 0.3.9"],
    ) => ({
      phase: core === "running" ? ("running" as const) : ("finished" as const),
      items,
      core,
      finished: 1,
      total: items.length + (core ? 1 : 0),
      failed,
      startedAt: 1,
      finishedAt: core === "running" ? null : 2,
    });
    const ids = (lines: readonly { id: string }[]) => lines.map((line) => line.id);
    expect(ids(noticeMessagesOf(view("running"), "anet 0.3.9").lines)).toEqual([
      "anetComponents.notice.coreSettingUp",
      "anetComponents.notice.installing",
      "anetComponents.notice.progress",
    ]);
    expect(noticeMessagesOf(view("done", 0, []), "").lines.map((line) => line.id)).toEqual([
      "anetComponents.notice.coreDone",
    ]);
    const failed = noticeMessagesOf(view("failed", 1), "anet 0.3.9");
    expect([failed.variant, ids(failed.lines)]).toEqual([
      "warning",
      ["anetComponents.notice.coreFailed", "anetComponents.notice.failedHint"],
    ]);
    const both = noticeMessagesOf(view("done", 1), "anet 0.3.9");
    expect(both.lines).toEqual([
      { id: "anetComponents.notice.coreDone" },
      { id: "anetComponents.notice.failed", values: { failed: 1, total: 1 } },
      { id: "anetComponents.notice.failedHint" },
    ]);
    for (const line of [...failed.lines, ...both.lines]) {
      expect(enUS[line.id], line.id).toBeDefined();
      expect(enUS[line.id]).not.toContain("ANet Local");
    }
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
