import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type {
  PromptEntryView,
  PromptImportReview,
  PromptImportReviewEntry,
} from "@anet-one/shared/prompt-registry";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { formatMessagePlurals } from "@/i18n/messagePlurals.js";
import { developerMessagesRuRU } from "@/settings/developer/messages/ru-RU.js";
import { developerMessagesZhCN } from "@/settings/developer/messages/zh-CN.js";
import {
  PromptExportList,
  PromptImportFileInfo,
  PromptImportReviewList,
  PromptImportRiskNotice,
  PromptImportSummaryView,
} from "@/settings/developer/PromptExchange.js";
import { developerMessagesEnUS } from "@/settings/developer/messages/en-US.js";
import {
  PROMPT_IMPORT_DETAIL_MESSAGE_IDS,
  PROMPT_IMPORT_FAILURE_MESSAGE_IDS,
  PROMPT_IMPORT_STATE_MESSAGE_IDS,
  canComparePromptImportEntry,
  exportablePromptEntries,
  initialPromptImportSelection,
  notAppliedOverrideCount,
  promptExchangeExportedDate,
  promptExchangeRefusalMessageId,
  promptImportApplyEntries,
  promptImportFileErrorMessage,
  promptImportSelectionOfAll,
  summarizePromptImport,
  togglePromptImportSelection,
} from "@/settings/developer/promptExchangeModel.js";

/* Export and Import on Settings > Developer > Prompts (docs/anet/developer-mode.rst, "Exporting and
   importing"): Export offers only modifications; the review lists every entry with its state, only
   valid entries can be selected and valid changes start selected; the summary reports each failed
   entry; every message exists. */

function entry(partial: Partial<PromptEntryView> & { id: string }): PromptEntryView {
  return {
    title: partial.id,
    component: "system",
    usedIn: ["x.ts"],
    description: "d",
    placeholders: [],
    defaultText: "default",
    ...partial,
  };
}

const applied = { baseState: "current" as const, applied: true, missing: [], unknown: [] };

function reviewEntry(
  partial: Partial<PromptImportReviewEntry> & Pick<PromptImportReviewEntry, "index" | "state">,
): PromptImportReviewEntry {
  const selectable = ["change", "default", "earlierDefault"].includes(partial.state);
  return {
    id: `prompt.${partial.index}`,
    selectable,
    selected: partial.state === "change" || partial.state === "default",
    text: `text ${partial.index}`,
    title: `Prompt ${partial.index}`,
    currentText: "current",
    defaultText: "default",
    missing: [],
    unknown: [],
    ...partial,
  };
}

const REVIEW: PromptImportReview = {
  fileName: "anet-one-prompt-overrides-2026-12-12.json",
  application: "4.8.0",
  exported: "2026-12-12T09:30:00.000Z",
  entries: [
    reviewEntry({ index: 0, state: "change" }),
    reviewEntry({ index: 1, state: "default", text: "default" }),
    reviewEntry({ index: 2, state: "earlierDefault" }),
    reviewEntry({ index: 3, state: "same", text: "current" }),
    {
      index: 4,
      id: "../../escape",
      state: "unknownId",
      selectable: false,
      selected: false,
      text: "x",
      missing: [],
      unknown: [],
    },
    reviewEntry({ index: 5, state: "duplicate", id: "prompt.dup" }),
    reviewEntry({ index: 6, state: "duplicate", id: "prompt.dup" }),
    reviewEntry({ index: 7, state: "placeholders", missing: ["cwd"], unknown: ["city"] }),
  ],
};

function render(element: ReactElement): string {
  return renderToStaticMarkup(
    createElement(ANetOneIntlProvider, { initialLocale: "en-US" }, element),
  );
}

function rowOf(html: string, index: number): string {
  const start = html.indexOf(`data-testid="settings-developer-prompts-import-entry-${index}"`);
  const end = html.indexOf("</li>", start);
  return html.slice(start, end);
}

