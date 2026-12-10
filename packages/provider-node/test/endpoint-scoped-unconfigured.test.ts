import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EndpointScopedANetOneBuiltinSource,
  type EndpointScopedANetOneBuiltinSourceOptions,
} from "../src/endpoint-scoped-anet-one-builtin-source.js";
import {
  UNCONFIGURED_ANET_ONE_BUILTIN_ENDPOINT_KEY,
  createANetOneBuiltinEndpointKey,
} from "../src/anet-one-builtin-cache-paths.js";

/* 桌面端（packages/services/src/node.ts）用的就是这个 Source，而本分发缺省不配置
   配置服务，`resolveConfigServiceUrl()` 返回空串。空串若走严格规范化会直接抛出，
   桌面端在装配 Provider 配置运行时就起不来，而不只是“刷新不可用”。 */
let roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.map((dir) => rm(dir, { force: true, recursive: true })));
  roots = [];
});

/* 用仓库里真实的随包目录，而不是手写 fixture：手写的 schema 一旦不对，read() 会因解析失败
   而抛出，看起来像修法没生效，实际是 fixture 的问题。 */
const BUNDLED_FILE_PATH = fileURLToPath(
  new URL("../../../config/provider/anet-one-builtin.json", import.meta.url),
);

type FetchRelease = EndpointScopedANetOneBuiltinSourceOptions["fetchRelease"];

async function createRoot() {
  const dir = await mkdtemp(join(tmpdir(), "anet-one-endpoint-scoped-"));
  roots.push(dir);
  return dir;
}

function createSource(
  dir: string,
  resolveConfigServiceUrl: () => string,
  fetchRelease = vi.fn<FetchRelease>(async () => {
    throw new Error("本用例不应触发远端刷新");
  }),
) {
  const source = new EndpointScopedANetOneBuiltinSource({
    bundledFilePath: BUNDLED_FILE_PATH,
    environmentConfigRoot: join(dir, "config"),
    platform: "linux-x86_64",
    appVersion: "4.2.0",
    resolveConfigServiceUrl,
    fetchRelease,
  });
  return { source, fetchRelease };
}

describe("EndpointScopedANetOneBuiltinSource 在未配置配置服务时", () => {
  it("read() 与 resolveActiveFilePath() 都不抛，落在固定的未配置缓存段", async () => {
    const dir = await createRoot();
    const { source } = createSource(dir, () => "");
    try {
      await expect(source.read()).resolves.toBeTruthy();
      const active = await source.resolveActiveFilePath();
      expect(active).toContain(join("4.2.0", UNCONFIGURED_ANET_ONE_BUILTIN_ENDPOINT_KEY));
    } finally {
      source.dispose();
    }
  });

  it("refresh() 返回 skipped，不发起任何远端请求", async () => {
    const dir = await createRoot();
    const { source, fetchRelease } = createSource(dir, () => "");
    try {
      await expect(source.refresh()).resolves.toBe("skipped");
      await expect(source.refresh({ force: true })).resolves.toBe("skipped");
      expect(fetchRelease).not.toHaveBeenCalled();
    } finally {
      source.dispose();
    }
  });

  it("不是 http(s) 的地址按未配置处理，不抛", async () => {
    const dir = await createRoot();
    const { source, fetchRelease } = createSource(dir, () => "ftp://control.example.test");
    try {
      const active = await source.resolveActiveFilePath();
      expect(active).toContain(UNCONFIGURED_ANET_ONE_BUILTIN_ENDPOINT_KEY);
      await expect(source.refresh()).resolves.toBe("skipped");
      expect(fetchRelease).not.toHaveBeenCalled();
    } finally {
      source.dispose();
    }
  });

  it("配置了地址时按规范化后的地址（含路径前缀）分段", async () => {
    const dir = await createRoot();
    const { source } = createSource(dir, () => "https://cp.example.test/base/");
    try {
      const active = await source.resolveActiveFilePath();
      expect(active).toMatch(/endpoint-[0-9a-f]{32}/);
      expect(active).not.toContain(UNCONFIGURED_ANET_ONE_BUILTIN_ENDPOINT_KEY);
      expect(active).toContain(createANetOneBuiltinEndpointKey("https://cp.example.test/base"));
      expect(createANetOneBuiltinEndpointKey("https://cp.example.test/base")).not.toBe(
        createANetOneBuiltinEndpointKey("https://cp.example.test"),
      );
    } finally {
      source.dispose();
    }
  });

  it("配置了地址时刷新把规范化后的地址交给下载器", async () => {
    const dir = await createRoot();
    const fetchRelease = vi.fn<FetchRelease>(async () => ({
      kind: "missing",
      refreshIntervalMs: 60_000,
    }));
    const { source } = createSource(dir, () => " https://cp.example.test/base/ ", fetchRelease);
    try {
      await expect(source.refresh({ force: true })).resolves.toBe("missing");
      expect(fetchRelease).toHaveBeenCalledTimes(1);
      expect(fetchRelease.mock.calls[0]?.[0]).toBe("https://cp.example.test/base");
    } finally {
      source.dispose();
    }
  });
});
