import { describe, expect, it } from "vitest";
import { ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID } from "@anet-one/shared";
import {
  PLUGIN_STORE_SEGMENTS,
  isCommunityCatalogItem,
  resolvePluginStoreSegment,
  type StorePluginItem,
} from "@/settings/pluginStoreListing.js";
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

/* 插件市场不提供社区插件：没有“社区”分段，官方目录中标为社区发布的条目不提供安装。 */
const item = (marketplace: string, publisherType?: "official" | "community") =>
  ({
    marketplace,
    ...(publisherType ? { listing: { publisherType } } : {}),
  }) as Pick<StorePluginItem, "marketplace" | "listing"> as StorePluginItem;

const LOCALES = { enUS, esES, hiIN, idID, jaJP, koKR, ptBR, ruRU, trTR, zhCN };

describe("Plugin marketplace without community entries", () => {
  it("offers only the public and personal segments", () => {
    expect([...PLUGIN_STORE_SEGMENTS]).toEqual(["public", "personal"]);
    expect(
      resolvePluginStoreSegment(item(ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID, "community")),
    ).toBe("public");
    expect(resolvePluginStoreSegment(item("my-marketplace", "community"))).toBe("personal");
  });

  it("does not offer community entries of the official catalogue", () => {
    expect(isCommunityCatalogItem(item(ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID, "community"))).toBe(
      true,
    );
    expect(isCommunityCatalogItem(item(ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID, "official"))).toBe(
      false,
    );
    expect(isCommunityCatalogItem(item(ANET_ONE_OFFICIAL_PLUGIN_MARKETPLACE_ID))).toBe(false);
    // 用户自己添加的市场照常展示其全部条目。
    expect(isCommunityCatalogItem(item("my-marketplace", "community"))).toBe(false);
  });

  it("keeps segment and resource manager strings consistent in all ten locales", () => {
    for (const [name, messages] of Object.entries(LOCALES)) {
      const keys = Object.keys(messages);
      expect(
        keys.filter((key) => /community/i.test(key) && /plugin|resourceManager/i.test(key)),
        name,
      ).toEqual([]);
      for (const segment of PLUGIN_STORE_SEGMENTS) {
        expect(messages[`settings.plugins.store.segment.${segment}`], `${name} ${segment}`).toEqual(
          expect.any(String),
        );
      }
      expect(messages["resourceManager.category.thirdPartyPlugin"], name).toEqual(
        expect.any(String),
      );
    }
  });
});