describe("export model", () => {
  it("offers only applied overrides that differ from the default", () => {
    const entries = [
      entry({ id: "a" }),
      entry({ id: "b", override: { ...applied, text: "changed" } }),
      entry({ id: "c", override: { ...applied, text: "default" } }),
      entry({ id: "d", override: { ...applied, text: "x", applied: false } }),
      entry({ id: "e", override: { ...applied, baseState: "earlier", text: "older" } }),
    ];
    expect(exportablePromptEntries(entries).map((candidate) => candidate.id)).toEqual(["b", "e"]);
    expect(notAppliedOverrideCount(entries)).toBe(1);
    expect(exportablePromptEntries([entry({ id: "a" })])).toEqual([]);
  });
});

describe("import model", () => {
  it("starts with valid changes selected and never selects an invalid entry", () => {
    const selection = initialPromptImportSelection(REVIEW);
    expect([...selection].sort()).toEqual([0, 1]);
    expect(togglePromptImportSelection(REVIEW, selection, 2).has(2)).toBe(true);
    expect(togglePromptImportSelection(REVIEW, selection, 0).has(0)).toBe(false);
    for (const index of [3, 4, 5, 6, 7, 99]) {
      expect(togglePromptImportSelection(REVIEW, selection, index).has(index)).toBe(false);
    }
    expect([...promptImportSelectionOfAll(REVIEW, true)].sort()).toEqual([0, 1, 2]);
    expect(promptImportSelectionOfAll(REVIEW, false).size).toBe(0);
  });

  it("sends only selected entries that can be applied, in file order", () => {
    expect(promptImportApplyEntries(REVIEW, new Set([2, 0, 4, 7]))).toEqual([
      { id: "prompt.0", text: "text 0" },
      { id: "prompt.2", text: "text 2" },
    ]);
  });

  it("offers a comparison for entries that change the prompt", () => {
    expect(
      (
        [
          "change",
          "default",
          "earlierDefault",
          "same",
          "unknownId",
          "duplicate",
          "placeholders",
        ] as const
      ).filter(canComparePromptImportEntry),
    ).toEqual(["change", "default", "earlierDefault"]);
  });

  it("summarizes the outcome entry by entry", () => {
    expect(
      summarizePromptImport([
        { id: "a", ok: true, result: "written" },
        { id: "b", ok: true, result: "removed" },
        { id: "c", ok: false, code: "write-failed", message: "EACCES" },
        { id: "d", ok: false, code: "placeholders", missing: ["x"], unknown: [] },
        { id: "e", ok: true, result: "written" },
      ]),
    ).toEqual({
      written: 2,
      removed: 1,
      failed: [
        { id: "c", code: "write-failed", missing: [], unknown: [] },
        { id: "d", code: "placeholders", missing: ["x"], unknown: [] },
      ],
    });
  });

  it("words every file error and refusal", () => {
    expect(promptImportFileErrorMessage({ code: "too-large", limit: 2 * 1024 * 1024 })).toEqual({
      id: "settings.developer.prompts.import.error.too-large",
      values: { limit: "2 MiB" },
    });
    expect(promptImportFileErrorMessage({ code: "malformed", member: "prompts[1].text" })).toEqual({
      id: "settings.developer.prompts.import.error.malformed",
      values: { member: "prompts[1].text" },
    });
    expect(
      promptImportFileErrorMessage({ code: "unsupported-version", version: "2" }).values,
    ).toEqual({ version: "2" });
    expect(promptImportFileErrorMessage({ code: "too-many-entries", limit: 405 }).values).toEqual({
      limit: 405,
    });
    for (const code of [
      "not-a-file",
      "read-failed",
      "encoding",
      "not-json",
      "not-an-export",
      "empty",
    ] as const) {
      expect(developerMessagesEnUS[promptImportFileErrorMessage({ code }).id], code).toBeTruthy();
    }
    for (const code of ["developer-mode-off", "not-desktop", "invalid-request"] as const) {
      expect(developerMessagesEnUS[promptExchangeRefusalMessageId(code)], code).toBeTruthy();
    }
    expect(promptExchangeExportedDate("2026-12-12T09:30:00.000Z")?.toISOString()).toBe(
      "2026-12-12T09:30:00.000Z",
    );
    expect(promptExchangeExportedDate("yesterday")).toBeUndefined();
    expect(promptExchangeExportedDate(undefined)).toBeUndefined();
  });

  it("has a message for every state, detail and failure", () => {
    const ids = [
      ...Object.values(PROMPT_IMPORT_STATE_MESSAGE_IDS),
      ...Object.values(PROMPT_IMPORT_DETAIL_MESSAGE_IDS),
      ...Object.values(PROMPT_IMPORT_FAILURE_MESSAGE_IDS),
    ];
    for (const id of ids) expect(developerMessagesEnUS[id], id).toBeTruthy();
  });
});

