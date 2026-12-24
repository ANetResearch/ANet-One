import { describe, expect, it } from "vitest";
import { taskListMessagesEnUS } from "@/task-list/messages/en-US.js";
import { taskListMessagesEsES } from "@/task-list/messages/es-ES.js";
import { taskListMessagesHiIN } from "@/task-list/messages/hi-IN.js";
import { taskListMessagesIdID } from "@/task-list/messages/id-ID.js";
import { taskListMessagesJaJP } from "@/task-list/messages/ja-JP.js";
import { taskListMessagesKoKR } from "@/task-list/messages/ko-KR.js";
import { taskListMessagesPtBR } from "@/task-list/messages/pt-BR.js";
import { taskListMessagesRuRU } from "@/task-list/messages/ru-RU.js";
import { taskListMessagesTrTR } from "@/task-list/messages/tr-TR.js";
import { taskListMessagesZhCN } from "@/task-list/messages/zh-CN.js";
import { taskScreenMessagesEnUS } from "@/task-screen/messages/en-US.js";
import { taskScreenMessagesEsES } from "@/task-screen/messages/es-ES.js";
import { taskScreenMessagesHiIN } from "@/task-screen/messages/hi-IN.js";
import { taskScreenMessagesIdID } from "@/task-screen/messages/id-ID.js";
import { taskScreenMessagesJaJP } from "@/task-screen/messages/ja-JP.js";
import { taskScreenMessagesKoKR } from "@/task-screen/messages/ko-KR.js";
import { taskScreenMessagesPtBR } from "@/task-screen/messages/pt-BR.js";
import { taskScreenMessagesRuRU } from "@/task-screen/messages/ru-RU.js";
import { taskScreenMessagesTrTR } from "@/task-screen/messages/tr-TR.js";
import { taskScreenMessagesZhCN } from "@/task-screen/messages/zh-CN.js";
import { advancedFeaturesMessagesEnUS } from "@/advanced-features/messages/en-US.js";
import { advancedFeaturesMessagesEsES } from "@/advanced-features/messages/es-ES.js";
import { advancedFeaturesMessagesHiIN } from "@/advanced-features/messages/hi-IN.js";
import { advancedFeaturesMessagesIdID } from "@/advanced-features/messages/id-ID.js";
import { advancedFeaturesMessagesJaJP } from "@/advanced-features/messages/ja-JP.js";
import { advancedFeaturesMessagesKoKR } from "@/advanced-features/messages/ko-KR.js";
import { advancedFeaturesMessagesPtBR } from "@/advanced-features/messages/pt-BR.js";
import { advancedFeaturesMessagesRuRU } from "@/advanced-features/messages/ru-RU.js";
import { advancedFeaturesMessagesTrTR } from "@/advanced-features/messages/tr-TR.js";
import { advancedFeaturesMessagesZhCN } from "@/advanced-features/messages/zh-CN.js";
import { nativeSurfacesMessagesEnUS } from "@/native-surfaces/messages/en-US.js";
import { nativeSurfacesMessagesEsES } from "@/native-surfaces/messages/es-ES.js";
import { nativeSurfacesMessagesHiIN } from "@/native-surfaces/messages/hi-IN.js";
import { nativeSurfacesMessagesIdID } from "@/native-surfaces/messages/id-ID.js";
import { nativeSurfacesMessagesJaJP } from "@/native-surfaces/messages/ja-JP.js";
import { nativeSurfacesMessagesKoKR } from "@/native-surfaces/messages/ko-KR.js";
import { nativeSurfacesMessagesPtBR } from "@/native-surfaces/messages/pt-BR.js";
import { nativeSurfacesMessagesRuRU } from "@/native-surfaces/messages/ru-RU.js";
import { nativeSurfacesMessagesTrTR } from "@/native-surfaces/messages/tr-TR.js";
import { nativeSurfacesMessagesZhCN } from "@/native-surfaces/messages/zh-CN.js";
import { anetLinkNextMessagesEnUS } from "@/anet-link/messages/next/en-US.js";
import { anetLinkNextMessagesEsES } from "@/anet-link/messages/next/es-ES.js";
import { anetLinkNextMessagesHiIN } from "@/anet-link/messages/next/hi-IN.js";
import { anetLinkNextMessagesIdID } from "@/anet-link/messages/next/id-ID.js";
import { anetLinkNextMessagesJaJP } from "@/anet-link/messages/next/ja-JP.js";
import { anetLinkNextMessagesKoKR } from "@/anet-link/messages/next/ko-KR.js";
import { anetLinkNextMessagesPtBR } from "@/anet-link/messages/next/pt-BR.js";
import { anetLinkNextMessagesRuRU } from "@/anet-link/messages/next/ru-RU.js";
import { anetLinkNextMessagesTrTR } from "@/anet-link/messages/next/tr-TR.js";
import { anetLinkNextMessagesZhCN } from "@/anet-link/messages/next/zh-CN.js";
import enUSTable from "@/i18n/locales/en-US.js";
import esESTable from "@/i18n/locales/es-ES.js";
import hiINTable from "@/i18n/locales/hi-IN.js";
import idIDTable from "@/i18n/locales/id-ID.js";
import jaJPTable from "@/i18n/locales/ja-JP.js";
import koKRTable from "@/i18n/locales/ko-KR.js";
import ptBRTable from "@/i18n/locales/pt-BR.js";
import ruRUTable from "@/i18n/locales/ru-RU.js";
import trTRTable from "@/i18n/locales/tr-TR.js";
import zhCNTable from "@/i18n/locales/zh-CN.js";

