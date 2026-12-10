import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS as SETTINGS_DEFAULT_ENABLED_PLUGIN_IDS } from "@anet-one/shared";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS,
  OFFICIAL_PLUGIN_DEFINITIONS,
} from "../src/app/official-plugin-definitions.js";

// 上游的两个默认启用插件把功能放在厂商服务端：image-search 把搜索词发往
// ${ANET_ONE_BASE_URL}/api/v1/mcp/server/image_search，anet-one-site 把站点部署到厂商托管。
// 本发行版不向厂商主机发任何请求，两者已整体移除。
// 名字写死而不从被测常量取：从常量取的写法挡不住「从名单里漏掉一项」，漏掉的同时也漏掉了对它的检查。
const VENDOR_HOSTED_PLUGIN_NAMES = ["image-search", "anet-one-site"] as const;

// 厂商托管服务的特征：官方鉴权类型、控制面 origin 模板变量与厂商域名。
const VENDOR_HOSTED_MARKERS = [
  /"auth"\s*:/,
  /anet_one_official/,
  /\$\{ANET_ONE_BASE_URL\}/,
  /(^|[./"])z\.ai\b/,
  /bigmodel\.cn/,
] as const;

const packagesRoot = fileURLToPath(new URL("../../", import.meta.url));

async function readMcpDeclarations(packageRoot: string): Promise<string[]> {
  const sources: string[] = [];
  for (const relativePath of [".mcp.json", join(".anet-one-plugin", "plugin.json")]) {
    const path = join(packageRoot, relativePath);
    if (!existsSync(path)) continue;
    const manifest = JSON.parse(await readFile(path, "utf8")) as Record<string, unknown>;
    const servers = relativePath === ".mcp.json" ? manifest : manifest.mcpServers;
    if (servers !== undefined) sources.push(JSON.stringify(servers, null, 2));
  }
  return sources;
}

describe("内置插件不默认使用厂商托管服务", () => {
  it("官方插件定义与两份默认启用名单都不含厂商托管插件", () => {
    for (const name of VENDOR_HOSTED_PLUGIN_NAMES) {
      expect(
        OFFICIAL_PLUGIN_DEFINITIONS.map((definition) => definition.name),
        `${name} 不应是内置插件`,
      ).not.toContain(name);
      for (const ids of [DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS, SETTINGS_DEFAULT_ENABLED_PLUGIN_IDS]) {
        expect(
          [...ids].filter((id) => id.startsWith(`${name}@`)),
          `${name} 不应默认启用`,
        ).toEqual([]);
      }
    }
  });

  it("厂商托管插件的包已不在仓库中", () => {
    for (const name of VENDOR_HOSTED_PLUGIN_NAMES) {
      expect(existsSync(join(packagesRoot, `${name}-plugin`)), name).toBe(false);
    }
  });

  it("默认启用的内置插件都不声明厂商托管的 MCP server", async () => {
    const defaultEnabled = OFFICIAL_PLUGIN_DEFINITIONS.filter(
      (definition) => definition.defaultEnabled,
    );
    expect(defaultEnabled.length).toBeGreaterThan(0);
    for (const definition of defaultEnabled) {
      const packageRoot = join(packagesRoot, basename(definition.rootCandidates[0] ?? ""));
      for (const declaration of await readMcpDeclarations(packageRoot)) {
        for (const marker of VENDOR_HOSTED_MARKERS) {
          expect(declaration, `${definition.name} 命中 ${marker}`).not.toMatch(marker);
        }
      }
    }
  });
});
