import { describe, expect, it, vi } from "vitest";

type SpellcheckSession = { spellChecker: boolean[] } & Record<string, unknown>;

/** 记录 setSpellCheckerEnabled 调用；其余 Session API 一律视为无副作用的空实现。 */
function createSessionDouble(): SpellcheckSession {
  const spellChecker: boolean[] = [];
  const noop = (): unknown => new Proxy(() => {}, handler);
  const handler: ProxyHandler<() => void> = {
    get: (_target, property) => (property === "then" ? undefined : noop()),
    apply: () => Promise.resolve(undefined),
  };
  return new Proxy(
    { spellChecker },
    {
      get(target, property) {
        if (property === "spellChecker") return target.spellChecker;
        if (property === "setSpellCheckerEnabled")
          return (enabled: boolean) => target.spellChecker.push(enabled);
        if (property === "then") return undefined;
        return noop();
      },
    },
  ) as SpellcheckSession;
}

const sessions = vi.hoisted(() => new Map<string, unknown>());

vi.mock("electron", () => ({
  session: {
    get defaultSession() {
      return sessions.get("default");
    },
    fromPartition: (partition: string) => sessions.get(partition),
  },
  webContents: { fromId: () => undefined },
}));

vi.mock("electron-updater", () => ({
  default: {
    autoUpdater: {
      get netSession() {
        return sessions.get("updater");
      },
    },
  },
}));

describe("spellcheck dictionary downloads", () => {
  it.each(["win32", "linux"] as const)("disables the spellchecker on %s", async (platform) => {
    const { disableDownloadedSpellcheckDictionaries } =
      await import("../src/main/desktopNetworkPolicy.js");
    const session = createSessionDouble();
    disableDownloadedSpellcheckDictionaries(session as never, platform);
    expect(session.spellChecker).toEqual([false]);
  });

  it("keeps the native macOS spellchecker", async () => {
    const { disableDownloadedSpellcheckDictionaries } =
      await import("../src/main/desktopNetworkPolicy.js");
    const session = createSessionDouble();
    disableDownloadedSpellcheckDictionaries(session as never, "darwin");
    expect(session.spellChecker).toEqual([]);
  });

  it.runIf(process.platform !== "darwin")(
    "applies to the default, updater and embedded browser sessions",
    async () => {
      const { applyDesktopChromiumNetworkPolicies } =
        await import("../src/main/desktopNetworkPolicy.js");
      const { EMBEDDED_BROWSER_PARTITION } = await import("../src/main/browserDataManager.js");
      const defaultSession = createSessionDouble();
      const updaterSession = createSessionDouble();
      const browserSession = createSessionDouble();
      sessions.set("default", defaultSession);
      sessions.set("updater", updaterSession);
      sessions.set(EMBEDDED_BROWSER_PARTITION, browserSession);
      const logger = { info: vi.fn(), warn: vi.fn() };

      await applyDesktopChromiumNetworkPolicies(
        {
          defaultSession: defaultSession as never,
          fromPartition: (partition: string) => sessions.get(partition) as never,
        },
        {},
        logger,
      );

      expect(defaultSession.spellChecker).toEqual([false]);
      expect(updaterSession.spellChecker).toEqual([false]);
      expect(browserSession.spellChecker).toEqual([false]);
    },
  );

  it.runIf(process.platform !== "darwin")("applies to plugin sandbox sessions", async () => {
    const { preparePluginSandboxSession } = await import("../src/main/pluginSandbox/session.js");
    const sandboxSession = createSessionDouble();

    preparePluginSandboxSession({
      session: sandboxSession as never,
      registry: { get: () => undefined } as never,
      assets: { aliasDir: "/nonexistent" } as never,
    });

    expect(sandboxSession.spellChecker).toEqual([false]);
  });
});
