import {
  ALL_PROTECTIONS_ON,
  ALL_RECORDS_OFF,
  DEFAULT_PROTECTION_SETTINGS,
  DEFAULT_RECORD_SETTINGS,
  PROTECTION_IDS,
  RECORD_IDS,
  isProtectionEnabled,
  isRecordEnabled,
  setProtectionState,
  setRecordState,
} from "@anet-one/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { canSurfaceAllowHighRisk } from "@/anet-link/domain/asks.js";
import { applyRendererProtectionSettings } from "@/hooks/useProtectionEnabled.js";
import { applyRendererRecordSettings } from "@/hooks/useRecordEnabled.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { securityControlMessagesEnUS } from "@/settings/security-control/messages/en-US.js";
import { securityControlMessagesEsES } from "@/settings/security-control/messages/es-ES.js";
import { securityControlMessagesHiIN } from "@/settings/security-control/messages/hi-IN.js";
import { securityControlMessagesIdID } from "@/settings/security-control/messages/id-ID.js";
import { securityControlMessagesJaJP } from "@/settings/security-control/messages/ja-JP.js";
import { securityControlMessagesKoKR } from "@/settings/security-control/messages/ko-KR.js";
import { securityControlMessagesPtBR } from "@/settings/security-control/messages/pt-BR.js";
import { securityControlMessagesRuRU } from "@/settings/security-control/messages/ru-RU.js";
import { securityControlMessagesTrTR } from "@/settings/security-control/messages/tr-TR.js";
import { securityControlMessagesZhCN } from "@/settings/security-control/messages/zh-CN.js";
import {
  PROTECTION_CATALOG,
  protectionsTurnedOffByFullControl,
  readProtectionSettings,
  withFullControl,
  withProtectionSwitch,
} from "@/settings/security-control/protectionCatalog.js";
import {
  RECORD_CATALOG,
  asksBeforeTurningOff,
  readRecordSettings,
  withRecordSwitch,
} from "@/settings/security-control/recordCatalog.js";
import { SecurityControlSection } from "@/settings/security-control/SecurityControlSection.js";
import { createSettingsPageConfig } from "@/settings/settingsPageConfig.js";
import { SETTINGS_SEARCH_ITEMS } from "@/settings-search/settingsSearchIndex.js";
import { isShareDisclosureSatisfied } from "@/v4/conversationShareDisclosure.js";

/* Settings > Security and control (docs/anet/control.rst): the page model, its copy in ten
   languages, and the renderer-side protections. */

afterEach(() => {
  setProtectionState(ALL_PROTECTIONS_ON);
  setRecordState(ALL_RECORDS_OFF);
});

