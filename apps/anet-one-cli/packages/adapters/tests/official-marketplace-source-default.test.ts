import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PLUGIN_MARKETPLACES,
  resolveOfficialPluginMarketplaceSource,
} from "@anet-one/shared";
import {
  ensureDefaultPluginMarketplaces,
  loadKnownMarketplacesSync,
  updateMarketplace,
} from "../src/plugins/index.js";

const OFFICIAL_ID = "anet-one-plugins-official";

/*
 * 官方插件市场的远端目录只来自产品配置 ANET_ONE_PLUGIN_MARKETPLACE_URL。未配置时官方市场只含随包插件：
 * 刷新一次远端目录就会把用户地址和版本告诉该远端，并允许它改写插件清单。回落到任何默认地址都必须让本文件失败。
 */
describe("official marketplace source", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("is empty by default and points at no remote", () => {
    expect(process.env.ANET_ONE_PLUGIN_MARKETPLACE_URL).toBeUndefined();
    const official = DEFAULT_PLUGIN_MARKETPLACES.find((marketplace) => marketplace.id === OFFICIAL_ID);
    expect(official?.source).toBe("");
    expect(resolveOfficialPluginMarketplaceSource({})).toBe("");
  });

  it("accepts only an http(s) catalogue address from the product configuration", () => {
    expect(
      resolveOfficialPluginMarketplaceSource({
        ANET_ONE_PLUGIN_MARKETPLACE_URL: " https://plugins.example.com/catalog.json ",
      }),
    ).toBe("https://plugins.example.com/catalog.json");
    expect(
      resolveOfficialPluginMarketplaceSource({ ANET_ONE_PLUGIN_MARKETPLACE_URL: "file:///tmp/c.json" }),
    ).toBe("");
  });

  it("keeps the Claude marketplace as a catalogue name", () => {
    const claude = DEFAULT_PLUGIN_MARKETPLACES.find(
      (marketplace) => marketplace.id === "claude-plugins-official",
    );
    expect(claude?.source).toBe("anthropics/claude-plugins-official");
  });

  it("registers the official marketplace as bundled and refreshes it without a request", async () => {
    const storageRoot = await mkdtemp(join(tmpdir(), "anet-one-official-source-"));
    try {
      const fetchMock = vi.fn().mockRejectedValue(new Error("no request expected"));
      vi.stubGlobal("fetch", fetchMock);
      const known = await ensureDefaultPluginMarketplaces(storageRoot);
      expect(known.find((record) => record.id === OFFICIAL_ID)?.source).toEqual({
        source: "bundled",
      });

      const updated = await updateMarketplace({ marketplace: OFFICIAL_ID, storageRoot });
      expect(updated.map((record) => record.id)).toEqual([OFFICIAL_ID]);
      expect(fetchMock).not.toHaveBeenCalled();
      const record = loadKnownMarketplacesSync(storageRoot).find((item) => item.id === OFFICIAL_ID);
      expect(record?.lastRefreshFailure).toBeUndefined();
    } finally {
      await rm(storageRoot, { force: true, recursive: true });
    }
  });

  it("moves a record registered with the upstream catalogue to the configured source", async () => {
    const storageRoot = await mkdtemp(join(tmpdir(), "anet-one-official-source-"));
    try {
      await writeFile(
        join(storageRoot, "known_marketplaces.json"),
        JSON.stringify({
          version: 1,
          marketplaces: [
            {
              id: OFFICIAL_ID,
              source: {
                source: "url",
                url: "https://upstream.example.com/anet-one/official-plugin/marketplace.json",
              },
              name: OFFICIAL_ID,
              addedAt: "2026-01-01T00:00:00.000Z",
              pluginCount: 3,
            },
          ],
        }),
      );
      await ensureDefaultPluginMarketplaces(storageRoot);
      const stored = JSON.parse(
        await readFile(join(storageRoot, "known_marketplaces.json"), "utf8"),
      ) as { marketplaces: Array<{ id: string; source: unknown; pluginCount: number }> };
      const official = stored.marketplaces.find((item) => item.id === OFFICIAL_ID);
      expect(official?.source).toEqual({ source: "bundled" });
      expect(official?.pluginCount).toBe(3);
    } finally {
      await rm(storageRoot, { force: true, recursive: true });
    }
  });
});