describe("export dialog", () => {
  it("lists the modified prompts with check boxes and states what is left out", () => {
    const entries = [
      entry({
        id: "system.identity",
        title: "Agent identity",
        override: { ...applied, text: "x" },
      }),
      entry({
        id: "utility.title",
        title: "Title generation",
        override: { ...applied, baseState: "earlier", text: "y" },
      }),
    ];
    const html = render(
      createElement(PromptExportList, {
        entries,
        selection: new Set(["system.identity"]),
        notApplied: 2,
        onToggle: vi.fn(),
        onSelectAll: vi.fn(),
      }),
    );
    expect(html).toContain("1 of 2 selected");
    expect(html).toContain("Agent identity");
    expect(html).toContain("utility.title");
    expect(html).toContain("Based on an earlier default");
    expect(html).toMatch(
      /data-testid="settings-developer-prompts-export-system.identity"[^>]*aria-checked="true"|aria-checked="true"[^>]*data-testid="settings-developer-prompts-export-system.identity"/,
    );
    expect(html).toMatch(
      /aria-checked="false"[^>]*data-testid="settings-developer-prompts-export-utility.title"|data-testid="settings-developer-prompts-export-utility.title"[^>]*aria-checked="false"/,
    );
    expect(html).toContain(
      "2 overrides are not listed because their placeholders do not match the prompts.",
    );
  });
});