describe("page model", () => {
  it("lists one switch per protection, in order, each with its copy", () => {
    expect(PROTECTION_CATALOG.map((entry) => entry.id)).toEqual([...PROTECTION_IDS]);
    for (const entry of PROTECTION_CATALOG) {
      for (const id of [entry.titleId, entry.descriptionId, entry.offId]) {
        expect(securityControlMessagesEnUS[id], id).toBeTruthy();
      }
    }
  });

  it("reads a missing or malformed stored value as every protection on", () => {
    expect(readProtectionSettings(undefined)).toEqual(DEFAULT_PROTECTION_SETTINGS);
    expect(readProtectionSettings({ permissionPrompts: "no" })).toEqual(
      DEFAULT_PROTECTION_SETTINGS,
    );
    expect(readProtectionSettings({ secretRedaction: false }).secretRedaction).toBe(false);
  });

  it("turns full control on and off without changing the individual switches", () => {
    const individual = withProtectionSwitch(DEFAULT_PROTECTION_SETTINGS, "secretRedaction", false);
    const on = withFullControl(individual, true);
    expect(on).toEqual({ ...individual, fullControl: true });
    expect(withFullControl(on, false)).toEqual(individual);
  });

  it("lists in the confirmation only the protections that are on", () => {
    const individual = withProtectionSwitch(DEFAULT_PROTECTION_SETTINGS, "repetitionGuard", false);
    const listed = protectionsTurnedOffByFullControl(individual).map((entry) => entry.id);
    expect(listed).toHaveLength(PROTECTION_IDS.length - 1);
    expect(listed).not.toContain("repetitionGuard");
    expect(protectionsTurnedOffByFullControl(withFullControl(individual, true))).toEqual([]);
  });

  it("is a section of the basics group and is searchable", () => {
    const { settingsSections } = createSettingsPageConfig({ isDesktop: true });
    const section = settingsSections.find((entry) => entry.id === "securityControl");
    expect(section?.groupId).toBe("basics");
    const searchable = SETTINGS_SEARCH_ITEMS.filter((item) => item.section === "securityControl");
    expect(searchable.map((item) => item.id)).toEqual([
      "settings.securityControl.fullControl.title",
      ...PROTECTION_CATALOG.map((entry) => entry.titleId),
      ...RECORD_CATALOG.map((entry) => entry.titleId),
      // Developer mode (docs/anet/developer-mode.rst) sits on the same page; its copy has its own file.
      "settings.developer.mode.title",
    ]);
    for (const item of searchable.filter((entry) =>
      entry.id.startsWith("settings.securityControl."),
    )) {
      expect(securityControlMessagesEnUS[item.id]).toBeTruthy();
      expect(securityControlMessagesEnUS[item.description]).toBeTruthy();
    }
  });
});

describe("layout", () => {
  it("keeps every explanation in an info hint beside its title", () => {
    const html = renderToStaticMarkup(
      createElement(
        ANetOneIntlProvider,
        { initialLocale: "en-US" },
        createElement(
          TooltipProvider,
          null,
          createElement(SecurityControlSection, {
            protections: undefined,
            onChange: async () => {},
            readOnly: false,
            records: undefined,
            onRecordsChange: async () => {},
          }),
        ),
      ),
    );
    // One (i) for full control, the Protections heading, the Records heading and every switch.
    expect(html.match(/data-slot="info-hint"/g)).toHaveLength(
      3 + PROTECTION_CATALOG.length + RECORD_CATALOG.length,
    );
    // Each explanation appears once: as the screen-reader text of its hint, not as a paragraph.
    for (const id of [
      "settings.securityControl.intro",
      "settings.securityControl.remoteNote",
      "settings.securityControl.records.intro",
      "settings.securityControl.records.notAffected",
      "settings.securityControl.permissionPrompts.description",
    ]) {
      expect(html.split(securityControlMessagesEnUS[id]!).length - 1, id).toBe(1);
    }
    // The section names come from the title text alone, not from the hint.
    expect(html).toContain('<span id="settings-security-control-protections">Protections</span>');
    expect(html).toContain(
      '<span id="settings-security-control-records">Records on this computer</span>',
    );
  });
});

