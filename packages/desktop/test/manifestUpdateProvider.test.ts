import type { AppUpdater } from "electron-updater";
import type { ProviderRuntimeOptions } from "electron-updater/out/providers/Provider.js";
import { describe, expect, it, vi } from "vitest";
import {
  ManifestUpdateProvider,
  keepUpdaterStagingIdInMemory,
} from "../src/main/manifestUpdateProvider.js";

function createProvider() {
  const request = vi.fn(async (_options: { headers?: Record<string, unknown> }) => {
    return "version: 9.9.9\nfiles:\n  - url: ANet-One.AppImage\n    sha512: checksum\n";
  });
  const provider = new ManifestUpdateProvider(
    {
      provider: "custom",
      manifestUrl: "https://updates.example.test/{channel}/{platform}/latest.yml",
      releasePlatform: "linux-x86_64",
      releaseChannel: "stable",
    },
    {} as AppUpdater,
    {
      executor: { request },
      isUseMultipleRangeRequest: false,
      platform: "linux",
    } as unknown as ProviderRuntimeOptions,
  );
  return { provider, request };
}

describe("ManifestUpdateProvider", () => {
  it("sends only the accept, platform and release channel headers for the manifest", async () => {
    const { provider, request } = createProvider();
    // electron-updater sets this header on the provider before every update check.
    provider.setRequestHeaders({ "x-user-staging-id": "00000000-0000-4000-8000-000000000000" });

    await provider.getLatestVersion();

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0].headers).toEqual({
      accept: "application/x-yaml,text/yaml,text/plain,*/*",
      "X-Platform": "linux-x86_64",
      "X-Release-Channel": "1",
    });
  });

  it("keeps other configured request headers", async () => {
    const { provider, request } = createProvider();
    provider.setRequestHeaders({ "X-User-Staging-Id": "id", "Cache-Control": "no-cache" });

    await provider.getLatestVersion();

    expect(request.mock.calls[0]?.[0].headers).toEqual({
      "Cache-Control": "no-cache",
      accept: "application/x-yaml,text/yaml,text/plain,*/*",
      "X-Platform": "linux-x86_64",
      "X-Release-Channel": "1",
    });
  });

  it("holds the updater staging id in memory instead of a file", async () => {
    const updater = {} as AppUpdater;
    keepUpdaterStagingIdInMemory(updater);
    const lazy = (updater as unknown as { stagingUserIdPromise: { value: Promise<string> } })
      .stagingUserIdPromise;

    const id = await lazy.value;

    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u);
    expect(await lazy.value).toBe(id);
  });
});