describe("import dialog", () => {
  it("lists every entry with its state; invalid entries cannot be selected", () => {
    const html = render(
      createElement(PromptImportReviewList, {
        review: REVIEW,
        selection: initialPromptImportSelection(REVIEW),
        expanded: new Set<number>(),
        onToggle: vi.fn(),
        onSelectAll: vi.fn(),
        onToggleCompare: vi.fn(),
      }),
    );
    expect(html).toContain("2 of 3 selected");
    const expectations: Array<[number, string, boolean, boolean]> = [
      [0, "Changes the current prompt", true, true],
      [1, "Equals the default", true, true],
      [2, "Written for a different default", true, false],
      [3, "Same as the current text", false, false],
      [4, "Unknown id", false, false],
      [5, "Duplicate id", false, false],
      [6, "Duplicate id", false, false],
      [7, "Placeholders invalid", false, false],
    ];
    for (const [index, label, enabled, checked] of expectations) {
      const row = rowOf(html, index);
      expect(row, `row ${index}`).toContain(label);
      expect(row.includes('disabled=""'), `row ${index} disabled`).toBe(!enabled);
      expect(row.includes('aria-checked="true"'), `row ${index} checked`).toBe(checked);
      expect(
        row.includes(`settings-developer-prompts-import-compare-${index}`),
        `row ${index} compare`,
      ).toBe(enabled);
    }
    expect(rowOf(html, 1)).toContain("removes the saved override");
    expect(rowOf(html, 2)).toContain("Compare the versions before applying it.");
    expect(rowOf(html, 3)).toContain("There is nothing to apply.");
    expect(rowOf(html, 4)).toContain("../../escape");
    expect(rowOf(html, 4)).toContain("No prompt of this version has this id.");
    expect(rowOf(html, 5)).toContain("None of them can be applied.");
    expect(rowOf(html, 7)).toContain("Missing placeholders: {{cwd}}.");
    expect(rowOf(html, 7)).toContain("Unknown placeholders: {{city}}.");
  });

  it("states that imported prompts change what the agents are told, and names the file", () => {
    const html = render(
      createElement("div", null, [
        createElement(PromptImportRiskNotice, { key: "risk" }),
        createElement(PromptImportFileInfo, { key: "file", review: REVIEW }),
      ]),
    );
    expect(html).toContain("Imported prompts change what the agents are told");
    expect(html).toContain('role="note"');
    expect(html).toContain("File: anet-one-prompt-overrides-2026-12-12.json");
    expect(html).toContain("Exported by ANet One 4.8.0.");
    expect(html).toContain("Exported on ");
  });

  it("reports the result and each failed entry", () => {
    const html = render(
      createElement(PromptImportSummaryView, {
        summary: {
          written: 2,
          removed: 1,
          failed: [
            { id: "system.identity", code: "write-failed", missing: [], unknown: [] },
            { id: "utility.title", code: "placeholders", missing: ["date"], unknown: [] },
          ],
        },
      }),
    );
    expect(html).toContain("2 prompt overrides were saved.");
    expect(html).toContain("1 override was removed because the imported text equals the default.");
    expect(html).toContain("2 entries could not be applied. Their prompts were not changed.");
    expect(html).toContain("The override file could not be written.");
    expect(html).toContain("Missing placeholders: {{date}}.");
    expect(html).toContain("The changes apply from the next request.");
  });
});

describe("plural messages", () => {
  it("chooses the branch by the plural rules of the language and leaves other placeholders", () => {
    const done = developerMessagesEnUS["settings.developer.prompts.export.done"]!;
    expect(formatMessagePlurals(done, { count: 1, path: "/p" }, "en-US")).toBe(
      "Exported 1 prompt override to {path}.",
    );
    expect(formatMessagePlurals(done, { count: 3 }, "en-US")).toBe(
      "Exported 3 prompt overrides to {path}.",
    );
    const ru = developerMessagesRuRU["settings.developer.prompts.import.summary.written"]!;
    expect(formatMessagePlurals(ru, { count: 1 }, "ru-RU")).toBe(
      "Сохранено 1 переопределение промпта.",
    );
    expect(formatMessagePlurals(ru, { count: 3 }, "ru-RU")).toBe(
      "Сохранено 3 переопределения промптов.",
    );
    expect(formatMessagePlurals(ru, { count: 5 }, "ru-RU")).toBe(
      "Сохранено 5 переопределений промптов.",
    );
    const zh = developerMessagesZhCN["settings.developer.prompts.import.summary.written"]!;
    expect(formatMessagePlurals(zh, { count: 2 }, "zh-CN")).toBe("已保存 2 个提示词覆盖。");
    expect(formatMessagePlurals("{n, plural, =0 {none} other {# left}}", { n: 0 }, "en-US")).toBe(
      "none",
    );
    expect(formatMessagePlurals("Plain {name}.", { name: "x" }, "en-US")).toBe("Plain {name}.");
    // Without a number the message stays as written.
    expect(formatMessagePlurals("{n, plural, other {# left}}", {}, "en-US")).toBe(
      "{n, plural, other {# left}}",
    );
  });

  it("renders the plural messages of the page through the provider", () => {
    const html = render(
      createElement(PromptImportSummaryView, {
        summary: { written: 1, removed: 0, failed: [] },
      }),
    );
    expect(html).toContain("1 prompt override was saved.");
    expect(html).not.toContain("plural");
  });
});