/*
 * Message files of the task list, the task screen, Advanced features, the system surfaces and the
 * ANet page: every locale has the keys of en-US, and every key reaches the locale table through
 * its spread in i18n/locales.
 */
type Table = Record<string, string>;

const TABLES: Record<string, Table> = {
  "en-US": enUSTable,
  "es-ES": esESTable,
  "hi-IN": hiINTable,
  "id-ID": idIDTable,
  "ja-JP": jaJPTable,
  "ko-KR": koKRTable,
  "pt-BR": ptBRTable,
  "ru-RU": ruRUTable,
  "tr-TR": trTRTable,
  "zh-CN": zhCNTable,
};

const GROUPS: Record<string, Record<string, Table>> = {
  "task-list/messages": {
    "en-US": taskListMessagesEnUS,
    "es-ES": taskListMessagesEsES,
    "hi-IN": taskListMessagesHiIN,
    "id-ID": taskListMessagesIdID,
    "ja-JP": taskListMessagesJaJP,
    "ko-KR": taskListMessagesKoKR,
    "pt-BR": taskListMessagesPtBR,
    "ru-RU": taskListMessagesRuRU,
    "tr-TR": taskListMessagesTrTR,
    "zh-CN": taskListMessagesZhCN,
  },
  "task-screen/messages": {
    "en-US": taskScreenMessagesEnUS,
    "es-ES": taskScreenMessagesEsES,
    "hi-IN": taskScreenMessagesHiIN,
    "id-ID": taskScreenMessagesIdID,
    "ja-JP": taskScreenMessagesJaJP,
    "ko-KR": taskScreenMessagesKoKR,
    "pt-BR": taskScreenMessagesPtBR,
    "ru-RU": taskScreenMessagesRuRU,
    "tr-TR": taskScreenMessagesTrTR,
    "zh-CN": taskScreenMessagesZhCN,
  },
  "advanced-features/messages": {
    "en-US": advancedFeaturesMessagesEnUS,
    "es-ES": advancedFeaturesMessagesEsES,
    "hi-IN": advancedFeaturesMessagesHiIN,
    "id-ID": advancedFeaturesMessagesIdID,
    "ja-JP": advancedFeaturesMessagesJaJP,
    "ko-KR": advancedFeaturesMessagesKoKR,
    "pt-BR": advancedFeaturesMessagesPtBR,
    "ru-RU": advancedFeaturesMessagesRuRU,
    "tr-TR": advancedFeaturesMessagesTrTR,
    "zh-CN": advancedFeaturesMessagesZhCN,
  },
  "native-surfaces/messages": {
    "en-US": nativeSurfacesMessagesEnUS,
    "es-ES": nativeSurfacesMessagesEsES,
    "hi-IN": nativeSurfacesMessagesHiIN,
    "id-ID": nativeSurfacesMessagesIdID,
    "ja-JP": nativeSurfacesMessagesJaJP,
    "ko-KR": nativeSurfacesMessagesKoKR,
    "pt-BR": nativeSurfacesMessagesPtBR,
    "ru-RU": nativeSurfacesMessagesRuRU,
    "tr-TR": nativeSurfacesMessagesTrTR,
    "zh-CN": nativeSurfacesMessagesZhCN,
  },
  "anet-link/messages/next": {
    "en-US": anetLinkNextMessagesEnUS,
    "es-ES": anetLinkNextMessagesEsES,
    "hi-IN": anetLinkNextMessagesHiIN,
    "id-ID": anetLinkNextMessagesIdID,
    "ja-JP": anetLinkNextMessagesJaJP,
    "ko-KR": anetLinkNextMessagesKoKR,
    "pt-BR": anetLinkNextMessagesPtBR,
    "ru-RU": anetLinkNextMessagesRuRU,
    "tr-TR": anetLinkNextMessagesTrTR,
    "zh-CN": anetLinkNextMessagesZhCN,
  },
};

describe("message files of the new modules", () => {
  for (const [group, byLocale] of Object.entries(GROUPS)) {
    it(`${group}: every locale has the keys of en-US`, () => {
      const source = Object.keys(byLocale["en-US"]).sort();
      for (const [locale, messages] of Object.entries(byLocale)) {
        expect(Object.keys(messages).sort(), `${group} ${locale}`).toEqual(source);
      }
    });

    it(`${group}: every value reaches the locale table`, () => {
      for (const [locale, messages] of Object.entries(byLocale)) {
        for (const [key, value] of Object.entries(messages)) {
          expect(TABLES[locale][key], `${group} ${locale} ${key}`).toBe(value);
        }
      }
    });

    it(`${group}: no English value contains an exclamation mark`, () => {
      for (const value of Object.values(byLocale["en-US"])) expect(value).not.toContain("!");
    });
  }
});