describe("records on this computer", () => {
  it("lists one switch per record, in order, each with its copy", () => {
    expect(RECORD_CATALOG.map((entry) => entry.id)).toEqual([...RECORD_IDS]);
    for (const entry of RECORD_CATALOG) {
      for (const id of [entry.titleId, entry.descriptionId, entry.offId, entry.deleteId]) {
        if (id !== null) expect(securityControlMessagesEnUS[id], id).toBeTruthy();
      }
    }
    for (const id of ["title", "intro", "notAffected", "usageOff.title", "debugOff"]) {
      expect(
        securityControlMessagesEnUS[`settings.securityControl.records.${id}`],
        id,
      ).toBeTruthy();
    }
  });

  it("reads a missing or malformed stored value as every record off", () => {
    expect(readRecordSettings(undefined)).toEqual(DEFAULT_RECORD_SETTINGS);
    expect(readRecordSettings({ logFiles: "yes" })).toEqual(DEFAULT_RECORD_SETTINGS);
    expect(readRecordSettings({ usageRecords: true }).usageRecords).toBe(true);
  });

  it("changes one switch and keeps the others in the saved object", () => {
    const on = withRecordSwitch(DEFAULT_RECORD_SETTINGS, "logFiles", true);
    expect(withRecordSwitch(on, "modelIo", true)).toEqual({
      ...DEFAULT_RECORD_SETTINGS,
      logFiles: true,
      modelIo: true,
    });
  });

  it("asks before turning off a record kept on disk, not one kept only in memory", () => {
    const asks = RECORD_CATALOG.filter(asksBeforeTurningOff).map((entry) => entry.id);
    expect(asks).toEqual(["logFiles", "usageRecords", "modelIo"]);
  });

  it("applies the stored switches in the renderer, every record off until read", () => {
    expect(RECORD_IDS.some((id) => isRecordEnabled(id))).toBe(false);
    applyRendererRecordSettings({ ...DEFAULT_RECORD_SETTINGS, logFiles: true });
    expect(isRecordEnabled("logFiles")).toBe(true);
    applyRendererRecordSettings(undefined);
    expect(isRecordEnabled("logFiles")).toBe(false);
  });
});

describe("messages", () => {
  const catalogues: Record<string, Record<string, string>> = {
    "zh-CN": securityControlMessagesZhCN,
    "ja-JP": securityControlMessagesJaJP,
    "ko-KR": securityControlMessagesKoKR,
    "es-ES": securityControlMessagesEsES,
    "pt-BR": securityControlMessagesPtBR,
    "ru-RU": securityControlMessagesRuRU,
    "id-ID": securityControlMessagesIdID,
    "hi-IN": securityControlMessagesHiIN,
    "tr-TR": securityControlMessagesTrTR,
  };

  it.each(Object.entries(catalogues))("%s has exactly the English keys", (_, messages) => {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(securityControlMessagesEnUS).sort());
    for (const text of Object.values(messages)) expect(text.trim()).not.toBe("");
  });

  it("uses no exclamation marks or placeholders in any language", () => {
    for (const messages of [securityControlMessagesEnUS, ...Object.values(catalogues)]) {
      for (const text of Object.values(messages)) expect(text).not.toMatch(/[!！{}]/u);
    }
  });

  it("addresses the reader formally in Chinese", () => {
    for (const text of Object.values(securityControlMessagesZhCN)) expect(text).not.toContain("你");
  });
});

describe("renderer protections", () => {
  it("follows the stored settings, with full control turning every protection off", () => {
    applyRendererProtectionSettings({ ...DEFAULT_PROTECTION_SETTINGS, shareConfirmation: false });
    expect(isProtectionEnabled("shareConfirmation")).toBe(false);
    expect(isProtectionEnabled("remoteHighRiskApproval")).toBe(true);
    applyRendererProtectionSettings({ ...DEFAULT_PROTECTION_SETTINGS, fullControl: true });
    expect(PROTECTION_IDS.every((id) => !isProtectionEnabled(id))).toBe(true);
    applyRendererProtectionSettings(undefined);
    expect(PROTECTION_IDS.every((id) => isProtectionEnabled(id))).toBe(true);
  });

  it("confirmation before publishing: on waits for it, off does not", () => {
    expect(isShareDisclosureSatisfied(false, true)).toBe(false);
    expect(isShareDisclosureSatisfied(true, true)).toBe(true);
    expect(isShareDisclosureSatisfied(false, false)).toBe(true);
  });

  it("phone approval of high-risk requests: on denies only, off allows", () => {
    expect(
      canSurfaceAllowHighRisk({ remoteControl: true, remoteHighRiskApprovalRestricted: true }),
    ).toBe(false);
    expect(
      canSurfaceAllowHighRisk({ remoteControl: true, remoteHighRiskApprovalRestricted: false }),
    ).toBe(true);
    expect(
      canSurfaceAllowHighRisk({ remoteControl: false, remoteHighRiskApprovalRestricted: true }),
    ).toBe(true);
  });
});
